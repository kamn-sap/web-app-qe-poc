import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import { deleteTask, ensureTable } from "../src/store.js";

describe("TC-002 authentication", () => {
  it("authenticates only valid credentials and invalidates the session at logout", async () => {
    const agent = request.agent(createApp());

    const rejected = await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "wrong-password" });
    expect(rejected.status).toBe(401);

    const login = await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "demo-password" });
    expect(login.status).toBe(204);
    expect(login.headers["set-cookie"]?.[0]).toContain("HttpOnly");
    expect(login.headers["set-cookie"]?.[0]).toContain("SameSite=Strict");

    const currentUser = await agent.get("/api/auth/me");
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.userId).toBe("demo-user");

    expect((await agent.post("/api/auth/logout")).status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });
});

describe("TC-009 AWS dependency failure", () => {
  it("marks the saved task failed when the SQS queue URL is not configured", async () => {
    await ensureTable();
    const agent = request.agent(createApp());
    await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "demo-password" })
      .expect(204);

    const configuredQueueUrl = config.sqsQueueUrl;
    config.sqsQueueUrl = undefined;
    let taskId: string | undefined;
    try {
      const result = await agent
        .post("/api/tasks")
        .send({ title: "queue unavailable" })
        .expect(201);

      taskId = result.body.taskId as string;
      expect(result.body.eventStatus).toBe("failed");
      expect(taskId).toBeTruthy();
      await agent.get(`/api/tasks/${taskId}/events`).expect(200, { taskId, status: "failed" });
    } finally {
      config.sqsQueueUrl = configuredQueueUrl;
      if (taskId) {
        await deleteTask("demo-user", taskId);
      }
    }
  });
});
