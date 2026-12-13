"""Exercise both service configurations without loading models or calling providers."""
import os
from pathlib import Path
import runpy
import sys
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
RAG = ROOT / "Psychology_Rag" / "config" / "settings.py"
TONGUE = ROOT / "tongue_diagnosis" / "application" / "config" / "config.py"


class ServiceSettingsTests(unittest.TestCase):
    def test_standalone_configuration(self):
        # Simulate the import path of scripts started from each service directory.
        for path in (RAG, TONGUE):
            with self.subTest(path=path), patch.object(sys, "path", [
                entry for entry in sys.path if Path(entry).resolve() != ROOT
            ]), patch.dict(os.environ, DASHSCOPE_API_KEY="sample-rag", TONGUE_SECRET_KEY="sample-jwt"):
                namespace = runpy.run_path(str(path))
                self.assertIn(str(ROOT), sys.path)
                if path == RAG:
                    self.assertEqual(namespace["DASHSCOPE_API_KEY"], "sample-rag")
                    self.assertEqual(namespace["require_dashscope_key"](), "sample-rag")
                else:
                    self.assertEqual(namespace["Settings"]().SECRET_KEY, "sample-jwt")

    @patch.dict(os.environ, DASHSCOPE_API_KEY="", TONGUE_SECRET_KEY=" ")
    def test_missing_secrets_only_block_features_using_them(self):
        rag = runpy.run_path(str(RAG))
        tongue = runpy.run_path(str(TONGUE))["Settings"]()
        self.assertTrue(rag["LLM_MODEL_NAME"])
        self.assertTrue(tongue.ALGORITHMS)
        with self.assertRaisesRegex(RuntimeError, "DASHSCOPE_API_KEY"):
            rag["require_dashscope_key"]()
        with self.assertRaisesRegex(RuntimeError, "TONGUE_SECRET_KEY"):
            _ = tongue.SECRET_KEY


if __name__ == "__main__":
    unittest.main()
