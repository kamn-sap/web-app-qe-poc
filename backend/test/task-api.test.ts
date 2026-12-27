import { randomUUID } from "node:crypto";
import { DeleteCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { documentClient, s3Client } from "../src/aws.js";
import { config } from "../src/config.js";
import { ensureTable } from "../src/store.js";

const app = createApp();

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
        .attach("file", Buffer.alloc(10 * 1024 * 1024 + 1), {
          filename: "oversized.bin",
          contentType: "application/octet-stream",
        })
        .expect(400);
      expect(oversized.body.error.code).toBe("VALIDATION_ERROR");

      const content = Buffer.from([0, 1, 2, 127, 128, 255]);
      const uploaded = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", content, {
          filename: "fixture.txt",
          contentType: "application/octet-stream",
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
        .expect(200);
      expect(downloaded.headers["content-type"]).toContain("application/octet-stream");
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
