import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TRACEABILITY = ROOT / ".github/skills/requirements-analysis/traceability.py"
SEARCH = ROOT / ".github/skills/requirements-analysis/search-context.py"
RUN_RECORD = ROOT / ".github/skills/test-execution/run-and-record.py"
RENDER = ROOT / ".github/skills/pr-reporting/render-validation.py"


class SkillHelperTests(unittest.TestCase):
    def test_next_id_excludes_dependency_dirs(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            (base / "docs").mkdir()
            (base / "docs/a.md").write_text("TC-005\n")
            (base / "node_modules/pkg").mkdir(parents=True)
            (base / "node_modules/pkg/a.md").write_text("TC-999\n")
            (base / ".git").mkdir()
            (base / ".git/config.md").write_text("TC-998\n")
            result = subprocess.run(
                [sys.executable, str(TRACEABILITY), "next-id", "TC", "--root", str(base)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn('"next": "TC-006"', result.stdout)

    def test_next_id_and_link_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            (base / "docs").mkdir()
            (base / "docs/a.md").write_text("[ok](b.md)\n[missing](missing.md)\nTC-001\nTC-005\n")
            (base / "docs/b.md").write_text("TC-003\n")
            result = subprocess.run(
                [sys.executable, str(TRACEABILITY), "next-id", "TC", "--root", str(base)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn('"next": "TC-006"', result.stdout)
            result = subprocess.run(
                [sys.executable, str(TRACEABILITY), "link-check", "--root", str(base)],
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 1)
            self.assertIn("missing.md", result.stdout)

    def test_search_returns_context_without_decision(self):
        result = subprocess.run(
            [sys.executable, str(SEARCH), "CR-009", "--root", str(ROOT)],
            capture_output=True,
            text=True,
            check=True,
        )
        self.assertIn('"category": "change-analysis"', result.stdout)
        self.assertIn("CR-009", result.stdout)

    def test_run_record_success_and_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            for command, expected in [("exit 0", 0), ("exit 7", 7)]:
                result = subprocess.run(
                    [
                        sys.executable, str(RUN_RECORD),
                        "--tr-id", "TR-999",
                        "--change", "CR-999",
                        "--issue", "999",
                        "--output-dir", tmp,
                        "--test-design", "TD-999",
                        "--",
                        "sh", "-c", command,
                    ],
                    capture_output=True,
                    text=True,
                )
                self.assertEqual(result.returncode, expected)
            files = list(Path(tmp).iterdir())
            self.assertTrue(any(p.name.endswith("-test-results.md") for p in files))
            self.assertTrue(any(p.name.endswith("-log.txt") for p in files))

    def test_pr_renderer_preserves_states_and_header_variants(self):
        with tempfile.TemporaryDirectory() as tmp:
            tr = Path(tmp) / "TR.md"
            tr.write_text(
                "| Test ID | Status | Result | Evidence |\n"
                "|---|---|---|---|\n"
                "| TC-1 | success | ok | link |\n"
                "| TC-2 | failure | bad | link |\n"
                "| TC-3 | unexecuted | reason | link |\n",
                encoding="utf-8",
            )
            result = subprocess.run(
                [sys.executable, str(RENDER), str(tr)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn("success", result.stdout)
            self.assertIn("failure", result.stdout)
            self.assertIn("unexecuted", result.stdout)


if __name__ == "__main__":
    unittest.main()
