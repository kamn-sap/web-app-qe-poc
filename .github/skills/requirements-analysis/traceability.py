#!/usr/bin/env python3
import argparse
import json
import re
from pathlib import Path


ID_PATTERNS = {
    "REQ": r"\bREQ-\d{3}\b",
    "FUNC": r"\bFUNC-\d{3}\b",
    "TD": r"\bTD-\d{3}\b",
    "TC": r"\bTC-\d{3}\b",
    "TR": r"\bTR-\d{3}\b",
    "QV": r"\bQV-\d{3}\b",
}
EXCLUDED_DIRS = {".git", "node_modules", ".venv", "venv"}


def next_id(root: Path, prefix: str) -> dict:
    pattern = ID_PATTERNS.get(prefix)
    if not pattern:
        raise ValueError(f"unsupported prefix: {prefix}")
    highest = 0
    for path in root.rglob("*"):
        if path.is_file() and not any(part in EXCLUDED_DIRS for part in path.parts):
            try:
                text = path.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                continue
            for value in re.findall(pattern, text):
                highest = max(highest, int(value.split("-", 1)[1]))
    next_value = highest + 1
    return {"prefix": prefix, "next": f"{prefix}-{next_value:03d}", "highest": f"{prefix}-{highest:03d}"}


def markdown_links(root: Path) -> list[dict]:
    errors = []
    link_pattern = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
    excluded_dirs = {".git", "node_modules", ".venv", "venv"}
    for path in sorted(root.rglob("*.md")):
        if any(part in excluded_dirs for part in path.parts):
            continue
        text = path.read_text(encoding="utf-8")
        for index, line in enumerate(text.splitlines(), 1):
            for raw in link_pattern.findall(line):
                target = raw.strip().strip("<>")
                if target.startswith(("http://", "https://", "mailto:", "#")):
                    continue
                target = target.split("#", 1)[0].split("?", 1)[0]
                if not target:
                    continue
                resolved = (path.parent / target).resolve()
                if not resolved.exists():
                    errors.append({"path": str(path), "line": index, "target": target})
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    subcommands = parser.add_subparsers(dest="command", required=True)
    next_parser = subcommands.add_parser("next-id")
    next_parser.add_argument("prefix", choices=sorted(ID_PATTERNS))
    next_parser.add_argument("--root", default=".")
    link_parser = subcommands.add_parser("link-check")
    link_parser.add_argument("--root", default=".")
    args = parser.parse_args()
    root = Path(args.root).resolve()
    if args.command == "next-id":
        print(json.dumps(next_id(root, args.prefix), ensure_ascii=False))
        return 0
    errors = markdown_links(root)
    print(json.dumps({"valid": not errors, "errors": errors}, ensure_ascii=False))
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
