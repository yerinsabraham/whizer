import unittest

from app.schemas import ActionType
from app.services.intent_parser import parse_with_heuristics


class IntentParserTestCase(unittest.TestCase):
    def test_transfer_with_bank_abbreviation(self) -> None:
        result = parse_with_heuristics("Send 5k to Tobi GTB")
        action = result.actions[0]

        self.assertEqual(action.type, ActionType.transfer)
        self.assertEqual(action.amount, 5000.0)
        self.assertEqual(action.currency, "NGN")
        self.assertEqual(action.beneficiary.name, "Tobi")
        self.assertEqual(action.beneficiary.bank, "GTBank")
        self.assertIn("account_number", action.missing_fields)

    def test_transfer_with_full_bank_name(self) -> None:
        result = parse_with_heuristics("Transfer 10,000 to Uche at FirstBank")
        action = result.actions[0]

        self.assertEqual(action.type, ActionType.transfer)
        self.assertEqual(action.amount, 10000.0)
        self.assertEqual(action.beneficiary.name, "Uche")
        self.assertEqual(action.beneficiary.bank, "First Bank")
        self.assertIn("account_number", action.missing_fields)

    def test_airtime_purchase_keywords(self) -> None:
        result = parse_with_heuristics("Buy 2k airtime for MTN")
        action = result.actions[0]

        self.assertEqual(action.type, ActionType.airtime)
        self.assertEqual(action.amount, 2000.0)
        self.assertEqual(action.beneficiary.name, "MTN")
        self.assertIn("contact_id", action.missing_fields)

    def test_bill_payment_service_detection(self) -> None:
        result = parse_with_heuristics("Pay NEPA bill ₦7,500")
        action = result.actions[0]

        self.assertEqual(action.type, ActionType.bill)
        self.assertEqual(action.amount, 7500.0)
        self.assertEqual(action.beneficiary.name, "NEPA")
        self.assertIn("account_number", action.missing_fields)

    def test_account_number_and_wire_keyword(self) -> None:
        result = parse_with_heuristics("Wire 12,500 to Bisi 0123456789 at Wema bank")
        action = result.actions[0]

        self.assertEqual(action.type, ActionType.transfer)
        self.assertEqual(action.amount, 12500.0)
        self.assertEqual(action.beneficiary.name, "Bisi")
        self.assertEqual(action.beneficiary.bank, "Wema Bank")
        self.assertEqual(action.beneficiary.account_number, "0123456789")
        self.assertNotIn("account_number", action.missing_fields)


if __name__ == "__main__":
    unittest.main()
