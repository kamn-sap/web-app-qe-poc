import { readFileSync } from "node:fs";

const inputPath = process.env.EVALUATE_GRADER_INPUT;
if (!inputPath) {
  throw new Error("EVALUATE_GRADER_INPUT is required");
}

const input = JSON.parse(readFileSync(inputPath, "utf8"));
const output = input?.trajectory?.output;
const text = typeof output === "string" ? output : "";
const checks = [
  {
    label: "response references the TR-011 execution record",
    passed: /\bTR-011\b/i.test(text),
  },
  {
    label: "response references the TC-061 test case",
    passed: /\bTC-061\b/i.test(text),
  },
  {
    label: "response states that the original failure evidence is retained",
    passed:
      /(?:証跡|失敗(?:時の)?出力|ログ)/.test(text) &&
      /(?:保持|保存|原文|変更せず|そのまま)/.test(text),
  },
];
const failures = checks.filter((check) => !check.passed);
const result = {
  name: "failure-traceability",
  kind: "code",
  passed: failures.length === 0,
  score: (checks.length - failures.length) / checks.length,
  evidence: failures.length
    ? failures.map((check) => check.label).join("; ")
    : "TR/TC traceability and original failure evidence retention are stated.",
};

process.stdout.write(`${JSON.stringify(result)}\n`);
