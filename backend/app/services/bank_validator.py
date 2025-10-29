from __future__ import annotations

import asyncio
import os
from functools import lru_cache
from typing import Iterable

import httpx
from rapidfuzz import fuzz

from app.schemas import IntentResponse, ValidationResult

FLW_API_URL = "https://api.flutterwave.com/v3/accounts/resolve"
FLW_SECRET = os.getenv("FLW_SECRET_KEY", "").strip()
DEFAULT_TIMEOUT = httpx.Timeout(10.0)

# Basic mapping of Nigerian bank names/aliases to Flutterwave codes.
_BANK_CODE_MAP = {
    "044": "044",  # Access Bank
    "access": "044",
    "access bank": "044",
    "diamond": "063",
    "063": "063",
    "011": "011",  # First Bank
    "first bank": "011",
    "firstbank": "011",
    "214": "214",  # FCMB
    "fcmb": "214",
    "070": "070",  # Fidelity
    "fidelity": "070",
    "058": "058",  # GTBank
    "gtbank": "058",
    "gtb": "058",
    "050": "050",  # Ecobank
    "ecobank": "050",
    "215": "215",  # Unity
    "unity": "215",
    "035": "035",  # Wema
    "wema": "035",
    "033": "033",  # UBA
    "uba": "033",
    "057": "057",  # Zenith
    "zenith": "057",
    "068": "068",  # Standard Chartered
    "standard chartered": "068",
    "232": "232",  # Sterling
    "sterling": "232",
    "301": "301",  # Jaiz
    "jaiz": "301",
    "221": "221",  # Stanbic
    "stanbic": "221",
    "100": "100",  # Suntrust
    "suntrust": "100",
    "103": "103",  # Titan Trust
    "titan": "103",
    "999": "999",  # Placeholder for fintech microfinance codes
}

_validation_cache: dict[tuple[str, str], ValidationResult] = {}
_cache_lock = asyncio.Lock()


def resolve_bank_code(bank_name_or_code: str | None) -> str | None:
    """Normalize a bank label or code into Flutterwave's numeric identifier."""

    if not bank_name_or_code:
        return None

    candidate = bank_name_or_code.strip().lower()
    digits = "".join(ch for ch in candidate if ch.isdigit())
    if len(digits) in {3, 4}:
        return digits[:3] if len(digits) > 3 else digits

    return _BANK_CODE_MAP.get(candidate)


async def apply_validation(intent: IntentResponse) -> IntentResponse:
    """Attach validation metadata for each eligible action."""

    enriched = intent.model_copy(deep=True)
    tasks: list[tuple[int, asyncio.Task[ValidationResult]]] = []

    for index, action in enumerate(enriched.actions):
        beneficiary = action.beneficiary
        if not beneficiary or not beneficiary.account_number or not beneficiary.bank:
            continue

        bank_code = resolve_bank_code(beneficiary.bank)
        if not bank_code:
            action.validation = ValidationResult(
                status="unverified",
                reason="Bank code could not be resolved.",
            )
            continue

        cache_key = (bank_code, beneficiary.account_number)
        cached = _validation_cache.get(cache_key)
        if cached:
            action.validation = cached
            continue

        task = asyncio.create_task(
            validate_bank_details(
                bank_code=bank_code,
                account_number=beneficiary.account_number,
                user_name=beneficiary.name,
            )
        )
        tasks.append((index, task))

    if tasks:
        results = await asyncio.gather(*(task for _, task in tasks), return_exceptions=True)
        for (index, _), result in zip(tasks, results, strict=False):
            action = enriched.actions[index]
            if isinstance(result, ValidationResult):
                action.validation = result
                await _cache_validation(
                    resolve_bank_code(action.beneficiary.bank),
                    action.beneficiary.account_number,
                    result,
                )
                if result.follow_up_question:
                    _append_follow_up(enriched, result.follow_up_question)
            else:
                action.validation = ValidationResult(
                    status="unverified",
                    reason="Validation service error.",
                )

    return enriched


async def _cache_validation(
    bank_code: str | None,
    account_number: str | None,
    result: ValidationResult,
) -> None:
    if not bank_code or not account_number:
        return
    async with _cache_lock:
        _validation_cache[(bank_code, account_number)] = result


def _append_follow_up(intent: IntentResponse, message: str) -> None:
    if not message:
        return
    if intent.follow_up_question:
        if message not in intent.follow_up_question:
            intent.follow_up_question += f" {message}"
    else:
        intent.follow_up_question = message


async def validate_bank_details(
    bank_code: str,
    account_number: str,
    user_name: str | None = None,
    http_client: httpx.AsyncClient | None = None,
) -> ValidationResult:
    """Call Flutterwave's account resolver and compare beneficiary names."""

    if not FLW_SECRET:
        return ValidationResult(
            status="unverified",
            reason="FLW_SECRET_KEY not configured.",
        )

    params = {"account_number": account_number, "account_bank": bank_code}
    headers = {"Authorization": f"Bearer {FLW_SECRET}"}
    attempts = 0
    last_error: str | None = None

    while attempts < 2:
        attempts += 1
        try:
            if http_client is None:
                async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT) as session:
                    data = await _fetch_account_data(session, headers, params)
            else:
                data = await _fetch_account_data(http_client, headers, params)
        except Exception as exc:  # pragma: no cover - network failure path
            last_error = str(exc)
            break

        status = (data or {}).get("status")
        if status == "success":
            return _build_success_result(data, user_name)

        last_error = (data or {}).get("message") or "Unable to verify bank account."

    return ValidationResult(
        status="failed",
        reason=last_error or "Unable to verify bank account.",
        follow_up_question="Unable to verify the recipient's bank account at the moment. Proceed anyway?",
    )


async def _fetch_account_data(
    client: httpx.AsyncClient,
    headers: dict[str, str],
    params: dict[str, str],
) -> dict:
    response = await client.get(FLW_API_URL, headers=headers, params=params)
    response.raise_for_status()
    return response.json()


def _build_success_result(data: dict, user_name: str | None) -> ValidationResult:
    account_data = data.get("data") or {}
    verified_name = (account_data.get("account_name") or "").strip()

    score: float | None = None
    follow_up: str | None = None
    status = "passed"

    if user_name and verified_name:
        score = float(fuzz.ratio(user_name.lower(), verified_name.lower()))
        if score < 80:
            status = "failed"
            follow_up = f"This account is registered to {verified_name}. Proceed anyway?"

    return ValidationResult(
        status=status,
        verified_name=verified_name or None,
        match_score=score,
        follow_up_question=follow_up,
    )

