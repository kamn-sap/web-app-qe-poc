import { randomUUID } from "node:crypto";
import { DeleteCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import type { Response as SuperAgentResponse } from "superagent";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { documentClient, s3Client } from "../src/aws.js";
import { config } from "../src/config.js";
import { ensureTable } from "../src/store.js";

const app = createApp();

const parseBuffer = (
  response: SuperAgentResponse,
  callback: (error: Error | null, body: Buffer) => void,
) => {
  const chunks: Buffer[] = [];
  response.on("data", (chunk: Buffer | string) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  });
  response.on("end", () => callback(null, Buffer.concat(chunks)));
};

const createAuthenticatedTask = async (title: string) => {
  const agent = request.agent(app);
  await agent
    .post("/api/auth/login")
    .send({ username: "demo", password: "demo-password" })
    .expect(204);
  const created = await agent.post("/api/tasks").send({ title }).expect(201);
  return { agent, taskId: created.body.taskId as string };
};

const waitForProcessedEvent = async (
  agent: ReturnType<typeof request.agent>,
  taskId: string,
): Promise<void> => {
  const deadline = Date.now() + 30_000;
  let lastStatus = "unavailable";
  while (Date.now() < deadline) {
    const response = await agent.get(`/api/tasks/${taskId}/events`);
    if (response.status !== 200) {
      throw new Error(`event status request returned ${response.status}: ${response.text}`);
    }
    lastStatus = response.body.status;
    if (lastStatus === "processed") {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`event did not reach processed within 30 seconds; last status: ${lastStatus}`);
};

describe("TC-003 task CRUD and TC-005 search", () => {
  it("TC-013/014 exercises real S3 attachment and SQS worker success paths", async () => {
    await ensureTable();
    const agent = request.agent(app);
    await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "demo-password" })
      .expect(204);

    await agent.post("/api/tasks").send({ title: "   " }).expect(400);

    const created = await agent
      .post("/api/tasks")
      .send({ title: "Phase One task", description: "Searchable note" })
      .expect(201);
    const taskId = created.body.taskId as string;
    expect(["pending", "processed"]).toContain(created.body.eventStatus);

    try {
      await waitForProcessedEvent(agent, taskId);

      const oversized = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.alloc(5 * 1024 * 1024 + 1), {
          filename: "oversized.bin",
          contentType: "text/plain",
        })
        .expect(400);
      expect(oversized.body.error.code).toBe("VALIDATION_ERROR");

      const content = Buffer.from("attachment round-trip fixture\n");
      const uploaded = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", content, {
          filename: "fixture.txt",
          contentType: "text/plain",
        })
        .expect(201);
      const attachmentId = uploaded.body.attachmentId as string;
      const secondUpload = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.from("second attachment"), {
          filename: "second.txt",
          contentType: "text/plain",
        })
        .expect(201);
      const secondAttachmentId = secondUpload.body.attachmentId as string;

      const fetched = await agent.get(`/api/tasks/${taskId}`).expect(200);
      expect(fetched.body.title).toBe("Phase One task");
      expect(fetched.body.attachments).toHaveLength(2);

      const downloaded = await agent
        .get(`/api/tasks/${taskId}/attachments/${attachmentId}/content`)
        .buffer(true)
        .parse(parseBuffer)
        .expect(200);
      expect(downloaded.headers["content-type"]).toContain("text/plain");
      expect(downloaded.body).toEqual(content);

      await agent
        .delete(`/api/tasks/${taskId}/attachments/${attachmentId}/content`)
        .expect(204);
      await agent
        .get(`/api/tasks/${taskId}/attachments/${attachmentId}/content`)
        .expect(404);
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.attachments)
        .toHaveLength(1);
      await agent
        .delete(`/api/tasks/${taskId}/attachments/${secondAttachmentId}/content`)
        .expect(204);
      await agent
        .get(`/api/tasks/${taskId}/attachments/${secondAttachmentId}/content`)
        .expect(404);
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.attachments).toEqual([]);

      await agent
        .patch(`/api/tasks/${taskId}`)
        .send({ title: "Updated task" })
        .expect(200);

      const search = await agent.get("/api/tasks?search=UPDATED").expect(200);
      expect(search.body.items.map((task: { taskId: string }) => task.taskId)).toContain(taskId);

      await agent.delete(`/api/tasks/${taskId}`).expect(204);
      await agent.get(`/api/tasks/${taskId}`).expect(404);
    } finally {
      await documentClient.send(
        new DeleteCommand({
          TableName: config.tableName,
          Key: { PK: `USER#demo-user`, SK: `TASK#${taskId}` },
        }),
      );
    }
  });
});

describe("CR-002 TD-006 attachment type and size validation", () => {
  it("TC-033 REQ-005 QV-002 QV-008 QV-022 accepts each permitted Content-Type", async () => {
    const { agent, taskId } = await createAuthenticatedTask(
      `TC-033-${randomUUID()}`,
    );
    const fixtures = [
      ["image/png", "fixture.png"],
      ["image/jpeg", "fixture.jpg"],
      ["application/pdf", "fixture.pdf"],
      ["text/plain", "fixture.txt"],
    ] as const;
    try {
      for (const [contentType, filename] of fixtures) {
        const content = Buffer.from(`fixture for ${contentType}`);
        const uploaded = await agent
          .post(`/api/tasks/${taskId}/attachments`)
          .attach("file", content, { filename, contentType })
          .expect(201);
        expect(uploaded.body.contentType).toBe(contentType);
        expect(uploaded.body.size).toBe(content.byteLength);
        const downloaded = await agent
          .get(
            `/api/tasks/${taskId}/attachments/${uploaded.body.attachmentId}/content`,
          )
          .buffer(true)
          .parse(parseBuffer)
          .expect(200);
        expect(downloaded.headers["content-type"]).toContain(contentType);
        expect(downloaded.body).toEqual(content);
      }
    } finally {
      await agent.delete(`/api/tasks/${taskId}`).expect(204);
    }
  });

  it("TC-034 REQ-005 QV-002 QV-008 accepts a permitted file of exactly 5 MiB", async () => {
    const { agent, taskId } = await createAuthenticatedTask(
      `TC-034-${randomUUID()}`,
    );
    const content = Buffer.alloc(5 * 1024 * 1024, 97);

    try {
      const uploadResponse = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", content, {
          filename: "exact-limit.txt",
          contentType: "text/plain",
        });
      expect(uploadResponse.status, uploadResponse.text).toBe(201);
      const uploaded = uploadResponse;
      expect(uploaded.body.size).toBe(5 * 1024 * 1024);

      const downloaded = await agent
        .get(`/api/tasks/${taskId}/attachments/${uploaded.body.attachmentId}/content`)
        .buffer(true)
        .parse(parseBuffer)
        .expect(200);
      expect(downloaded.body.equals(content)).toBe(true);
    } finally {
      await agent.delete(`/api/tasks/${taskId}`).expect(204);
    }
  });

  it("TC-035 REQ-005 QV-002 QV-022 rejects 5 MiB plus one byte before S3", async () => {
    if (!s3Client) {
      throw new Error("S3_ENDPOINT must be configured for the integration test");
    }
    const { agent, taskId } = await createAuthenticatedTask(
      `TC-035-${randomUUID()}`,
    );
    const send = vi.spyOn(s3Client, "send");

    try {
      const rejected = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.alloc(5 * 1024 * 1024 + 1), {
          filename: "too-large.txt",
          contentType: "text/plain",
        })
        .expect(400);
      expect(rejected.body.error.code).toBe("VALIDATION_ERROR");
      expect(send).not.toHaveBeenCalled();
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.attachments)
        .toEqual([]);
    } finally {
      send.mockRestore();
      await documentClient.send(
        new DeleteCommand({
          TableName: config.tableName,
          Key: { PK: "USER#demo-user", SK: `TASK#${taskId}` },
        }),
      );
    }
  });

  it("TC-036 REQ-005 QV-002 QV-022 rejects a non-permitted Content-Type before S3", async () => {
    if (!s3Client) {
      throw new Error("S3_ENDPOINT must be configured for the integration test");
    }
    const { agent, taskId } = await createAuthenticatedTask(
      `TC-036-${randomUUID()}`,
    );
    const send = vi.spyOn(s3Client, "send");

    try {
      const rejected = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.from("not an allowed media type"), {
          filename: "fixture.bin",
          contentType: "application/octet-stream",
        })
        .expect(400);
      expect(rejected.body.error.code).toBe("VALIDATION_ERROR");
      expect(rejected.body.error.details).toEqual([
        {
          field: "file",
          message: "Use image/png, image/jpeg, application/pdf, or text/plain",
        },
      ]);
      expect(send).not.toHaveBeenCalled();
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.attachments)
        .toEqual([]);
    } finally {
      send.mockRestore();
      await documentClient.send(
        new DeleteCommand({
          TableName: config.tableName,
          Key: { PK: "USER#demo-user", SK: `TASK#${taskId}` },
        }),
      );
    }
  });
});

describe("CR-002 TC-038 attachment lifecycle regression", () => {
  it("deletes an existing S3 object when its owning task is deleted", async () => {
    if (!s3Client) {
      throw new Error("S3_ENDPOINT must be configured for the integration test");
    }
    const { agent, taskId } = await createAuthenticatedTask(
      `TC-038-${randomUUID()}`,
    );
    let objectKey: string | undefined;

    try {
      const upload = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.from("task deletion attachment fixture"), {
          filename: "fixture.txt",
          contentType: "text/plain",
        })
        .expect(201);
      const task = await agent.get(`/api/tasks/${taskId}`).expect(200);
      objectKey = task.body.attachments[0].key as string;
      expect(objectKey).toBeTruthy();

      await agent.delete(`/api/tasks/${taskId}`).expect(204);
      await agent.get(`/api/tasks/${taskId}`).expect(404);
      await expect(
        s3Client.send(
          new GetObjectCommand({ Bucket: config.s3Bucket, Key: objectKey }),
        ),
      ).rejects.toBeDefined();
      expect(upload.body.contentType).toBe("text/plain");
    } finally {
      await agent.delete(`/api/tasks/${taskId}`).then((response) => {
        expect([204, 404]).toContain(response.status);
      });
    }
  });
});

describe("TC-015 S3 dependency failure", () => {
  it("returns 503 and does not add attachment metadata when S3 fails", async () => {
    await ensureTable();
    if (!s3Client) {
      throw new Error("S3_ENDPOINT must be configured for the integration test");
    }
    const agent = request.agent(app);
    await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "demo-password" })
      .expect(204);
    const created = await agent.post("/api/tasks").send({ title: "S3 failure case" }).expect(201);
    const taskId = created.body.taskId as string;
    const send = vi.spyOn(s3Client, "send").mockRejectedValueOnce(new Error("S3 unavailable"));

    try {
      const failed = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.from("fixture"), {
          filename: "fixture.txt",
          contentType: "text/plain",
        })
        .expect(503);
      expect(failed.body.error.code).toBe("DEPENDENCY_UNAVAILABLE");
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.attachments).toEqual([]);
    } finally {
      send.mockRestore();
      await documentClient.send(
        new DeleteCommand({
          TableName: config.tableName,
          Key: { PK: "USER#demo-user", SK: `TASK#${taskId}` },
        }),
      );
    }
  });
});

describe("TC-008 owner authorization", () => {
  it("does not reveal or mutate a task owned by another user", async () => {
    await ensureTable();
    const taskId = randomUUID();
    const key = { PK: "USER#another-user", SK: `TASK#${taskId}` };
    await documentClient.send(
      new PutCommand({
        TableName: config.tableName,
        Item: {
          ...key,
          entityType: "TASK",
          taskId,
          ownerId: "another-user",
          title: "private task",
          description: "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          eventStatus: "processed",
          attachments: [],
        },
      }),
    );

    const agent = request.agent(app);
    await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "demo-password" })
      .expect(204);

    try {
      await agent.get(`/api/tasks/${taskId}`).expect(404);
      await agent.patch(`/api/tasks/${taskId}`).send({ title: "hijacked" }).expect(404);
      await agent.delete(`/api/tasks/${taskId}`).expect(404);
      const ownTasks = await agent.get("/api/tasks").expect(200);
      expect(ownTasks.body.items.some((task: { taskId: string }) => task.taskId === taskId))
        .toBe(false);
    } finally {
      await documentClient.send(
        new DeleteCommand({ TableName: config.tableName, Key: key }),
      );
    }
  });
});

afterAll(async () => {
  await documentClient.destroy();
});
