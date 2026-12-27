import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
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
  it("returns an explicit unavailable response when the SQS endpoint is not configured", async () => {
    await ensureTable();
    const agent = request.agent(createApp());
    await agent
      .post("/api/auth/login")
      .send({ username: "demo", password: "demo-password" })
      .expect(204);

    const result = await agent
      .post("/api/tasks")
      .send({ title: "queue unavailable" })
      .expect(201);

    expect(result.body.eventStatus).toBe("failed");
    expect(result.body.taskId).toBeTruthy();
    await deleteTask("demo-user", result.body.taskId as string);
  });
});
