from __future__ import annotations

from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class IntentCommand(BaseModel):
    """Inbound payload containing the raw text/voice instruction."""

    # Exact user utterance transcript being parsed.
    command: str = Field(
        ...,
        min_length=1,
        description="Raw voice/text instruction from the user.",
    )


class ActionType(str, Enum):
    """Canonical action types that Whizer currently supports."""

    transfer = "transfer"
    airtime = "airtime"
    bill = "bill"
    unknown = "unknown"


class Beneficiary(BaseModel):
    """Normalized payee/biller representation for an individual action."""

    model_config = ConfigDict(extra="forbid")

    # Display name or alias extracted from user text.
    name: str | None = Field(
        default=None,
        description="Payee name or alias normalized from the original command.",
    )
    # Bank or provider that will receive the payment.
    bank: str | None = Field(
        default=None,
        description="Financial institution or service provider for the beneficiary.",
    )
    # Target account or wallet identifier required to route funds.
    account_number: str | None = Field(
        default=None,
        description="Account number / wallet ID belonging to the beneficiary.",
    )
    # Optional CRM reference, contact, or phone number stored in Whizer.
    contact_id: str | None = Field(
        default=None,
        description="Optional reference to a saved contact or phone number.",
    )

    @field_validator("name", "bank", "contact_id", mode="before")
    @classmethod
    def _strip_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("account_number", mode="before")
    @classmethod
    def _normalize_account_number(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits_only = "".join(ch for ch in value if ch.isdigit())
        if digits_only and not (6 <= len(digits_only) <= 20):
            raise ValueError("Account numbers must be between 6 and 20 digits.")
        return digits_only or None


class ValidationResult(BaseModel):
    """Represents the status of bank/account verification."""

    status: Literal["passed", "failed", "unverified"] = Field(
        default="unverified",
        description="High-level validation outcome.",
    )
    verified_name: str | None = Field(
        default=None,
        description="Account name returned by the upstream validation provider.",
    )
    match_score: float | None = Field(
        default=None,
        ge=0,
        le=100,
        description="Percent similarity between provided and verified names.",
    )
    reason: str | None = Field(
        default=None,
        description="Failure reason supplied when validation does not pass.",
    )
    follow_up_question: str | None = Field(
        default=None,
        description="Clarifying question to surface to the user after mismatch.",
    )


class Action(BaseModel):
    """Single atomic instruction (transfer/airtime/bill) extracted from text."""

    model_config = ConfigDict(extra="forbid", use_enum_values=True)

    # Classified action label.
    type: ActionType = Field(
        default=ActionType.unknown,
        description="Canonical action category inferred from the user's text.",
    )
    # Monetary amount associated with this action.
    amount: float | None = Field(
        default=None,
        gt=0,
        description="Amount to move for this action; omitted when not yet known.",
    )
    # ISO currency code (defaults to Nigerian Naira).
    currency: str = Field(
        default="NGN",
        min_length=3,
        max_length=3,
        description="ISO 4217 currency code for the amount (default: NGN).",
    )
    # Payee/biller receiving the funds.
    beneficiary: Beneficiary = Field(
        default_factory=Beneficiary,
        description="Structured beneficiary payload tied to this action.",
    )
    # Fields that must be collected before executing the action.
    missing_fields: list[str] = Field(
        default_factory=list,
        description="Required attributes the parser could not infer (e.g. 'bank').",
    )
    # Real-time bank validation metadata.
    validation: ValidationResult | None = Field(
        default=None,
        description="Outcome of external bank/account verification.",
    )

    @field_validator("currency")
    @classmethod
    def _currency_uppercase(cls, value: str) -> str:
        normalized = value.upper()
        if len(normalized) != 3:
            raise ValueError("Currency codes must be 3 characters (ISO 4217).")
        return normalized

    @field_validator("missing_fields")
    @classmethod
    def _normalize_missing_fields(cls, values: list[str]) -> list[str]:
        seen: set[str] = set()
        normalized: list[str] = []
        for field in values:
            cleaned = field.strip()
            if cleaned and cleaned not in seen:
                seen.add(cleaned)
                normalized.append(cleaned)
        return normalized


class IntentResponse(BaseModel):
    """Top-level response returned to the frontend for confirmation."""

    model_config = ConfigDict(extra="forbid", use_enum_values=True)

    # Original text that produced this parsing result.
    text: str = Field(
        ...,
        description="Original user command that was parsed into structured actions.",
    )
    # One or more actions recognized within the command.
    actions: list[Action] = Field(
        ...,
        min_length=1,
        description="Collection of payment actions discovered in the command.",
    )
    # Follow-up question to collect missing context.
    follow_up_question: str | None = Field(
        default=None,
        description="Optional question when user clarification is required.",
    )
    # Overall AI confidence score for the entire parse.
    confidence: float = Field(
        ...,
        ge=0,
        le=1,
        description="Overall parser confidence between 0 and 1.",
    )
