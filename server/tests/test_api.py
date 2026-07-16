import unittest

from fastapi.testclient import TestClient

from app.main import app, get_settings


class ApiTests(unittest.TestCase):
    def setUp(self) -> None:
        get_settings.cache_clear()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()

    def test_health_reports_missing_configuration(self) -> None:
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "needs_configuration", "model": None})

    def test_chat_explains_when_model_is_not_configured(self) -> None:
        response = self.client.post(
            "/api/chat",
            json={"messages": [{"role": "user", "content": "Hello"}]},
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('"type": "error"', response.text)
        self.assertIn("Mithra is not configured yet", response.text)

    def test_chat_requires_a_user_message_last(self) -> None:
        response = self.client.post(
            "/api/chat",
            json={"messages": [{"role": "assistant", "content": "Hello"}]},
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
