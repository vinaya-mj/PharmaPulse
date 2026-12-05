import unittest
import sys
import os

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from sqlalchemy import select
from app.db.session import SessionLocal
from app.models.models import SupportTicket
from app.routers.support import submit_ticket, list_tickets, SupportTicketCreate, get_categories


class TestSupportTickets(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()

    def tearDown(self):
        self.db.close()

    def test_01_get_categories(self):
        cats = get_categories()
        self.assertIn("categories", cats)
        self.assertTrue(len(cats["categories"]) >= 5)
        self.assertIn("Pharmacy Verification & License", cats["categories"])

    def test_02_submit_support_ticket(self):
        payload = SupportTicketCreate(
            name="Rajesh Kumar",
            email="rajesh.kumar@example.com",
            category="Pharmacy Verification & License",
            subject="Question regarding Form 20B license upload",
            message="We recently uploaded our updated Form 20B PDF license and would like to confirm if our registration status is being processed by the state admin."
        )
        res = submit_ticket(payload=payload, db=self.db)
        self.assertEqual(res["status"], "success")
        self.assertIn("ticket_id", res)
        self.assertTrue(res["ticket_id"].startswith("PP-SUP-"))

        # Verify database record
        ticket = self.db.scalar(select(SupportTicket).where(SupportTicket.ticket_id == res["ticket_id"]))
        self.assertIsNotNone(ticket)
        self.assertEqual(ticket.name, "Rajesh Kumar")
        self.assertEqual(ticket.email, "rajesh.kumar@example.com")
        self.assertEqual(ticket.category, "Pharmacy Verification & License")
        self.assertEqual(ticket.status, "open")

    def test_03_list_tickets_by_email(self):
        res = list_tickets(email="rajesh.kumar@example.com", user=None, db=self.db)
        self.assertIn("tickets", res)
        self.assertTrue(len(res["tickets"]) >= 1)
        self.assertEqual(res["tickets"][0]["email"], "rajesh.kumar@example.com")


if __name__ == "__main__":
    unittest.main()
