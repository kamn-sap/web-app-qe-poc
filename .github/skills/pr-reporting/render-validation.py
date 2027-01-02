#!/usr/bin/env python3
import argparse
from pathlib import Path


def extract_table(text: str) -> list[str]:
    lines = text.splitlines()
    start = next(
        (
            i
            for i, line in enumerate(lines)
            if line.startswith("|")
            and ("テスト" in line or "Test" in line)
            and ("状態" in line or "Status" in line)
            and ("証跡" in line or "Evidence" in line)
        ),
        None,
    )
    if start is None:
        return []
    table = []
    for line in lines[start:start + 20]:
        if line.startswith("|"):
            table.append(line)
        elif table:
            break
    return table


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("tr_file")
    parser.add_argument("--output")
    args = parser.parse_args()
    source = Path(args.tr_file)
    text = source.read_text(encoding="utf-8")
    table = extract_table(text)
    if not table:
        print("検証結果表が見つかりません")
        return 1
    rendered = "\n".join(table)
    if args.output:
        Path(args.output).write_text(rendered + "\n", encoding="utf-8")
    print(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
