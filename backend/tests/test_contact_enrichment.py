import unittest

from app.schemas import Action, ActionType, Beneficiary, IntentResponse
from app.services import contact_memory
from app.services.contact_memory import ContactRecord, enrich_intent_with_contacts


class ContactEnrichmentTestCase(unittest.TestCase):
    def setUp(self) -> None:
        contact_memory.set_contact_store(
            [
                ContactRecord(
                    contact_id="c_test_1",
                    name="Tobi Jamal",
                    bank="UBA",
                    account_number="9031104045",
                    usage_count=5,
                ),
                ContactRecord(
                    contact_id="c_test_2",
                    name="Bola Ade",
                    bank="GTBank",
                    account_number="0123456789",
                    usage_count=3,
                ),
                ContactRecord(
                    contact_id="c_test_3",
                    name="Bola Johnson",
                    bank="First Bank",
                    account_number="1111222233",
                    usage_count=2,
                ),
            ]
        )

    def test_autofill_single_match(self) -> None:
        intent = IntentResponse(
            text="Send 5k to Tobi",
            actions=[
                Action(
                    type=ActionType.transfer,
                    amount=5000,
                    beneficiary=Beneficiary(name="Tobi"),
                    missing_fields=["bank", "account_number"],
                )
            ],
            follow_up_question=None,
            confidence=0.8,
        )

        enriched = enrich_intent_with_contacts(intent)
        action = enriched.actions[0]

        self.assertEqual(action.beneficiary.bank, "UBA")
        self.assertEqual(action.beneficiary.account_number, "9031104045")
        self.assertEqual(action.beneficiary.contact_id, "c_test_1")
        self.assertEqual(action.missing_fields, [])
        self.assertIsNone(enriched.follow_up_question)

    def test_ambiguous_matches_create_clarification(self) -> None:
        intent = IntentResponse(
            text="Send to Bola",
            actions=[
                Action(
                    type=ActionType.transfer,
                    amount=2000,
                    beneficiary=Beneficiary(name="Bola"),
                    missing_fields=["bank", "account_number"],
                )
            ],
            follow_up_question=None,
            confidence=0.6,
        )

        enriched = enrich_intent_with_contacts(intent)
        action = enriched.actions[0]

        self.assertEqual(action.missing_fields, ["bank", "account_number"])
        self.assertIsNotNone(enriched.follow_up_question)
        self.assertIn("Bola Ade", enriched.follow_up_question)
        self.assertIn("Bola Johnson", enriched.follow_up_question)


if __name__ == "__main__":
    unittest.main()
