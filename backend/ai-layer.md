What you’ll ship (high-level)

Frontend (Expo RN): capture voice / text / image, call AI endpoints, show confirmation modal, biometric/PIN, success animation.

Backend (FastAPI): OpenAI pipeline for
Whisper (audio → text), Vision (image → text), LLM (intent parsing + slot filling + follow-ups), validation (bank/name/account), multi-intent orchestration.

1. Backend setup (FastAPI + OpenAI)
   1.1 Install & scaffold
   pip install fastapi uvicorn pydantic[dotenv] python-multipart
   pip install openai

.env

OPENAI_API_KEY=sk-\*\*\*\*
PSP_API_KEY=your_psp_key_here # Paystack/Flutterwave/Moniepoint etc.

main.py

from fastapi import FastAPI, UploadFile, File, Form
from pydantic import BaseModel
from typing import List, Optional, Literal, Dict, Any
import os
from openai import OpenAI

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
app = FastAPI(title="Whizer AI Layer")

1.2 Unified intent schema (supports multi-intent)

This is the contract your RN app will receive and render in the confirmation modal.

class Beneficiary(BaseModel):
name: Optional[str] = None
bank: Optional[str] = None
account_number: Optional[str] = None
contact_id: Optional[str] = None # if matched to saved contacts

class Action(BaseModel):
type: Literal["transfer","airtime","bill","unknown"]
amount: Optional[float] = None
currency: Optional[str] = "NGN"
beneficiary: Optional[Beneficiary] = None
missing_fields: List[str] = []

class IntentResponse(BaseModel):
text: str
actions: List[Action]
follow_up_question: Optional[str] = None # ex: “Which bank is that?”
confidence: float = 0.0

1.3 Text → intent (/ai/intent)

Parses commands like:
“send 5000 to tobi jamal 9031104045 UBA”
or multi-intent:
“Pay ₦5,000 to David and top up ₦2,000 airtime.”

from fastapi import Body

SYSTEM_PROMPT = """
You are Whizer's payment intent parser for Nigeria/Africa.
Extract one or more payment actions from natural language.
Infer currency if omitted (default NGN).
If info is missing (e.g., bank name, account number, or beneficiary name), list them in missing_fields and craft a short follow-up question for the user.
Return concise names (banks like "GTBank", "UBA" etc.). Keep amounts numeric (no commas).
"""

def llm_parse_text(text: str) -> IntentResponse:
schema = {
"type": "object",
"properties": {
"text": {"type":"string"},
"actions": {
"type":"array",
"items": {
"type":"object",
"properties": {
"type":{"type":"string","enum":["transfer","airtime","bill","unknown"]},
"amount":{"type":"number"},
"currency":{"type":"string"},
"beneficiary":{
"type":"object",
"properties":{
"name":{"type":"string"},
"bank":{"type":"string"},
"account_number":{"type":"string"},
"contact_id":{"type":"string"}
}
},
"missing_fields":{"type":"array","items":{"type":"string"}}
},
"required":["type","missing_fields"]
}
},
"follow_up_question":{"type":"string"},
"confidence":{"type":"number"}
},
"required":["text","actions"]
}

    resp = client.chat.completions.create(
        model="gpt-4o-mini",  # fast, good for tool-use; use 4.1/4o if you have
        response_format={"type":"json_schema","json_schema":{"name":"IntentResponse","schema":schema}},
        messages=[
            {"role":"system","content":SYSTEM_PROMPT},
            {"role":"user","content":text}
        ],
        temperature=0.2
    )
    return IntentResponse.model_validate_json(resp.choices[0].message.content)

@app.post("/ai/intent", response_model=IntentResponse)
def ai_intent(payload: Dict[str, str] = Body(...)):
text = payload.get("text","").strip()
result = llm_parse_text(text) # Optional: enrich with “contact memory” before returning (see 1.6)
return result

1.4 Audio (Whisper) → text → intent (/ai/voice-intent)
from io import BytesIO
import base64

class VoicePayload(BaseModel):
audio_b64: str

@app.post("/ai/voice-intent", response_model=IntentResponse)
def voice_intent(p: VoicePayload):
audio = BytesIO(base64.b64decode(p.audio_b64))
transcript = client.audio.transcriptions.create(
model="whisper-1",
file=("audio.m4a", audio, "audio/m4a")
)
return ai_intent({"text": transcript.text})

1.5 Image (Vision OCR) → text → intent (/ai/image-intent)

For screenshots containing acct number + bank.

from fastapi import UploadFile, File

@app.post("/ai/image-intent", response*model=IntentResponse)
async def image_intent(file: UploadFile = File(...)):
bytes* = await file.read()
base64*img = f"data:{file.content_type};base64," + base64.b64encode(bytes*).decode()

    vision = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{
            "role":"user",
            "content":[
              {"type":"text","text":"Extract any payment details: amount, name, bank, account number."},
              {"type":"image_url","image_url":{"url": base64_img}}
            ]
        }],
        temperature=0.2
    )
    extracted = vision.choices[0].message.content
    return ai_intent({"text": extracted})

1.6 Contact memory & auto-fill (AI + store)

Create a simple “contact memory” table and auto-suggest:

CONTACTS = [
{"contact_id":"c_1","name":"Bola Ade","bank":"GTBank","account_number":"0123456789"},
{"contact_id":"c_2","name":"Tobi Jamal","bank":"UBA","account_number":"9031104045"},
]

def enrich_with_contacts(intent: IntentResponse) -> IntentResponse:
for a in intent.actions:
if a.type=="transfer" and a.beneficiary: # naive match by name or acct number
for c in CONTACTS:
if (a.beneficiary.name and a.beneficiary.name.lower() in c["name"].lower()) or \
 (a.beneficiary.account_number and a.beneficiary.account_number == c["account_number"]):
a.beneficiary.contact_id = c["contact_id"] # If user omitted bank/acct, auto-fill and ask confirmation
if not a.beneficiary.bank: a.beneficiary.bank = c["bank"]
if not a.beneficiary.account_number: a.beneficiary.account_number = c["account_number"]
return intent

You can call enrich_with_contacts() inside /ai/intent before returning.

1.7 Validation layer (server-side)

Resolve bank + account number → account name with your PSP (e.g., Paystack /bank/resolve).

Compare returned account_name to user-provided beneficiary.name (fuzzy match).

If mismatch → inject follow_up_question.

Pseudocode:

def validate_actions(intent: IntentResponse) -> IntentResponse:
for a in intent.actions:
if a.type=="transfer" and a.beneficiary and a.beneficiary.account_number and a.beneficiary.bank: # call PSP resolve here, add fields to missing_fields if invalid
pass
return intent

1.8 Execute multi-intent sequentially (/transaction/send)

Accepts the confirmed actions array; processes them in order.

Return a per-action status list.

class ConfirmPayload(BaseModel):
actions: List[Action]

@app.post("/transaction/send")
def send_tx(p: ConfirmPayload):
results=[]
for a in p.actions: # run validation again; then call PSP transfer/airtime APIs # append results with status and reference
results.append({"type":a.type,"status":"success","reference":"tx_123"})
return {"results": results}

2. Frontend setup (Expo / React Native)
   2.1 Env & API client
   expo install expo-av expo-file-system expo-local-authentication
   npm install axios zustand @tanstack/react-query

.env

EXPO_PUBLIC_API_URL=https://your-api.whizer.com

/src/services/api.ts

import axios from "axios";
export const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL });

2.2 Voice recording → Whisper endpoint
import { Audio } from "expo-av";
import \* as FileSystem from "expo-file-system";
import { api } from "../services/api";

export async function recordAndTranscribe() {
await Audio.requestPermissionsAsync();
const rec = new Audio.Recording();
await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
await rec.startAsync();

// ... stop later:
await rec.stopAndUnloadAsync();
const uri = rec.getURI()!;
const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });

const { data } = await api.post("/ai/voice-intent", { audio_b64: b64 });
return data; // IntentResponse
}

2.3 Text → intent endpoint
export async function parseTextIntent(text: string) {
const { data } = await api.post("/ai/intent", { text });
return data; // IntentResponse
}

2.4 Image → intent (screenshot/receipt)

Use ImagePicker or DocumentPicker; send FormData to /ai/image-intent.

export async function parseImageIntent(fileUri: string, mime="image/png") {
const form = new FormData();
form.append("file", { uri: fileUri, name: "img.png", type: mime } as any);
const { data } = await api.post("/ai/image-intent", form, { headers: { "Content-Type":"multipart/form-data" }});
return data; // IntentResponse
}

2.5 Confirmation modal UI (handles missing info)

Render each action in a list.

If missing_fields includes "bank" or "account_number" → display inline input or tap-to-select bank.

Example title:

“Send ₦5,000 to Tobi Jamal (UBA — 9031104045)?”

If follow_up_question exists, show it as AI prompt above fields.

Store shape (Zustand):

type PaymentState = {
intent: IntentResponse | null;
setIntent: (i: IntentResponse|null) => void;
};

2.6 Biometric / PIN before send
import \* as LocalAuth from "expo-local-authentication";

export async function authenticateThenSend(actions) {
const res = await LocalAuth.authenticateAsync({ promptMessage: "Confirm payment" });
if (!res.success) throw new Error("Auth failed");

const { data } = await api.post("/transaction/send", { actions });
return data;
}

2.7 Multi-intent execution UX

If multiple actions: show a batched confirmation:

“You’re about to:

Send ₦5,000 to David (GTBank)

Buy ₦2,000 airtime (MTN)”

One biometric step → backend executes sequentially → return per-action statuses → render a stacked success animation.

2.8 Success & errors

Lottie checkmark; toast “Payment successful”.

Update transaction list (optimistic + refetch with React Query).

On error: show error banner + “Try again”.

3. “Data Intelligence” behaviors
   Missing info detection

The LLM returns missing_fields + follow_up_question.

Frontend shows compact inputs or bank selector; re-POST to /ai/intent with the newly provided bits (or directly patch the action before send).

Contact memory auto-fill

Backend enriches actions using stored contacts:
“You sent Bola Ade ₦3,000 last week — same Bola Ade at GTBank?”

Frontend shows this as pre-selected with a “Change” link.

Multi-intent handling

Keep the actions: Action[] array end-to-end.

Confirmation shows all actions clearly.

One auth → /transaction/send → sequential results.

4. Security & compliance (frontend notes)

Never store raw audio or card/account PII unencrypted on device.

Send over HTTPS only.

Use biometric for every money action unless user opts into a “trusted small-amount quick send” rule.

Mask account numbers in UI (show last 4 by default).

5. Testing checklist

Text parsing: “send 5000 to tobi jamal 9031104045 UBA” → must extract all fields.

Ambiguity: “send 5000 to Tobi” → returns missing_fields: ["bank","account_number"] with a follow-up.

Multi-intent: “pay ₦5,000 to David and top up ₦2,000 airtime” → two actions.

OCR: screenshot with acct + bank → recognized and verified.

Validation: mismatched account name triggers follow-up question.

Failure paths: network down, PSP reject, biometrics fail.

TL;DR (your build order)

Backend: /ai/intent, /ai/voice-intent, /ai/image-intent, /transaction/send (+ contact memory + validation hooks).

Frontend: wire text/voice/image → intent; build confirmation modal (render actions, handle missing fields); add biometric; call send; show success animation; update feed.

Polish: AI follow-ups, auto-fill from memory, multi-intent batch, error states.
