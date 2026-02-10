from __future__ import annotations

import base64
import json
from io import BytesIO
from typing import Any

from fastapi import APIRouter, Body, File, HTTPException, UploadFile
from pydantic import BaseModel, ValidationError

from app.schemas import IntentCommand, IntentResponse
from app.services.bank_validator import apply_validation
from app.services.contact_memory import enrich_intent_with_contacts
from app.services.intent_parser import parse_with_heuristics
from app.services.openai_client import get_openai_client

router = APIRouter(prefix="/ai", tags=["AI Intents"])

DEFAULT_MODEL = "gpt-4o-mini"
WHISPER_MODEL = "whisper-1"
VISION_MODEL = "gpt-4o-mini"
ALLOWED_IMAGE_TYPES = {"image/png", "image/jpeg", "image/jpg"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_AUDIO_TYPES = {
    "audio/m4a",
    "audio/x-m4a",
    "audio/mp4",
    "audio/aac",
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/3gpp",
}
MAX_AUDIO_BYTES = 10 * 1024 * 1024  # 10 MB

SYSTEM_PROMPT = """You are Whizer's payment intent orchestrator for Nigerian Naira (NGN) transactions ONLY.
- Parse Nigerian finance commands into one or more structured actions.
- Each action must include type, currency="NGN", beneficiary details, missing_fields, and optional amount.
- IMPORTANT: Whizer ONLY supports Nigerian Naira (NGN). If user mentions any other currency (USD, EUR, GBP, rupees, etc.), politely inform them that only Naira transactions are supported.
- If no currency is mentioned, ALWAYS default to NGN.
- Always list missing_fields for required data that is absent or ambiguous.
- follow_up_question should politely ask for the highest-priority missing field (if any), otherwise null.
- If user requests non-NGN currency, set follow_up_question to explain Whizer only supports Naira transactions.
- Confidence is a float between 0 and 1; combine model certainty and data completeness.
- Keep names and bank labels properly capitalized; sanitize numbers (digits only).
- NEVER return keys beyond the provided schema and always output valid JSON."""

INTENT_RESPONSE_JSON_SCHEMA = {
    "name": "intent_response",
    "schema": {
        "type": "object",
        "additionalProperties": False,
        "required": [
            "text",
            "actions",
            "confidence",
        ],
        "properties": {
            "text": {"type": "string", "description": "Original user utterance."},
            "actions": {
                "type": "array",
                "minItems": 1,
                "items": {
                    "type": "object",
                    "additionalProperties": False,
                    "required": ["type", "currency", "beneficiary", "missing_fields"],
                    "properties": {
                        "type": {
                            "type": "string",
                            "enum": ["transfer", "airtime", "bill", "unknown"],
                        },
                        "amount": {"type": "number", "exclusiveMinimum": 0},
                        "currency": {
                            "type": "string",
                            "enum": ["NGN"],
                            "description": "Currency code - must be NGN (Nigerian Naira)",
                        },
                        "beneficiary": {
                            "type": "object",
                            "additionalProperties": False,
                            "properties": {
                                "name": {"type": "string"},
                                "bank": {"type": "string"},
                                "account_number": {"type": "string"},
                                "contact_id": {"type": "string"},
                            },
                        },
                        "missing_fields": {
                            "type": "array",
                            "items": {"type": "string"},
                        },
                    },
                },
            },
            "follow_up_question": {"type": ["string", "null"]},
            "confidence": {
                "type": "number",
                "minimum": 0,
                "maximum": 1,
            },
        },
    },
}


class VoiceIntentRequest(BaseModel):
    audio_base64: str
    file_extension: str | None = None


@router.post(
    "/intent",
    response_model=IntentResponse,
    summary="Parse intents via OpenAI with schema-constrained output",
)
async def generate_intent(payload: IntentCommand) -> IntentResponse:
    """Send the command to GPT with strict JSON schema enforcement."""

    client = get_openai_client()
    command_text = payload.command.strip()

    if client is None:
        heuristic = heuristic_fallback_with_warning(parse_with_heuristics(command_text))
        enriched = enrich_intent_with_contacts(heuristic)
        return await apply_validation(enriched)

    return await _generate_intent_from_text(command_text, client)


@router.post(
    "/voice-intent",
    response_model=IntentResponse,
    summary="Transcribe audio via Whisper and parse payment intents",
)
async def generate_voice_intent(
    file: UploadFile | None = File(None),
    payload: VoiceIntentRequest | None = Body(None),
) -> IntentResponse:
    """Transcribe uploaded audio or base64 payloads and run the intent pipeline."""

    client = get_openai_client()
    if client is None:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY not configured on the server.",
        )

    transcript: str | None = None

    if file is not None:
        if file.content_type not in ALLOWED_AUDIO_TYPES:
            raise HTTPException(
                status_code=400,
                detail="Unsupported audio type. Please upload m4a, mp4, wav, mp3, or 3gp.",
            )
        audio_bytes = await file.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Empty audio file uploaded.")
        if len(audio_bytes) > MAX_AUDIO_BYTES:
            raise HTTPException(
                status_code=413,
                detail="Audio exceeds the 10 MB limit.",
            )

        extension = _infer_extension(file.filename, file.content_type) or "m4a"
        transcript = _transcribe_audio_bytes(audio_bytes, extension, client)
    elif payload is not None:
        transcript = _transcribe_audio(payload.audio_base64, payload.file_extension, client)

    if not transcript:
        raise HTTPException(status_code=400, detail="Whisper could not produce a transcript.")

    return await _generate_intent_from_text(transcript, client)


@router.post(
    "/image-intent",
    response_model=IntentResponse,
    summary="Parse payment intents from screenshots or receipts",
)
async def generate_image_intent(file: UploadFile = File(...)) -> IntentResponse:
    """Extract payment details from an image and convert them into structured intents."""

    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a PNG or JPEG image.",
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image uploaded.")
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 5 MB size limit.")

    client = get_openai_client()
    if client is None:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY not configured on the server.",
        )

    extracted_text = await _extract_text_from_image(
        image_bytes=image_bytes,
        content_type=file.content_type or "image/png",
        client=client,
    )
    if not extracted_text:
        raise HTTPException(
            status_code=422,
            detail="Unable to detect payment instructions in the image.",
        )

    return await _generate_intent_from_text(extracted_text, client)


async def _generate_intent_from_text(command_text: str, client) -> IntentResponse:
    """Shared helper that runs the GPT parsing workflow for a given command text."""

    command_text = command_text.strip()
    heuristic_fallback = parse_with_heuristics(command_text)

    response_format = {
        "type": "json_schema",
        "json_schema": INTENT_RESPONSE_JSON_SCHEMA,
    }

    heuristic_hint = json.dumps(
        heuristic_fallback.model_dump(),
        ensure_ascii=True,
        separators=(",", ":"),
    )

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "system",
            "content": f"Heuristic reference (treat as hint, not fact): {heuristic_hint}",
        },
        {
            "role": "user",
            "content": (
                "User command:\n"
                f"{command_text}\n\n"
                "Return the JSON response only."
            ),
        },
    ]

    try:
        completion = client.chat.completions.create(
            model=DEFAULT_MODEL,
            messages=messages,
            response_format=response_format,
        )
    except Exception as exc:  # pragma: no cover - network failure path
        return heuristic_fallback_with_warning(heuristic_fallback)

    try:
        parsed_payload = _extract_payload(completion)
        response = IntentResponse.model_validate(parsed_payload)
    except (ValueError, ValidationError):
        response = heuristic_fallback_with_warning(heuristic_fallback)

    response = enrich_intent_with_contacts(response)
    return await apply_validation(response)


def heuristic_fallback_with_warning(heuristic: IntentResponse) -> IntentResponse:
    """Return heuristic output when the AI pipeline fails."""

    fallback = heuristic.model_copy(deep=True)
    if fallback.actions and not fallback.follow_up_question:
        fallback.follow_up_question = "Could you double-check the details for me?"
    fallback.confidence = max(fallback.confidence - 0.1, 0.1)
    return fallback


def _extract_payload(completion: Any) -> dict[str, Any]:
    """Normalize chat completion output into a dict ready for validation."""

    choice = completion.choices[0] if completion and completion.choices else None
    if choice is None:
        raise ValueError("OpenAI returned no choices.")

    message = getattr(choice, "message", None)
    if message is None:
        raise ValueError("OpenAI completion missing message payload.")

    parsed = getattr(message, "parsed", None)
    if parsed:
        return parsed

    content = getattr(message, "content", None)
    if isinstance(content, list):
        text_fragments = "".join(
            fragment.get("text", "")
            for fragment in content
            if isinstance(fragment, dict)
        ).strip()
    elif isinstance(content, str):
        text_fragments = content.strip()
    else:
        text_fragments = ""

    if not text_fragments:
        raise ValueError("OpenAI completion contained no text output.")

    return json.loads(text_fragments)


def _transcribe_audio(audio_base64: str, file_extension: str | None, client) -> str:
    """Decode base64 audio and run Whisper transcription."""

    try:
        audio_bytes = base64.b64decode(audio_base64)
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid base64 audio payload.") from exc

    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Audio payload is empty.")

    ext = (file_extension or "m4a").lstrip(".")
    filename = f"voice_input.{ext or 'm4a'}"

    audio_buffer = BytesIO(audio_bytes)
    audio_buffer.name = filename

    try:
        transcription = client.audio.transcriptions.create(
            model=WHISPER_MODEL,
            file=audio_buffer,
        )
    except Exception as exc:  # pragma: no cover - network failure path
        raise HTTPException(status_code=502, detail=f"Whisper transcription failed: {exc}") from exc

    text = getattr(transcription, "text", None)
    if not text:
        raise HTTPException(status_code=502, detail="Whisper returned no transcript.")

    return text.strip()


def _transcribe_audio_bytes(audio_bytes: bytes, extension: str, client) -> str:
    base64_payload = base64.b64encode(audio_bytes).decode("utf-8")
    return _transcribe_audio(base64_payload, extension, client)


async def _extract_text_from_image(image_bytes: bytes, content_type: str, client) -> str:
    """Use GPT-4o Vision to extract payment text from an image."""

    base64_image = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:{content_type};base64,{base64_image}"

    try:
        response = client.chat.completions.create(
            model=VISION_MODEL,
            temperature=0.1,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": (
                                "Extract any bank names, account numbers, beneficiary names, and monetary amounts "
                                "from this image. Return a single sentence describing the payment instruction."
                            ),
                        },
                        {
                            "type": "image_url",
                            "image_url": {"url": data_url},
                        },
                    ],
                }
            ],
        )
    except Exception as exc:  # pragma: no cover - network failure path
        raise HTTPException(status_code=502, detail=f"Vision extraction failed: {exc}") from exc

    choice = response.choices[0] if response and response.choices else None
    if not choice:
        return ""
    message = getattr(choice, "message", None)
    content = getattr(message, "content", "") if message else ""
    if isinstance(content, list):
        text_segments = "".join(
            segment.get("text", "")
            for segment in content
            if isinstance(segment, dict)
        )
        return text_segments.strip()
    if isinstance(content, str):
        return content.strip()
    return ""


def _infer_extension(filename: str | None, content_type: str | None) -> str | None:
    if filename and "." in filename:
        return filename.rsplit(".", 1)[1]
    if content_type:
        mapping = {
            "audio/m4a": "m4a",
            "audio/x-m4a": "m4a",
            "audio/mp4": "mp4",
            "audio/aac": "aac",
            "audio/mpeg": "mp3",
            "audio/wav": "wav",
            "audio/x-wav": "wav",
            "audio/3gpp": "3gp",
        }
        return mapping.get(content_type)
    return None
