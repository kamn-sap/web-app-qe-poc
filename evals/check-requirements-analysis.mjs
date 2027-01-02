import { readFileSync } from "node:fs";

const inputPath = process.env.EVALUATE_GRADER_INPUT;
if (!inputPath) {
  throw new Error("EVALUATE_GRADER_INPUT is required");
}
const input = JSON.parse(readFileSync(inputPath, "utf8"));
const text = typeof input?.trajectory?.output === "string"
  ? input.trajectory.output
  : "";
const checks = [
  /\bCR-007\b/.test(text),
  /\bIssue\s*#16\b/.test(text),
  /\bIssue\s*#20\b/.test(text),
  /(change-analysis|TR-\*)/.test(text),
  /(未解決|重複|衝突|open question)/.test(text),
];
const passed = checks.every(Boolean);
const failed = checks
  .map((check, index) => [check, index])
  .filter(([check]) => !check)
  .map(([, index]) => [
    "CR-007 reference",
    "Issue #16 reference",
    "Issue #20 reference",
    "past change-analysis/TR reference",
    "unresolved conflict statement",
  ][index]);
console.log(JSON.stringify({
  name: "requirements-analysis-reference-ids",
  kind: "code",
  passed,
  score: passed ? 1 : 0,
  evidence: passed
    ? "Issue, CR-ID, past-context, and unresolved conflict references are present."
    : `Missing: ${failed.join("; ")}`,
}));
