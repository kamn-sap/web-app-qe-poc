import { randomUUID } from "node:crypto";
import { DeleteCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { documentClient } from "../src/aws.js";
import { config } from "../src/config.js";
import { ensureTable } from "../src/store.js";

const app = createApp();

describe("TC-003 task CRUD and TC-005 search", () => {
  it("creates, searches, reads, edits, and deletes the authenticated user's task", async () => {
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
    expect(created.body.eventStatus).toBe("failed");

    try {
      const attachmentFailure = await agent
        .post(`/api/tasks/${taskId}/attachments`)
        .attach("file", Buffer.from("fixture"), {
          filename: "fixture.txt",
          contentType: "text/plain",
        })
        .expect(503);
      expect(attachmentFailure.body.error.code).toBe("DEPENDENCY_UNAVAILABLE");

      const fetched = await agent.get(`/api/tasks/${taskId}`).expect(200);
      expect(fetched.body.title).toBe("Phase One task");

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
