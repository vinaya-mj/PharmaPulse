import unittest
import sys
import os

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.session import SessionLocal
from app.routers.chatbot import get_chat_config, send_chat_message, ChatMessagePayload
from app.routers.support import submit_ticket, list_tickets, SupportTicketCreate, get_categories


class TestMultilingualAndLanding(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()

    def tearDown(self):
        self.db.close()

    def test_01_support_categories_and_submission(self):
        cats = get_categories()
        self.assertIn("categories", cats)
        self.assertIn("Login & Registration Help", cats["categories"])

        # Submit valid ticket
        ticket_res = submit_ticket(
            payload=SupportTicketCreate(
                name="Sita Ram",
                email="sita.ram@example.com",
                category="Technical Issues & Bug Reports",
                subject="Screen scaling test on mobile",
                message="Testing ticket submission across multilingual support page."
            ),
            db=self.db
        )
        self.assertEqual(ticket_res["status"], "success")
        self.assertTrue(ticket_res["ticket_id"].startswith("PP-SUP-"))

    def test_02_all_six_languages_chatbot_configs(self):
        languages = ["en", "kn", "hi", "te", "ta", "ml"]
        panels = ["customer", "pharmacy", "prediction", "admin"]

        for lang in languages:
            for panel in panels:
                cfg = get_chat_config(panel=panel, lang=lang)
                self.assertEqual(cfg["panel"], panel)
                self.assertTrue(len(cfg["assistant_name"]) > 0)
                self.assertTrue(len(cfg["welcome_message"]) > 0)
                self.assertTrue(len(cfg["suggested_questions"]) >= 4)

                # Ensure non-English languages return authentic localized text
                if lang == "kn":
                    self.assertTrue(any(ord(c) >= 0x0C80 and ord(c) <= 0x0CFF for c in cfg["assistant_name"]))
                elif lang == "hi":
                    self.assertTrue(any(ord(c) >= 0x0900 and ord(c) <= 0x097F for c in cfg["assistant_name"]))
                elif lang == "te":
                    self.assertTrue(any(ord(c) >= 0x0C00 and ord(c) <= 0x0C7F for c in cfg["assistant_name"]))
                elif lang == "ta":
                    self.assertTrue(any(ord(c) >= 0x0B80 and ord(c) <= 0x0BFF for c in cfg["assistant_name"]))
                elif lang == "ml":
                    self.assertTrue(any(ord(c) >= 0x0D00 and ord(c) <= 0x0D7F for c in cfg["assistant_name"]))


if __name__ == "__main__":
    unittest.main()
