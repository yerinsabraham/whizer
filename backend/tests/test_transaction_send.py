from unittest.mock import AsyncMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes import transactions
from app.schemas import ValidationResult


test_app = FastAPI()
test_app.include_router(transactions.router, prefix="/api")
client = TestClient(test_app)


def _base_action() -> dict:
    return {
        "type": "transfer",
        "amount": 5000,
        "currency": "NGN",
        "beneficiary": {
            "name": "Tobi Jamal",
            "bank": "GTBank",
            "account_number": "0123456789",
        },
        "missing_fields": [],
    }


@patch("app.routes.transactions.validate_bank_details", new=AsyncMock(return_value=ValidationResult(status="passed", verified_name="Tobi Jamal", match_score=95)))
@patch("app.routes.transactions.initiate_transfer", new=AsyncMock(return_value={"status": "success", "reference": "ref_123"}))
def test_send_transaction_success(mock_transfer=None, mock_validation=None) -> None:
    action = _base_action()
    payload = {"actions": [action]}

    response = client.post("/api/transaction/send", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "success"
    assert len(body["results"]) == 1
    assert body["results"][0]["result"]["status"] == "success"


@patch(
    "app.routes.transactions.validate_bank_details",
    new=AsyncMock(return_value=ValidationResult(status="failed", reason="Mismatch", follow_up_question="Is this the right account?")),
)
def test_send_transaction_stops_on_validation_failure(mock_validation=None) -> None:
    action = _base_action()
    payload = {"actions": [action]}

    response = client.post("/api/transaction/send", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "failed"
    assert body["results"][0]["result"]["status"] == "failed"
    assert "Mismatch" in body["results"][0]["result"]["message"] or "account" in body["results"][0]["result"]["message"]
