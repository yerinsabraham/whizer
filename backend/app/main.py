from typing import Any, Dict, List, Literal, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.routes import ai_intents, intents, payments, transactions
from app.services.openai_client import get_openai_client
from app.settings import get_settings

settings = get_settings()
client = get_openai_client()


class PromptRequest(BaseModel):
    prompt: str
    intent_hint: Optional[Literal["transfer", "airtime", "insight", "generic"]] = None
    context: Optional[List[str]] = None


class PromptResponse(BaseModel):
    output: str
    meta: Dict[str, Any]


app = FastAPI(
    title="Whizer AI Layer",
    version="0.1.0",
    docs_url=settings.docs_url,
    redoc_url=settings.redoc_url,
    openapi_url=settings.openapi_url,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(intents.router, prefix=settings.api_prefix)
app.include_router(ai_intents.router, prefix=settings.api_prefix)
app.include_router(payments.router, prefix=settings.api_prefix)
app.include_router(transactions.router, prefix=settings.api_prefix)


@app.get("/health", tags=["Health"])
def read_health() -> dict[str, str]:
    return {"status": "ok", "service": settings.app_name}


@app.post("/ai/prompt", response_model=PromptResponse, tags=["AI"])
async def run_prompt(
    prompt: str = Form(..., description="User instruction to analyze."),
    intent_hint: Optional[Literal["transfer", "airtime", "insight", "generic"]] = Form(
        None,
        description="Optional hint about the user's intent.",
    ),
    attachments: Optional[List[UploadFile]] = File(
        None, description="Optional supporting files (transcripts, receipts, etc.)."
    ),
):
    """
    Lightweight endpoint that proxies prompts to OpenAI.
    When attachments are provided we pass metadata to the model as additional context.
    """

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY not configured on the server.",
        )

    payload = PromptRequest(prompt=prompt, intent_hint=intent_hint)

    attachment_meta: List[str] = []
    if attachments:
        for attachment in attachments:
            content = await attachment.read()
            attachment_meta.append(f"{attachment.filename} ({len(content)} bytes)")

    system_prompt = "You are Whizer's AI assistant helping Nigerian users manage finances."
    if intent_hint and intent_hint != "generic":
        system_prompt += f" Prioritize fulfilling the '{intent_hint}' intent."
    if attachment_meta:
        system_prompt += f" Consider these artifacts: {', '.join(attachment_meta)}."

    try:
        response = client.responses.create(
            model="gpt-4o-mini",
            input=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": payload.prompt},
            ],
        )
    except Exception as exc:  # pragma: no cover - network failure path
        raise HTTPException(status_code=502, detail=f"OpenAI request failed: {exc}") from exc

    if hasattr(response, "model_dump"):
        raw_response: Dict[str, Any] = response.model_dump()
    elif hasattr(response, "to_dict"):
        raw_response = response.to_dict()
    else:  # pragma: no cover - defensive fallback
        raw_response = getattr(response, "__dict__", {})

    output_text = raw_response.get("output_text")
    if not output_text:
        outputs = raw_response.get("output") or []
        if outputs:
            first_output = outputs[0]
            content_block = (
                first_output.get("content")
                if isinstance(first_output, dict)
                else getattr(first_output, "content", None)
            )
            if content_block:
                first_segment = (
                    content_block[0]
                    if isinstance(content_block, list)
                    else content_block
                )
                if isinstance(first_segment, dict):
                    output_text = first_segment.get("text") or first_segment.get("value")
                else:
                    output_text = str(first_segment)

    return PromptResponse(
        output=output_text or "No response generated.",
        meta={
            "provider": "openai",
            "model": raw_response.get("model", "gpt-4o-mini"),
            "id": raw_response.get("id", "n/a"),
        },
    )
