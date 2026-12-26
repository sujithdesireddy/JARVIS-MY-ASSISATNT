"""Small regression tests for the local JARVIS HTTP backend."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import server

class DotEnvTests(unittest.TestCase):
    def test_existing_environment_value_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as directory:
            env_file = Path(directory) / ".env"
            env_file.write_text("JARVIS_TEST_EXISTING=file-value\nJARVIS_TEST_NEW=loaded-value\n", encoding="utf-8")
            with patch.dict(os.environ, {"JARVIS_TEST_EXISTING": "process-value"}, clear=False):
                os.environ.pop("JARVIS_TEST_NEW", None)
                server.load_dotenv(env_file)
                self.assertEqual(os.environ["JARVIS_TEST_EXISTING"], "process-value")
                self.assertEqual(os.environ["JARVIS_TEST_NEW"], "loaded-value")
                os.environ.pop("JARVIS_TEST_NEW", None)

class RateLimitTests(unittest.TestCase):
    def setUp(self):
        with server._RATE_LOCK:
            server._RATE_BUCKETS.clear()

    def tearDown(self):
        with server._RATE_LOCK:
            server._RATE_BUCKETS.clear()

    def test_limit_is_applied_after_configured_request_count(self):
        with patch.object(server.time, "monotonic", return_value=1000.0):
            for _ in range(server.RATE_LIMIT_MAX_REQUESTS):
                limited, _ = server.is_rate_limited("127.0.0.1")
                self.assertFalse(limited)
            limited, retry_after = server.is_rate_limited("127.0.0.1")
            self.assertTrue(limited)
            self.assertGreaterEqual(retry_after, 1)
            self.assertLessEqual(retry_after, server.RATE_LIMIT_WINDOW_SEC)

class GeminiFileAnalysisTests(unittest.TestCase):
    def test_file_analysis_requires_server_side_api_key(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            with self.assertRaisesRegex(RuntimeError, "not configured"):
                server.call_gemini_file("Summarize", "sample.pdf", "application/pdf", "JVBERi0=", "en-IN")


class ConfigurationTests(unittest.TestCase):
    def test_server_defaults_to_loopback_only(self):
        self.assertIn(server.HOST, {"127.0.0.1", "localhost"})
        self.assertGreaterEqual(server.PORT, 1)
        self.assertLessEqual(server.PORT, 65535)

if __name__ == "__main__":
    unittest.main()