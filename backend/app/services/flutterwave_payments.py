from __future__ import annotations

import os
import uuid
from typing import Any, Literal

import httpx

DEFAULT_TIMEOUT = httpx.Timeout(20.0)
FLW_TRANSFER_URL = "https://api.flutterwave.com/v3/transfers"
FLW_BILLS_URL = "https://api.flutterwave.com/v3/bills"


def _get_secret() -> str:
    return os.getenv("FLW_SECRET_KEY", "").strip()


async def initiate_transfer(
    *,
    bank_code: str,
    account_number: str,
    amount: float,
    currency: str,
    narration: str | None = None,
    beneficiary_name: str | None = None,
    reference: str | None = None,
    http_client: httpx.AsyncClient | None = None,
    retries: int = 1,
) -> dict[str, Any]:
    """
    Initiate a Flutterwave bank transfer and return a normalized result dict.
    """

    payload = {
        "account_bank": bank_code,
        "account_number": account_number,
        "amount": round(amount, 2),
        "currency": currency,
        "narration": narration or "Payment via Whizer",
        "reference": reference or _generate_reference(),
        "beneficiary_name": beneficiary_name,
    }

    response = await _post_with_retry(
        url=FLW_TRANSFER_URL,
        payload=payload,
        http_client=http_client,
        retries=retries,
    )
    return _normalize_provider_response(response)


async def initiate_airtime_purchase(
    *,
    phone_number: str,
    amount: float,
    currency: str = "NGN",
    narration: str | None = None,
    reference: str | None = None,
    http_client: httpx.AsyncClient | None = None,
    retries: int = 1,
) -> dict[str, Any]:
    """
    Initiate an airtime purchase using Flutterwave's bills endpoint.
    """

    payload = {
        "country": "NG",
        "customer": phone_number,
        "amount": round(amount, 2),
        "recurrence": "ONCE",
        "type": "AIRTIME",
        "reference": reference or _generate_reference(),
        "narration": narration or "Airtime via Whizer",
        "currency": currency,
    }

    response = await _post_with_retry(
        url=FLW_BILLS_URL,
        payload=payload,
        http_client=http_client,
        retries=retries,
    )
    return _normalize_provider_response(response)


async def _post_with_retry(
    *,
    url: str,
    payload: dict[str, Any],
    http_client: httpx.AsyncClient | None,
    retries: int,
) -> dict[str, Any]:
    secret = _get_secret()
    if not secret:
        raise RuntimeError("FLW_SECRET_KEY not configured.")

    headers = {"Authorization": f"Bearer {secret}"}

    attempt = 0
    last_error: Exception | None = None

    while attempt <= retries:
        attempt += 1
        try:
            if http_client is None:
                async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT) as session:
                    resp = await session.post(url, headers=headers, json=payload)
            else:
                resp = await http_client.post(url, headers=headers, json=payload)

            resp.raise_for_status()
            data = resp.json()
            return data
        except Exception as exc:  # pragma: no cover - network failure path
            last_error = exc
            if attempt > retries:
                raise

    raise RuntimeError(f"Flutterwave request failed: {last_error}")  # pragma: no cover


def _generate_reference() -> str:
    return f"whizer_txn_{uuid.uuid4().hex[:12]}"


def _normalize_provider_response(response: dict[str, Any]) -> dict[str, Any]:
    status: Literal["success", "failed"] = "success" if response.get("status") == "success" else "failed"

    data = response.get("data") or {}
    return {
        "status": status,
        "reference": data.get("reference") or data.get("tx_ref"),
        "provider_message": response.get("message"),
        "provider_response": response,
    }
