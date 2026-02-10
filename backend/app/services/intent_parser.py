from __future__ import annotations

import re
from typing import Iterable

from app.schemas import Action, ActionType, Beneficiary, IntentResponse

CLAUSE_SPLIT_REGEX = re.compile(r"\b(?:and then|and|&)\b", re.IGNORECASE)
AMOUNT_REGEX = re.compile(
    r"(?:₦|\bngn\b|\bnaira\b)\s*([\d,]+(?:\.\d{1,2})?)", re.IGNORECASE
)
GENERIC_AMOUNT_REGEX = re.compile(r"\b([\d,]+(?:\.\d{1,2})?)\b")
SHORT_AMOUNT_REGEX = re.compile(r"(\d+(?:\.\d+)?)\s*([kmb])\b", re.IGNORECASE)
ACCOUNT_REGEX = re.compile(r"\b\d{10}\b")
PHONE_REGEX = re.compile(r"\b(?:0\d{10}|234\d{10})\b")
NAME_REGEX = re.compile(r"(?:to|for)\s+([A-Za-z][A-Za-z\s'.-]{1,60})", re.IGNORECASE)

SHORT_AMOUNT_MULTIPLIERS = {"k": 1_000, "m": 1_000_000, "b": 1_000_000_000}

TRANSFER_KEYWORDS = {
    "transfer",
    "send",
    "pay",
    "move",
    "give",
    "wire",
    "dash",
    "settle",
    "fund",
    "credit",
    "remit",
    "forward",
}
AIRTIME_KEYWORDS = {
    "airtime",
    "top up",
    "top-up",
    "recharge",
    "recharge card",
    "recharge airtime",
    "buy airtime",
    "buy data",
    "data bundle",
    "load card",
    "load airtime",
}
BILL_KEYWORDS = {
    "bill",
    "electricity",
    "power",
    "utility",
    "cable",
    "subscription",
    "nepa",
    "phcn",
    "ikeja electric",
    "eko electric",
    "dstv",
    "gotv",
    "startimes",
    "startime",
    "bet9ja",
    "sportybet",
    "tax",
    "water",
    "kaduna electric",
    "abuja electric",
}

BANK_KEYWORDS = {
    "access": "Access Bank",
    "access bank": "Access Bank",
    "accessbank": "Access Bank",
    "diamond": "Access Bank",
    "gtb": "GTBank",
    "gt bank": "GTBank",
    "gtbank": "GTBank",
    "guaranty": "GTBank",
    "guaranty trust": "GTBank",
    "guaranty trust bank": "GTBank",
    "uba": "UBA",
    "uba bank": "UBA",
    "united bank for africa": "UBA",
    "zenith": "Zenith Bank",
    "zenith bank": "Zenith Bank",
    "first bank": "First Bank",
    "firstbank": "First Bank",
    "first bn": "First Bank",
    "firstbnk": "First Bank",
    "fcmb": "FCMB",
    "first city": "FCMB",
    "fidelity": "Fidelity Bank",
    "fidelity bank": "Fidelity Bank",
    "wema": "Wema Bank",
    "wema bank": "Wema Bank",
    "alat": "Wema Bank",
    "polaris": "Polaris Bank",
    "polaris bank": "Polaris Bank",
    "sterling": "Sterling Bank",
    "sterling bank": "Sterling Bank",
    "union": "Union Bank",
    "union bank": "Union Bank",
    "stanbic": "Stanbic IBTC",
    "stanbic ibtc": "Stanbic IBTC",
    "ibtc": "Stanbic IBTC",
    "ecobank": "Ecobank",
    "eco bank": "Ecobank",
    "keystone": "Keystone Bank",
    "keystone bank": "Keystone Bank",
    "unity": "Unity Bank",
    "unity bank": "Unity Bank",
    "heritage": "Heritage Bank",
    "heritage bank": "Heritage Bank",
    "jaiz": "Jaiz Bank",
    "jaiz bank": "Jaiz Bank",
    "citibank": "Citibank",
    "citi": "Citibank",
    "providus": "Providus Bank",
    "providus bank": "Providus Bank",
    "suntrust": "SunTrust Bank",
    "suntrust bank": "SunTrust Bank",
    "titan": "Titan Trust Bank",
    "titan bank": "Titan Trust Bank",
    "vfd": "VFD Microfinance Bank",
    "vfd bank": "VFD Microfinance Bank",
    "moniepoint": "Moniepoint",
    "monie point": "Moniepoint",
    "opay": "OPay",
    "o pay": "OPay",
    "palmpay": "PalmPay",
    "palm pay": "PalmPay",
    "kuda": "Kuda Bank",
    "kuda bank": "Kuda Bank",
    "carbon": "Carbon",
    "fairmoney": "FairMoney",
    "chipper": "Chipper Cash",
    "chipper cash": "Chipper Cash",
    "flutterwave": "Flutterwave",
    "paystack": "Paystack",
    "interswitch": "Interswitch",
    "rubies": "Rubies Bank",
    "rubies bank": "Rubies Bank",
    "sparkle": "Sparkle",
}

SERVICE_KEYWORDS: dict[str, tuple[str, ActionType]] = {
    "mtn": ("MTN", ActionType.airtime),
    "mtn nigeria": ("MTN", ActionType.airtime),
    "glo": ("Glo", ActionType.airtime),
    "globacom": ("Glo", ActionType.airtime),
    "airtel": ("Airtel", ActionType.airtime),
    "9mobile": ("9mobile", ActionType.airtime),
    "9 mobile": ("9mobile", ActionType.airtime),
    "etisalat": ("9mobile", ActionType.airtime),
    "smile": ("Smile", ActionType.airtime),
    "spectranet": ("Spectranet", ActionType.airtime),
    "ntel": ("NTEL", ActionType.airtime),
    "nepa": ("NEPA", ActionType.bill),
    "phcn": ("PHCN", ActionType.bill),
    "ikeja electric": ("Ikeja Electric", ActionType.bill),
    "ikeja disco": ("Ikeja Electric", ActionType.bill),
    "eko electric": ("Eko Electric", ActionType.bill),
    "eko disco": ("Eko Electric", ActionType.bill),
    "ibedc": ("IBEDC", ActionType.bill),
    "ikedc": ("IKEDC", ActionType.bill),
    "aedc": ("AEDC", ActionType.bill),
    "bedc": ("BEDC", ActionType.bill),
    "kedco": ("KEDCO", ActionType.bill),
    "kaedco": ("KAEDCO", ActionType.bill),
    "jed": ("JED", ActionType.bill),
    "jos electric": ("JED", ActionType.bill),
    "phed": ("PHED", ActionType.bill),
    "kaduna electric": ("Kaduna Electric", ActionType.bill),
    "abuja electric": ("AEDC", ActionType.bill),
    "abuja disco": ("AEDC", ActionType.bill),
    "dstv": ("DSTV", ActionType.bill),
    "gotv": ("GOTV", ActionType.bill),
    "startimes": ("Startimes", ActionType.bill),
    "startime": ("Startimes", ActionType.bill),
    "startimes tv": ("Startimes", ActionType.bill),
    "bet9ja": ("Bet9ja", ActionType.bill),
    "sportybet": ("SportyBet", ActionType.bill),
    "western lotto": ("Western Lotto", ActionType.bill),
    "ikeja electric bill": ("Ikeja Electric", ActionType.bill),
}

FOLLOW_UP_COPY = {
    "amount": "How much should we process for that request?",
    "name": "Who should receive the funds?",
    "bank": "Which bank should receive this transfer?",
    "account_number": "What account number should we use?",
    "contact_id": "What phone number or contact should get the airtime?",
}


def parse_with_heuristics(text: str) -> IntentResponse:
    """Best-effort parser that structures commands without LLM support."""

    normalized = text.strip()
    clauses = _split_into_clauses(normalized)
    actions = [_build_action(clause, normalized) for clause in clauses]

    if not actions:
        actions = [
            Action(
                type=ActionType.unknown,
                currency="NGN",
                beneficiary=Beneficiary(),
                missing_fields=["amount", "name", "bank", "account_number"],
            )
        ]

    follow_up = _next_follow_up_question(actions)
    confidence = _estimate_confidence(actions)

    return IntentResponse(
        text=normalized,
        actions=actions,
        follow_up_question=follow_up,
        confidence=confidence,
    )


def _split_into_clauses(text: str) -> list[str]:
    """Break a sentence into smaller intent-sized phrases."""

    if not text:
        return []
    fragments = CLAUSE_SPLIT_REGEX.split(text)
    return [fragment.strip(" ,.") for fragment in fragments if fragment.strip(" ,.")]


def _build_action(fragment: str, full_text: str) -> Action:
    """Create an Action object from a clause fragment."""

    action_type = _infer_action_type(fragment)
    amount = _extract_amount(fragment)
    bank = _extract_bank(fragment) or _extract_bank(full_text)
    account_number = _extract_account_number(fragment)
    contact_id = _extract_contact_id(fragment)
    name = _extract_name(fragment)

    missing_fields = _compute_missing_fields(
        action_type,
        amount,
        name,
        bank,
        account_number,
        contact_id,
    )

    beneficiary = Beneficiary(
        name=name,
        bank=bank,
        account_number=account_number,
        contact_id=contact_id,
    )

    return Action(
        type=action_type,
        amount=amount,
        currency="NGN",
        beneficiary=beneficiary,
        missing_fields=missing_fields,
    )


def _infer_action_type(fragment: str) -> ActionType:
    """Heuristically determine the action category."""

    text = fragment.lower()
    service_hint = _match_service_keyword(text)
    if service_hint and service_hint[1]:
        return service_hint[1]

    if any(keyword in text for keyword in AIRTIME_KEYWORDS):
        return ActionType.airtime
    if any(keyword in text for keyword in BILL_KEYWORDS):
        return ActionType.bill
    if any(keyword in text for keyword in TRANSFER_KEYWORDS):
        return ActionType.transfer
    return ActionType.unknown


def _extract_amount(fragment: str) -> float | None:
    """Pull out the monetary value referenced in the fragment."""

    normalized_fragment = _expand_amount_shorthand(fragment)
    match = AMOUNT_REGEX.search(normalized_fragment)
    if match:
        return _safe_float(match.group(1))

    # Fallback: grab the first standalone number that does not look like an account/phone number.
    for match in GENERIC_AMOUNT_REGEX.finditer(normalized_fragment):
        candidate = match.group(1)
        digits_only = candidate.replace(",", "")
        if 1 <= len(digits_only) <= 9:  # avoid 10-11 digit account/phone numbers
            value = _safe_float(candidate)
            if value:
                return value
    return None


def _extract_account_number(fragment: str) -> str | None:
    """Look for 10-digit Nigerian account numbers."""

    match = ACCOUNT_REGEX.search(fragment)
    return match.group(0) if match else None


def _extract_contact_id(fragment: str) -> str | None:
    """Pull out Nigerian phone numbers used for airtime requests."""

    match = PHONE_REGEX.search(fragment)
    return match.group(0) if match else None


def _extract_bank(text: str) -> str | None:
    """Match known bank keywords."""

    lowered = text.lower()
    for keyword, display in sorted(
        BANK_KEYWORDS.items(), key=lambda item: len(item[0]), reverse=True
    ):
        if keyword in lowered:
            return display
    return None


def _extract_name(fragment: str) -> str | None:
    """Attempt to capture the beneficiary name from the clause."""

    service_hint = _match_service_keyword(fragment.lower())
    if service_hint:
        return service_hint[0]

    match = NAME_REGEX.search(fragment)
    if match:
        cleaned = _cleanup_name(match.group(1))
        if cleaned:
            return cleaned

    # Fallback: look for capitalized tokens.
    words = re.findall(r"[A-Za-z]{2,}", fragment)
    if words:
        candidate = " ".join(words[:2])
        return _cleanup_name(candidate)
    return None


def _cleanup_name(raw_name: str | None) -> str | None:
    if not raw_name:
        return None
    sanitized = re.sub(r"\s{2,}", " ", raw_name).strip(" ,.")
    sanitized = re.split(r"\b(?:at|with|in)\b", sanitized, maxsplit=1)[0].strip(" ,.")
    if not sanitized:
        return None
    sanitized = _strip_bank_suffix(sanitized)
    if not sanitized:
        return None
    return " ".join(part.capitalize() for part in sanitized.split())


def _compute_missing_fields(
    action_type: ActionType,
    amount: float | None,
    name: str | None,
    bank: str | None,
    account_number: str | None,
    contact_id: str | None,
) -> list[str]:
    """Return a deduplicated list of missing required fields."""

    missing: list[str] = []
    for field_name in _required_fields(action_type):
        value = {
            "amount": amount,
            "name": name,
            "bank": bank,
            "account_number": account_number,
            "contact_id": contact_id,
        }.get(field_name)

        if value in (None, ""):
            missing.append(field_name)

    return missing


def _required_fields(action_type: ActionType) -> list[str]:
    """List the mandatory values per action type."""

    base = ["amount"]
    if action_type == ActionType.transfer:
        return base + ["name", "bank", "account_number"]
    if action_type == ActionType.bill:
        return base + ["name", "account_number"]
    if action_type == ActionType.airtime:
        return base + ["contact_id"]
    return base


def _next_follow_up_question(actions: Iterable[Action]) -> str | None:
    """Pick the highest-priority follow-up question."""

    for action in actions:
        if not action.missing_fields:
            continue
        for field in action.missing_fields:
            prompt = FOLLOW_UP_COPY.get(field)
            if prompt:
                return prompt
    return None


def _estimate_confidence(actions: list[Action]) -> float:
    """Produce a simple aggregate confidence score."""

    if not actions:
        return 0.0

    completeness = []
    for action in actions:
        required = _required_fields(action.type)
        filled = len(required) - len(action.missing_fields)
        completeness.append(filled / len(required))

    avg_completeness = sum(completeness) / len(completeness)
    score = 0.35 + (0.5 * avg_completeness)
    return round(min(max(score, 0.1), 0.95), 2)


def _safe_float(raw_value: str) -> float | None:
    """Convert numeric strings to floats without raising errors."""

    cleaned = raw_value.replace(",", "")
    try:
        return float(cleaned)
    except (TypeError, ValueError):
        return None


def _expand_amount_shorthand(fragment: str) -> str:
    """Expand values such as 5k or 1.2m into their numeric equivalents."""

    def _replace(match: re.Match[str]) -> str:
        value = float(match.group(1))
        multiplier = SHORT_AMOUNT_MULTIPLIERS.get(match.group(2).lower(), 1)
        expanded = value * multiplier
        if expanded.is_integer():
            return str(int(expanded))
        return str(expanded)

    return SHORT_AMOUNT_REGEX.sub(_replace, fragment)


def _match_service_keyword(text: str) -> tuple[str, ActionType] | None:
    """Detect if the clause references a known telco, utility, or biller."""

    lowered = text.lower()
    for keyword in sorted(SERVICE_KEYWORDS.keys(), key=len, reverse=True):
        if keyword in lowered:
            return SERVICE_KEYWORDS[keyword]
    return None


def _strip_bank_suffix(value: str) -> str:
    """Remove trailing bank names from captured beneficiary labels."""

    lowered = value.lower()
    for keyword in sorted(BANK_KEYWORDS.keys(), key=len, reverse=True):
        if lowered.endswith(keyword):
            stripped = value[: -len(keyword)].rstrip(" ,.")
            if stripped:
                return stripped
    return value
