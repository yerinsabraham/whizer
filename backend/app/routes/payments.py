from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.schemas import ActionType, IntentResponse
from app.services.contact_memory import record_successful_action

router = APIRouter(prefix="/payments", tags=["Payments"])


class PaymentConfirmationRequest(BaseModel):
    intent: IntentResponse = Field(
        ...,
        description="Structured intent that has been approved by the user.",
    )
    transaction_reference: str | None = Field(
        default=None,
        description="Optional client-side reference for the transaction.",
    )


@router.post(
    "/confirm",
    summary="Confirm an AI-generated intent and update contact memory.",
)
async def confirm_payment(payload: PaymentConfirmationRequest) -> dict[str, Any]:
    """
    After the user approves an intent, this endpoint updates contact memory,
    records validation outcomes, and returns a trust summary for the frontend.
    """

    if not payload.intent.actions:
        raise HTTPException(status_code=400, detail="Intent must include at least one action.")

    confirmation_events: list[dict[str, Any]] = []
    follow_ups: list[str] = []

    for action in payload.intent.actions:
        if action.type in (ActionType.transfer, ActionType.bill):
            record_successful_action(action)

        validation_payload = action.validation.model_dump() if action.validation else None
        if action.validation and action.validation.follow_up_question:
            follow_ups.append(action.validation.follow_up_question)

        confirmation_events.append(
            {
                "type": action.type,
                "beneficiary": {
                    "name": action.beneficiary.name,
                    "bank": action.beneficiary.bank,
                    "account_number": action.beneficiary.account_number,
                    "contact_id": action.beneficiary.contact_id,
                },
                "validation": validation_payload,
            }
        )

    return {
        "status": "recorded",
        "transaction_reference": payload.transaction_reference,
        "actions": confirmation_events,
        "pending_follow_ups": follow_ups or None,
    }
