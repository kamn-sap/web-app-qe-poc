export const taskPriorities = ["high", "medium", "low"] as const;
export type TaskPriority = (typeof taskPriorities)[number];

export const isTaskPriority = (value: unknown): value is TaskPriority =>
  taskPriorities.some((priority) => priority === value);

export interface TaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
}

export interface TaskPatch {
  title?: string;
  description?: string;
  priority?: TaskPriority;
}

export interface ValidationResult<T> {
  value?: T;
  errors: Array<{ field: string; message: string }>;
}

const codePointLength = (value: string): number => Array.from(value).length;

export const validateTaskInput = (
  input: unknown,
  partial = false,
): ValidationResult<TaskInput | TaskPatch> => {
  const errors: Array<{ field: string; message: string }> = [];
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { errors: [{ field: "body", message: "Must be a JSON object" }] };
  }

  const record = input as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key !== "title" && key !== "description" && key !== "priority") {
      errors.push({ field: key, message: "Unknown field" });
    }
  }

  if (Object.hasOwn(record, "priority") && !isTaskPriority(record.priority)) {
    errors.push({
      field: "priority",
      message: "Must be high, medium, or low",
    });
  }

  if (!partial || Object.hasOwn(record, "title")) {
    if (typeof record.title !== "string") {
      errors.push({ field: "title", message: "Must be a string" });
    } else {
      const title = record.title.trim();
      const length = codePointLength(title);
      if (length < 1 || length > 120) {
        errors.push({ field: "title", message: "Must contain 1 to 120 characters" });
      }
    }
  }

  if (Object.hasOwn(record, "description")) {
    if (typeof record.description !== "string") {
      errors.push({ field: "description", message: "Must be a string" });
    } else if (codePointLength(record.description) > 2000) {
      errors.push({ field: "description", message: "Must not exceed 2000 characters" });
    }
  }

  if (partial && Object.keys(record).length === 0) {
    errors.push({ field: "body", message: "At least one field is required" });
  }

  if (errors.length > 0) {
    return { errors };
  }

  const value: TaskPatch = {};
  if (typeof record.title === "string") {
    value.title = record.title.trim();
  }
  if (typeof record.description === "string") {
    value.description = record.description;
  }
  if (isTaskPriority(record.priority)) {
    value.priority = record.priority;
  }
  return { value, errors: [] };
};
