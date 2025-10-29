from fastapi import APIRouter

from app.schemas import IntentCommand, IntentResponse
from app.services.intent_parser import parse_with_heuristics

router = APIRouter(prefix="/intents", tags=["Intents"])


@router.get("/health", summary="Intents service heartbeat")
def intents_health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/", response_model=IntentResponse, summary="Heuristic parse of natural-language command")
def analyze_intent(payload: IntentCommand) -> IntentResponse:
    """Expose the built-in heuristic parser for lightweight/offline use."""

    return parse_with_heuristics(payload.command)
