#!/usr/bin/env python3
import argparse
import json
from pathlib import Path


def search(root: Path, keyword: str) -> list[dict]:
    groups = {
        "change-analysis": root / "docs" / "requirements",
        "specification": root / "docs" / "specifications",
        "quality-viewpoint": root / "docs" / "quality-model",
        "past-tr": root / "docs" / "operations",
    }
    matches = []
    needle = keyword.casefold()
    for category, directory in groups.items():
        if not directory.exists():
            continue
        for path in sorted(directory.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in {".md", ".yaml", ".yml"}:
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue
            if needle not in text.casefold():
                continue
            lines = [
                {"line": index, "text": line.strip()}
                for index, line in enumerate(text.splitlines(), 1)
                if needle in line.casefold()
            ]
            matches.append({
                "category": category,
                "path": str(path.relative_to(root)),
                "matches": lines[:20],
            })
    return matches


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("keyword")
    parser.add_argument("--root", default=".")
    args = parser.parse_args()
    root = Path(args.root).resolve()
    print(json.dumps({"keyword": args.keyword, "matches": search(root, args.keyword)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
