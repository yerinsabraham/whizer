from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.schemas import Action, ActionType
from app.services.bank_validator import resolve_bank_code, validate_bank_details
from app.services.contact_memory import record_successful_action
from app.services.flutterwave_payments import (
    initiate_airtime_purchase,
    initiate_transfer,
)
from app.services.transaction_logger import record_transaction_event

router = APIRouter(prefix="/transaction", tags=["Transactions"])


class TransactionSendRequest(BaseModel):
    actions: list[Action] = Field(
        ...,
        min_length=1,
        description="List of confirmed actions to execute sequentially.",
    )
    narration: str | None = Field(
        default=None,
        description="Optional narration to apply to each transfer/bill.",
    )


@router.post("/send")
async def send_transaction(payload: TransactionSendRequest) -> dict[str, Any]:
    """Execute multiple payment actions sequentially using Flutterwave APIs."""

    results: list[dict[str, Any]] = []
    overall_status = "success"

    for index, action in enumerate(payload.actions):
        try:
            action_result = await _execute_action(
                action=action,
                action_index=index,
                narration=payload.narration,
            )
        except Exception as exc:  # pragma: no cover - network failure path
            action_result = {
                "status": "failed",
                "message": str(exc),
            }

        results.append(
            {
                "index": index,
                "type": action.type,
                "amount": action.amount,
                "currency": action.currency,
                "beneficiary": action.beneficiary.model_dump(),
                "result": action_result,
            }
        )

        if action_result["status"] != "success":
            overall_status = "partial" if index > 0 else "failed"
            break

    return {
        "status": overall_status,
        "results": results,
    }


async def _execute_action(
    *,
    action: Action,
    action_index: int,
    narration: str | None,
) -> dict[str, Any]:
    if action.amount is None or action.amount <= 0:
        return {"status": "failed", "message": "Missing or invalid amount."}

    if action.type == ActionType.transfer:
        return await _execute_transfer_action(
            action=action,
            action_index=action_index,
            narration=narration,
        )
    if action.type == ActionType.airtime:
        return await _execute_airtime_action(action=action, action_index=action_index, narration=narration)

    return {
        "status": "skipped",
        "message": f"Unsupported action type: {action.type}",
    }


async def _execute_transfer_action(
    *,
    action: Action,
    action_index: int,
    narration: str | None,
) -> dict[str, Any]:
    beneficiary = action.beneficiary
    if not beneficiary.bank or not beneficiary.account_number:
        return {"status": "failed", "message": "Beneficiary bank or account number missing."}

    bank_code = resolve_bank_code(beneficiary.bank)
    if not bank_code:
        return {"status": "failed", "message": f"Unable to resolve bank code for {beneficiary.bank}."}

    validation = await validate_bank_details(
        bank_code=bank_code,
        account_number=beneficiary.account_number,
        user_name=beneficiary.name,
    )
    if validation.status != "passed":
        return {
            "status": "failed",
            "message": validation.follow_up_question or validation.reason or "Bank validation failed.",
            "validation": validation.model_dump(),
        }

    transfer_result = await initiate_transfer(
        bank_code=bank_code,
        account_number=beneficiary.account_number,
        amount=action.amount,
        currency=action.currency,
        narration=narration,
        beneficiary_name=beneficiary.name,
    )

    record_transaction_event(
        action_index=action_index,
        action=action,
        status=transfer_result["status"],
        reference=transfer_result.get("reference"),
        metadata={"provider": "flutterwave", "provider_message": transfer_result.get("provider_message")},
    )

    if transfer_result["status"] == "success":
        record_successful_action(action)

    return transfer_result


async def _execute_airtime_action(
    *,
    action: Action,
    action_index: int,
    narration: str | None,
) -> dict[str, Any]:
    phone_number = action.beneficiary.contact_id or action.beneficiary.account_number
    if not phone_number:
        return {"status": "failed", "message": "Airtime purchases require a phone number in contact_id or account_number."}

    airtime_result = await initiate_airtime_purchase(
        phone_number=phone_number,
        amount=action.amount,
        currency=action.currency,
        narration=narration,
    )

    record_transaction_event(
        action_index=action_index,
        action=action,
        status=airtime_result["status"],
        reference=airtime_result.get("reference"),
        metadata={"provider": "flutterwave", "provider_message": airtime_result.get("provider_message")},
    )

    return airtime_result
