#!/usr/bin/env python3
import argparse
import shlex
import subprocess
from datetime import date
from pathlib import Path


def main() -> int:
    """Run a command after options.

    Use ``--`` before commands containing option-like arguments such as ``-c``:
    run-and-record.py --tr-id TR-999 ... -- python3 -c 'print("ok")'
    """
    parser = argparse.ArgumentParser()
    parser.add_argument("--tr-id", required=True)
    parser.add_argument("--change", required=True)
    parser.add_argument("--issue", required=True)
    parser.add_argument("--output-dir", default="docs/operations")
    parser.add_argument("--test-design", required=True)
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()

    command = args.command
    if command and command[0] == "--":
        command = command[1:]
    if not command:
        parser.error("command is required after --")
    if len(command) == 1:
        command = shlex.split(command[0])
    result = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    log_path = output_dir / f"{args.tr_id.lower()}-log.txt"
    log_path.write_text(result.stdout, encoding="utf-8")
    template_path = output_dir / f"{args.change.lower()}-test-results.md"
    template = f"""# {args.change} テスト実行結果

- 実行結果 ID: `{args.tr_id}`
- 実行日: {date.today().isoformat()}
- 変更要求 / Issue: `{args.change}` / [#{args.issue}](https://github.com/kamn-sap/web-app-qe-poc/issues/{args.issue})
- 環境・バージョン:
- テスト設計: [{args.test_design}]({args.test_design})

| テスト ID (`TC-*`) | 状態（成功 / 失敗 / 未実行） | 実際の結果 | 証跡へのリンク |
| --- | --- | --- | --- |
|  |  | 終了コード: {result.returncode} | [{log_path.name}]({log_path.as_posix()}) |

## 検査

| 正確なコマンド / 確認内容 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `{shlex.join(command)}` | {result.returncode} | {'成功' if result.returncode == 0 else '失敗'} | [{log_path.name}]({log_path.as_posix()}) |

## 失敗・差異・未検証の範囲

<!-- 失敗の証跡と未実行の理由を記載します。 -->
"""
    template_path.write_text(template, encoding="utf-8")
    print(f'{{"tr_id":"{args.tr_id}","exit_code":{result.returncode},"log":"{log_path.as_posix()}","template":"{template_path.as_posix()}"}}')
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())
