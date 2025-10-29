import asyncio
import os
import unittest

import httpx
from httpx import Response, Request, MockTransport

from app.schemas import IntentResponse, Action, ActionType, Beneficiary
from app.services import bank_validator
from app.services.bank_validator import resolve_bank_code


class BankValidatorTestCase(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        os.environ["FLW_SECRET_KEY"] = "test_secret"
        bank_validator.FLW_SECRET = "test_secret"

    async def test_resolve_bank_code_handles_alias(self) -> None:
        self.assertEqual(resolve_bank_code("GTBank"), "058")

    async def test_validate_bank_details_success(self) -> None:
        async def handler(request: Request) -> Response:
            return Response(
                200,
                json={
                    "status": "success",
                    "data": {"account_name": "Tobi Jamal"},
                },
            )

        transport = MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            result = await bank_validator.validate_bank_details(
                bank_code="058",
                account_number="0123456789",
                user_name="Tobi Jamal",
                http_client=client,
            )

        self.assertEqual(result.status, "passed")
        self.assertEqual(result.verified_name, "Tobi Jamal")
        self.assertEqual(result.match_score, 100.0)

    async def test_apply_validation_attaches_follow_up_on_mismatch(self) -> None:
        async def handler(request: Request) -> Response:
            return Response(
                200,
                json={
                    "status": "success",
                    "data": {"account_name": "Bola Ade"},
                },
            )

        transport = MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            intent = IntentResponse(
                text="Send funds",
                actions=[
                    Action(
                        type=ActionType.transfer,
                        amount=1000,
                        beneficiary=Beneficiary(name="Different Name", bank="GTBank", account_number="0123456789"),
                        missing_fields=[],
                    )
                ],
                follow_up_question=None,
                confidence=0.9,
            )

            enriched = await bank_validator.apply_validation(intent)

            action = enriched.actions[0]
            self.assertIsNotNone(action.validation)
            self.assertEqual(action.validation.status, "failed")
            self.assertIsNotNone(action.validation.follow_up_question)


if __name__ == "__main__":
    unittest.main()
