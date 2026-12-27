export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Array<{ field: string; message: string }>,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ApiError";
  }
}

export const notFound = (): ApiError =>
  new ApiError(404, "NOT_FOUND", "Resource not found");

export const dependencyUnavailable = (service: string, cause?: unknown): ApiError =>
  new ApiError(
    503,
    "DEPENDENCY_UNAVAILABLE",
    `${service} is unavailable`,
    undefined,
    cause === undefined ? undefined : { cause },
  );
