import { randomUUID } from "node:crypto";
import path from "node:path";
import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler, type Request } from "express";
import multer from "multer";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { SendMessageCommand } from "@aws-sdk/client-sqs";
import { config } from "./config.js";
import { authenticate, clearSessionCookie, issueSession, setSessionCookie, verifyCredentials } from "./auth.js";
import { s3Client, sqsClient } from "./aws.js";
import { ApiError, dependencyUnavailable, notFound } from "./errors.js";
import {
  addAttachment,
  deleteTask,
  getTask,
  listTasks,
  markEventFailed,
  putTask,
  removeAttachment,
  updateTask,
  type AttachmentRecord,
  type TaskRecord,
} from "./store.js";
import {
  isTaskPriority,
  validateTaskInput,
  type TaskInput,
  type TaskPatch,
} from "./task-validation.js";

const maxAttachmentSize = 5 * 1024 * 1024;
const allowedAttachmentContentTypes = new Set([
  "image/png",
  "image/jpeg",
  "application/pdf",
  "text/plain",
]);
const epochCreatedAt = "1970-01-01T00:00:00.000Z";

const upload = multer({
  storage: multer.memoryStorage(),
  // Multer rejects at its configured count; allow one extra byte to accept the exact contract limit.
  limits: { fileSize: maxAttachmentSize + 1, files: 1 },
});

const taskResponse = (task: TaskRecord) => ({
  taskId: task.taskId,
  title: task.title,
  description: task.description,
  priority: task.priority ?? "medium",
  createdAt: task.createdAt ?? epochCreatedAt,
  updatedAt: task.updatedAt,
  eventStatus: task.eventStatus,
  attachments: task.attachments ?? [],
});

const getAuthenticatedUserId = (request: Request): string => {
  if (!request.user) {
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required");
  }
  return request.user.userId;
};

const pathParam = (request: Request, name: string): string => {
  const value = request.params[name];
  if (typeof value !== "string") {
    throw notFound();
  }
  return value;
};

const validateTaskId = (value: string): string => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw notFound();
  }
  return value;
};

const requireS3 = () => {
  if (!s3Client) {
    throw dependencyUnavailable("S3-compatible storage");
  }
  return s3Client;
};

const requireSqs = () => {
  if (!sqsClient || !config.sqsQueueUrl) {
    throw dependencyUnavailable("SQS-compatible queue");
  }
  return sqsClient;
};

const sendS3 = async <Result>(send: () => Promise<Result>): Promise<Result> => {
  try {
    return await send();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw dependencyUnavailable("S3-compatible storage", error);
  }
};

const validationError = (
  result: ReturnType<typeof validateTaskInput>,
): ApiError =>
  new ApiError(400, "VALIDATION_ERROR", "Request validation failed", result.errors);

const safeFileName = (filename: string): string =>
  path.basename(filename).replace(/[\r\n"]/g, "_").slice(0, 255) || "attachment";

const toAttachment = (attachment: AttachmentRecord) => ({
  attachmentId: attachment.attachmentId,
  fileName: attachment.fileName,
  size: attachment.size,
  contentType: attachment.contentType,
  createdAt: attachment.createdAt,
});

export const createApp = () => {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post("/api/auth/login", async (request, response) => {
    const { username, password } = request.body ?? {};
    if (typeof username !== "string" || typeof password !== "string") {
      throw new ApiError(400, "VALIDATION_ERROR", "Username and password are required");
    }
    if (!verifyCredentials(username, password)) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid username or password");
    }
    setSessionCookie(response, await issueSession());
    response.status(204).end();
  });

  app.use("/api", authenticate);

  app.get("/api/auth/me", (request, response) => {
    response.json(request.user);
  });

  app.post("/api/auth/logout", (_request, response) => {
    clearSessionCookie(response);
    response.status(204).end();
  });

  app.get("/api/tasks", async (request, response) => {
    const ownerId = getAuthenticatedUserId(request);
    const query = typeof request.query.search === "string" ? request.query.search.trim() : "";
    const priority = request.query.priority;
    const sort = request.query.sort;
    if (priority !== undefined && !isTaskPriority(priority)) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Request validation failed",
        [{ field: "priority", message: "Must be high, medium, or low" }],
      );
    }
    if (sort !== undefined && (typeof sort !== "string" || (sort !== "asc" && sort !== "desc"))) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Request validation failed",
        [{ field: "sort", message: "Must be asc or desc" }],
      );
    }
    const tasks = await listTasks(ownerId);
    const normalized = query.toLocaleLowerCase();
    const searchResults = normalized
      ? tasks.filter(
          (task) =>
            task.title.toLocaleLowerCase().includes(normalized) ||
            task.description.toLocaleLowerCase().includes(normalized),
        )
      : tasks;
    const results =
      priority === undefined
        ? searchResults
        : searchResults.filter((task) => (task.priority ?? "medium") === priority);
    const selectedSort = sort === undefined ? "desc" : sort;
    const sorted = [...results].sort((left, right) => {
      const leftTime = Date.parse(left.createdAt ?? epochCreatedAt);
      const rightTime = Date.parse(right.createdAt ?? epochCreatedAt);
      const normalizedLeftTime = Number.isNaN(leftTime) ? 0 : leftTime;
      const normalizedRightTime = Number.isNaN(rightTime) ? 0 : rightTime;
      return selectedSort === "asc"
        ? normalizedLeftTime - normalizedRightTime
        : normalizedRightTime - normalizedLeftTime;
    });
    response.json({ items: sorted.map(taskResponse) });
  });

  app.post("/api/tasks", async (request, response) => {
    const ownerId = getAuthenticatedUserId(request);
    const validation = validateTaskInput(request.body);
    if (validation.errors.length > 0) {
      throw validationError(validation);
    }
    const { title, description = "", priority = "medium" } = validation.value as TaskInput;
    const taskId = randomUUID();
    const eventId = randomUUID();
    const now = new Date().toISOString();
    const task: TaskRecord = {
      PK: `USER#${ownerId}`,
      SK: `TASK#${taskId}`,
      entityType: "TASK",
      taskId,
      ownerId,
      eventId,
      processedEventIds: [],
      title,
      description,
      priority,
      createdAt: now,
      updatedAt: now,
      eventStatus: "pending",
      attachments: [],
    };

    await putTask(task);
    try {
      await requireSqs().send(
        new SendMessageCommand({
          QueueUrl: config.sqsQueueUrl,
          MessageBody: JSON.stringify({ eventId, taskId, ownerId }),
        }),
      );
    } catch (error) {
      console.error("Task creation event enqueue failed", {
        taskId,
        message: error instanceof Error ? error.message : "Unknown queue error",
      });
      await markEventFailed(ownerId, taskId, eventId);
      task.eventStatus = "failed";
    }
    response.status(201).json(taskResponse(task));
  });

  app.get("/api/tasks/:taskId", async (request, response) => {
    const task = await getTask(getAuthenticatedUserId(request), validateTaskId(pathParam(request, "taskId")));
    response.json(taskResponse(task));
  });

  app.patch("/api/tasks/:taskId", async (request, response) => {
    const validation = validateTaskInput(request.body, true);
    if (validation.errors.length > 0) {
      throw validationError(validation);
    }
    const task = await updateTask(
      getAuthenticatedUserId(request),
      validateTaskId(pathParam(request, "taskId")),
      validation.value as TaskPatch,
    );
    response.json(taskResponse(task));
  });

  app.delete("/api/tasks/:taskId", async (request, response) => {
    const ownerId = getAuthenticatedUserId(request);
    const taskId = validateTaskId(pathParam(request, "taskId"));
    const task = await getTask(ownerId, taskId);
    const attachments = task.attachments ?? [];
    if (attachments.length > 0) {
      const client = requireS3();
      for (const attachment of attachments) {
        await sendS3(() =>
          client.send(new DeleteObjectCommand({ Bucket: config.s3Bucket, Key: attachment.key })),
        );
      }
    }
    await deleteTask(ownerId, taskId);
    response.status(204).end();
  });

  app.post("/api/tasks/:taskId/attachments", upload.single("file"), async (request, response) => {
    const ownerId = getAuthenticatedUserId(request);
    const taskId = validateTaskId(pathParam(request, "taskId"));
    const task = await getTask(ownerId, taskId);
    const file = request.file;
    if (!file) {
      throw new ApiError(400, "VALIDATION_ERROR", "A file is required");
    }
    if (!allowedAttachmentContentTypes.has(file.mimetype)) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "File Content-Type is not permitted",
        [{ field: "file", message: "Use image/png, image/jpeg, application/pdf, or text/plain" }],
      );
    }
    const client = requireS3();
    const attachmentId = randomUUID();
    const fileName = safeFileName(file.originalname);
    const key = `${ownerId}/${taskId}/${attachmentId}`;
    const attachment: AttachmentRecord = {
      attachmentId,
      key,
      fileName,
      size: file.size,
      contentType: file.mimetype || "application/octet-stream",
      createdAt: new Date().toISOString(),
    };

    await sendS3(() =>
      client.send(
        new PutObjectCommand({
          Bucket: config.s3Bucket,
          Key: key,
          Body: file.buffer,
          ContentLength: file.size,
          ContentType: attachment.contentType,
        }),
      ),
    );

    await addAttachment(ownerId, taskId, attachment);
    response.status(201).json(toAttachment(attachment));
  });

  app.get(
    "/api/tasks/:taskId/attachments/:attachmentId/content",
    async (request, response) => {
      const task = await getTask(
        getAuthenticatedUserId(request),
        validateTaskId(pathParam(request, "taskId")),
      );
      const attachment = task.attachments?.find(
        (item) => item.attachmentId === pathParam(request, "attachmentId"),
      );
      if (!attachment) {
        throw notFound();
      }
      const client = requireS3();
      const result = await sendS3(() =>
        client.send(new GetObjectCommand({ Bucket: config.s3Bucket, Key: attachment.key })),
      );
      if (!result.Body) {
        throw dependencyUnavailable("S3-compatible storage");
      }
      const body = result.Body;
      const content = await sendS3(() => body.transformToByteArray());
      response
        .status(200)
        .type(attachment.contentType)
        .setHeader(
          "Content-Disposition",
          `attachment; filename="${safeFileName(attachment.fileName)}"`,
        )
        .send(Buffer.from(content));
    },
  );

  app.delete(
    "/api/tasks/:taskId/attachments/:attachmentId/content",
    async (request, response) => {
      const ownerId = getAuthenticatedUserId(request);
      const taskId = validateTaskId(pathParam(request, "taskId"));
      const task = await getTask(ownerId, taskId);
      const attachment = task.attachments?.find(
        (item) => item.attachmentId === pathParam(request, "attachmentId"),
      );
      if (!attachment) {
        throw notFound();
      }
      const client = requireS3();
      await sendS3(() =>
        client.send(new DeleteObjectCommand({ Bucket: config.s3Bucket, Key: attachment.key })),
      );
      await removeAttachment(ownerId, task, attachment);
      response.status(204).end();
    },
  );

  app.get("/api/tasks/:taskId/events", async (request, response) => {
    const task = await getTask(
      getAuthenticatedUserId(request),
      validateTaskId(pathParam(request, "taskId")),
    );
    response.json({ taskId: task.taskId, status: task.eventStatus });
  });

  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      response.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "File must not exceed 5 MiB",
        },
      });
      return;
    }
    if (error instanceof ApiError) {
      response.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      });
      return;
    }
    if (
      error instanceof SyntaxError &&
      "status" in error &&
      error.status === 400
    ) {
      response.status(400).json({
        error: { code: "INVALID_JSON", message: "Request body must contain valid JSON" },
      });
      return;
    }
    console.error("Unhandled request error", error);
    response.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  };
  app.use(errorHandler);
  return app;
};
