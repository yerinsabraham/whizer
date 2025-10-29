from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from difflib import SequenceMatcher
from typing import Iterable, List

from app.schemas import Action, ActionType, Beneficiary, IntentResponse

NAME_MATCH_THRESHOLD = 0.6
HIGH_CONFIDENCE_THRESHOLD = 0.9


@dataclass
class ContactRecord:
    contact_id: str
    name: str
    bank: str
    account_number: str
    usage_count: int = 0
    last_used: datetime | None = None
    metadata: dict[str, str] = field(default_factory=dict)
    last_validation_status: str | None = None
    last_validation_score: float | None = None
    verified_name: str | None = None


@dataclass
class ContactMatch:
    contact: ContactRecord
    score: float
    account_exact: bool = False


def _default_contacts() -> list[ContactRecord]:
    return [
        ContactRecord(
            contact_id="c_1",
            name="Bola Ade",
            bank="GTBank",
            account_number="0123456789",
            usage_count=5,
        ),
        ContactRecord(
            contact_id="c_2",
            name="Bola Johnson",
            bank="First Bank",
            account_number="1234567890",
            usage_count=2,
        ),
        ContactRecord(
            contact_id="c_3",
            name="Tobi Jamal",
            bank="UBA",
            account_number="9031104045",
            usage_count=4,
        ),
        ContactRecord(
            contact_id="c_4",
            name="David Alaba",
            bank="Access Bank",
            account_number="2223334445",
            usage_count=3,
        ),
    ]


_CONTACTS: dict[str, ContactRecord] = {c.contact_id: c for c in _default_contacts()}


def list_contacts() -> list[ContactRecord]:
    return list(_CONTACTS.values())


def set_contact_store(records: Iterable[ContactRecord]) -> None:
    """Replace the in-memory contact store (primarily for tests / seeding)."""

    _CONTACTS.clear()
    for record in records:
        _CONTACTS[record.contact_id] = record


def upsert_contact(record: ContactRecord) -> None:
    _CONTACTS[record.contact_id] = record


def mark_contact_used(contact_id: str) -> None:
    contact = _CONTACTS.get(contact_id)
    if not contact:
        return
    contact.usage_count += 1
    contact.last_used = datetime.now(tz=timezone.utc)


def record_successful_action(action: Action) -> None:
    """
    Persist contact details after a confirmed transaction.
    Call this from the payment completion workflow.
    """

    beneficiary = action.beneficiary
    if not beneficiary or not beneficiary.account_number:
        return

    contact_id = beneficiary.contact_id or f"contact_{beneficiary.account_number}"
    contact = _CONTACTS.get(contact_id)
    if contact:
        contact.name = beneficiary.name or contact.name
        contact.bank = beneficiary.bank or contact.bank
        contact.account_number = beneficiary.account_number or contact.account_number
        mark_contact_used(contact.contact_id)
        _sync_validation(contact, action)
        return

    new_contact = ContactRecord(
        contact_id=contact_id,
        name=beneficiary.name or "Unknown",
        bank=beneficiary.bank or "",
        account_number=beneficiary.account_number,
        usage_count=1,
        last_used=datetime.now(tz=timezone.utc),
    )
    _sync_validation(new_contact, action)
    upsert_contact(new_contact)


def enrich_intent_with_contacts(intent: IntentResponse) -> IntentResponse:
    """Fill in missing beneficiary details based on prior contact memory."""

    enriched = intent.model_copy(deep=True)
    clarification_messages: list[str] = []

    for action in enriched.actions:
        if action.type not in (ActionType.transfer, ActionType.bill):
            continue
        if not action.beneficiary:
            action.beneficiary = Beneficiary()

        matches = find_contact_matches(
            name=action.beneficiary.name,
            account_number=action.beneficiary.account_number,
        )
        if not matches:
            continue

        if _should_autofill(matches):
            selected = matches[0]
            _apply_contact_to_action(action, selected.contact)
            mark_contact_used(selected.contact.contact_id)
        else:
            clarification_messages.append(
                _build_clarification_prompt(action.beneficiary.name, matches)
            )

    if clarification_messages:
        if enriched.follow_up_question:
            enriched.follow_up_question += " " + " ".join(clarification_messages)
        else:
            enriched.follow_up_question = " ".join(clarification_messages)
    elif all(not action.missing_fields for action in enriched.actions):
        enriched.follow_up_question = None

    return enriched


def find_contact_matches(
    name: str | None,
    account_number: str | None,
    limit: int = 5,
) -> list[ContactMatch]:
    """Return ranked contact matches for the provided beneficiary hints."""

    normalized_account = _normalize_account(account_number)
    normalized_name = _normalize_name(name)

    matches: list[ContactMatch] = []
    for contact in _CONTACTS.values():
        account_match = False
        score = 0.0

        if normalized_account and contact.account_number == normalized_account:
            score = 1.0
            account_match = True
        elif normalized_name:
            contact_name = _normalize_name(contact.name)
            score = _name_similarity(normalized_name, contact_name)
            if contact_name.startswith(normalized_name):
                score = max(score, 0.92)
            elif normalized_name in contact_name:
                score = max(score, 0.8)

        if score >= NAME_MATCH_THRESHOLD or account_match:
            matches.append(ContactMatch(contact=contact, score=score, account_exact=account_match))

    matches.sort(
        key=lambda match: (
            match.account_exact,
            round(match.score, 4),
            match.contact.usage_count,
            match.contact.last_used or datetime.min.replace(tzinfo=timezone.utc),
        ),
        reverse=True,
    )
    return matches[:limit]


def _should_autofill(matches: list[ContactMatch]) -> bool:
    if not matches:
        return False

    top = matches[0]
    if top.account_exact:
        return True

    if len(matches) == 1 and top.score >= 0.7:
        return True

    if top.score >= HIGH_CONFIDENCE_THRESHOLD:
        if len(matches) == 1:
            return True
        second = matches[1]
        return top.score - second.score >= 0.15
    return False


def _apply_contact_to_action(action: Action, contact: ContactRecord) -> None:
    beneficiary = action.beneficiary
    if not beneficiary:
        return

    if not beneficiary.name or beneficiary.name.lower() in contact.name.lower():
        beneficiary.name = contact.name
    if not beneficiary.bank:
        beneficiary.bank = contact.bank
    if not beneficiary.account_number:
        beneficiary.account_number = contact.account_number
    beneficiary.contact_id = contact.contact_id

    resolved_fields = {
        field
        for field, value in (
            ("bank", beneficiary.bank),
            ("account_number", beneficiary.account_number),
            ("name", beneficiary.name),
        )
        if value
    }
    if resolved_fields:
        action.missing_fields = [
            field for field in action.missing_fields if field not in resolved_fields
        ]


def _sync_validation(contact: ContactRecord, action: Action) -> None:
    validation = action.validation
    if not validation:
        return
    contact.last_validation_status = validation.status
    contact.last_validation_score = validation.match_score
    contact.verified_name = validation.verified_name or contact.verified_name
    contact.metadata["last_validation_status"] = validation.status
    if validation.match_score is not None:
        contact.metadata["last_validation_score"] = str(validation.match_score)
    if validation.verified_name:
        contact.metadata["verified_name"] = validation.verified_name


def _build_clarification_prompt(name_hint: str | None, matches: list[ContactMatch]) -> str:
    top_options = matches[:2]
    formatted = [
        f"{match.contact.name} at {match.contact.bank}"
        for match in top_options
    ]
    options_text = " and ".join(formatted) if len(formatted) == 2 else formatted[0]
    recipient = name_hint or "this recipient"
    return (
        f"You’ve previously paid {options_text} for '{recipient}'. "
        "Which contact should I use?"
    )


def _normalize_account(account_number: str | None) -> str | None:
    if not account_number:
        return None
    digits = "".join(ch for ch in account_number if ch.isdigit())
    return digits or None


def _normalize_name(value: str | None) -> str | None:
    if not value:
        return None
    return " ".join(value.lower().strip().split())


def _name_similarity(left: str, right: str) -> float:
    if not left or not right:
        return 0.0
    return SequenceMatcher(None, left, right).ratio()
