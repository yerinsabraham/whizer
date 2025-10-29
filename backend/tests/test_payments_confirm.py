from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes import payments
from app.schemas import Action, ActionType, Beneficiary, IntentResponse, ValidationResult
from app.services import contact_memory
from app.services.contact_memory import ContactRecord


test_app = FastAPI()
test_app.include_router(payments.router, prefix="/api")
client = TestClient(test_app)


def _build_intent() -> IntentResponse:
    return IntentResponse(
        text="Send money",
        actions=[
            Action(
                type=ActionType.transfer,
                amount=5000,
                beneficiary=Beneficiary(name="Test User", bank="GTBank", account_number="0123456789"),
                missing_fields=[],
                validation=ValidationResult(status="passed", verified_name="Test User", match_score=100.0),
            )
        ],
        follow_up_question=None,
        confidence=0.95,
    )


def test_confirm_payment_updates_contact_store() -> None:
    contact_memory.set_contact_store(
        [
            ContactRecord(
                contact_id="contact_0123456789",
                name="Test User",
                bank="GTBank",
                account_number="0123456789",
                usage_count=0,
            )
        ]
    )

    intent = _build_intent()
    response = client.post(
        "/api/payments/confirm",
        json={
            "intent": intent.model_dump(),
            "transaction_reference": "ref_123",
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "recorded"

    stored = contact_memory.list_contacts()[0]
    assert stored.usage_count == 1
    assert stored.last_validation_status == "passed"
    assert stored.last_validation_score == 100.0
