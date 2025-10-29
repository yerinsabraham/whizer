from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, List

from app.schemas import Action


@dataclass
class TransactionLogEntry:
    action_index: int
    action_type: str
    amount: float | None
    currency: str
    status: str
    reference: str | None
    metadata: dict[str, Any]
    timestamp: datetime


_LOGS: List[TransactionLogEntry] = []


def record_transaction_event(
    *,
    action_index: int,
    action: Action,
    status: str,
    reference: str | None,
    metadata: dict[str, Any] | None = None,
) -> None:
    """
    Persist a lightweight transaction log entry.
    In production this should write to a durable store (Postgres/Elastic/etc.).
    """

    entry = TransactionLogEntry(
        action_index=action_index,
        action_type=action.type,
        amount=action.amount,
        currency=action.currency,
        status=status,
        reference=reference,
        metadata=metadata or {},
        timestamp=datetime.now(tz=timezone.utc),
    )
    _LOGS.append(entry)


def list_transaction_logs() -> list[TransactionLogEntry]:
    return list(_LOGS)
