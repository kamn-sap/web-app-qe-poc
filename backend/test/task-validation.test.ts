import { describe, expect, it } from "vitest";
import { validateTaskInput } from "../src/task-validation.js";

describe("validateTaskInput", () => {
  it("accepts title and description at their documented Unicode boundaries", () => {
    expect(validateTaskInput({ title: "😀".repeat(120), description: "あ".repeat(2000) }).errors)
      .toEqual([]);
    expect(validateTaskInput({ title: "  todo  ", description: "" }).value).toEqual({
      title: "todo",
      description: "",
    });
  });

  it("rejects empty/oversized fields and an empty patch", () => {
    expect(validateTaskInput({ title: "   " }).errors).toContainEqual({
      field: "title",
      message: "Must contain 1 to 120 characters",
    });
    expect(validateTaskInput({ title: "x".repeat(121) }).errors).not.toHaveLength(0);
    expect(validateTaskInput({ title: "valid", description: "あ".repeat(2001) }).errors)
      .not.toHaveLength(0);
    expect(validateTaskInput({}, true).errors).not.toHaveLength(0);
  });

  it("rejects unknown keys and non-string values", () => {
    expect(validateTaskInput({ title: "valid", ownerId: "other" }).errors).toContainEqual({
      field: "ownerId",
      message: "Unknown field",
    });
    expect(validateTaskInput({ title: 42 }).errors).toContainEqual({
      field: "title",
      message: "Must be a string",
    });
  });
});
