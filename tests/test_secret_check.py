"""Offline tests with generated strings and simulated Git output."""

import contextlib
import io
from pathlib import Path
import sys
import unittest
from unittest.mock import call, patch

from tools import check_secrets as check


class SecretCheckTest(unittest.TestCase):
    value = "a8Kq" * 7

    def test_named_literals(self):
        for field in ("DASHSCOPE_API_KEY", "BAIDU_MAP_AK", "BAIDU_BROWSER_AK",
                      "TONGUE_SECRET_KEY", "TENCENT_SECRET_ID", "DOUBAO_ACCESS_TOKEN",
                      "auth.token", "apiKey", "clientSecret", "JWT_SECRET_KEY", "password"):
            with self.subTest(field=field):
                line = f'{field} = "{self.value}"'
                self.assertEqual(list(check.findings(Path("a.py"), "\n" + line)),
                                 [(2, "Hardcoded credential")])
        self.assertTrue(check.classify(f'os.getenv("API_KEY", "{self.value}")', False))
        self.assertTrue(check.classify(f'{{"accessToken": "{self.value}"}}', False))
        self.assertTrue(check.classify("auth.token = " + self.value, True))

    def test_signatures(self):
        for prefix in ("sk-", "AKID", "AKLT", "AKTP"):
            self.assertEqual(check.classify(prefix + self.value, False), "Provider key")
        jwt = "eyJ" + ".".join([self.value] * 3)
        self.assertEqual(check.classify(jwt, False), "JWT")
        self.assertEqual(check.classify("Bearer " + self.value, False), "Bearer token")
        self.assertEqual(check.classify("maps?ak=" + self.value, False), "URL credential")
        header = "-----BEGIN " + "OPENSSH PRIVATE KEY-----"
        self.assertEqual(check.classify(header, False), "Private key")

    def test_empty_values_templates_and_references(self):
        for line in ('api_key = os.getenv("DASHSCOPE_API_KEY")', 'token = settings.ACCESS_TOKEN',
                     'const apiKey = process.env.API_KEY', 'auth.token = "${FRP_TOKEN}"',
                     'const token = "YOUR_ACCESS_TOKEN"', 'secret_key = ""',
                     'api_key = "sk-' + "x" * 28 + '"', 'maps?ak=BAIDU_BROWSER_AK'):
            self.assertIsNone(check.classify(line, False))
        for value in ("", '""', "${TOKEN}", "YOUR_API_KEY", "replace_me", "<insert-key>"):
            self.assertFalse(list(check.findings(Path(".env.example"), "API_KEY=" + value)))

    def test_scanner_and_tests_do_not_trigger(self):
        for filename in (__file__, check.__file__):
            path = Path(filename)
            self.assertFalse(list(check.findings(path, path.read_text(encoding="utf-8"))))

    def test_worktree_and_exclusions(self):
        root = Path(__file__).resolve().parent
        names = b".env\0.env.local\0vendor/a.js\0data/key.py\0clip.mp4\0main.py\0file.txt\0"
        with patch.object(check, "git", return_value=names) as git, \
                patch.object(Path, "is_file", return_value=True), \
                patch.object(Path, "stat") as stat, patch.object(Path, "read_bytes") as read:
            stat.return_value.st_size = 10
            payload = f'api_key = "{self.value}"'.encode()
            read.side_effect = [payload, b"\0" + payload]
            result = list(check.scan(root, False))
        git.assert_called_once_with("ls-files", "-co", "--exclude-standard", "-z", cwd=root)
        self.assertEqual(result, [("main.py", 1, "Hardcoded credential")])

    def test_index_only_and_redacted_output(self):
        root = Path(__file__).resolve().parent
        diff = (b":100644 100644 aaaa bbbb M\0a b.js\0"
                b":000000 120000 0000 cccc A\0symlink.py\0")
        payload = f'\nconst apiKey = "{self.value}"'.encode()
        output = io.StringIO()
        with patch.object(check, "git", side_effect=[str(root).encode(), diff, b"45", payload]) as git, \
                patch.object(sys, "argv", ["check_secrets.py", "--staged"]), \
                patch.object(Path, "read_bytes", side_effect=AssertionError), \
                contextlib.redirect_stdout(output):
            self.assertEqual(check.main(), 1)
        self.assertIn("--cached", git.call_args_list[1].args)
        self.assertEqual(git.call_args, call("cat-file", "blob", "bbbb", cwd=root))
        self.assertEqual(output.getvalue().strip(), "'a b.js':2: Hardcoded credential")


if __name__ == "__main__":
    unittest.main()
