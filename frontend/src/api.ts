export const taskPriorities = ["high", "medium", "low"] as const;
export type TaskPriority = (typeof taskPriorities)[number];

export const isTaskPriority = (value: string): value is TaskPriority =>
  taskPriorities.some((priority) => priority === value);

export interface Attachment {
  attachmentId: string;
  fileName: string;
  size: number;
  contentType: string;
  createdAt: string;
}

export interface Task {
  taskId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
  eventStatus: "pending" | "retrying" | "processed" | "dlq" | "failed";
  attachments: Attachment[];
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field: string; message: string }>;
  };
}

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details: Array<{ field: string; message: string }> = [],
  ) {
    super(message);
  }
}

export const request = async <T>(
  url: string,
  options: RequestInit = {},
): Promise<T> => {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new RequestError(
      body.error?.message ?? `Request failed (${response.status})`,
      response.status,
      body.error?.details ?? [],
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
};

export const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
