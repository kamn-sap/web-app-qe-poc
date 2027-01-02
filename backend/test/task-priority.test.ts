import { randomUUID } from "node:crypto";
import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { documentClient } from "../src/aws.js";
import { config } from "../src/config.js";
import { ensureTable } from "../src/store.js";
import type { TaskPriority } from "../src/task-validation.js";

const ownerId = "demo-user";

const authenticatedAgent = async () => {
  const agent = request.agent(createApp());
  await agent
    .post("/api/auth/login")
    .send({ username: "demo", password: "demo-password" })
    .expect(204);
  return agent;
};

const taskItem = (
  itemOwnerId: string,
  taskId: string,
  title: string,
  priority?: TaskPriority,
) => ({
  PK: `USER#${itemOwnerId}`,
  SK: `TASK#${taskId}`,
  entityType: "TASK",
  taskId,
  ownerId: itemOwnerId,
  title,
  description: "",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  eventStatus: "failed",
  attachments: [],
  ...(priority === undefined ? {} : { priority }),
});

const putTaskItem = async (
  itemOwnerId: string,
  taskId: string,
  title: string,
  priority?: TaskPriority,
): Promise<void> => {
  await documentClient.send(
    new PutCommand({
      TableName: config.tableName,
      Item: taskItem(itemOwnerId, taskId, title, priority),
    }),
  );
};

const deleteTaskItems = async (items: Array<{ ownerId: string; taskId: string }>) => {
  await Promise.all(
    items.map(({ ownerId: itemOwnerId, taskId }) =>
      documentClient.send(
        new DeleteCommand({
          TableName: config.tableName,
          Key: { PK: `USER#${itemOwnerId}`, SK: `TASK#${taskId}` },
        }),
      ),
    ),
  );
};

beforeEach(async () => {
  await ensureTable();
});

describe("CR-001 task priority", () => {
  it("TC-027 REQ-010 QV-001 QV-002 QV-022 defaults and persists each supported priority", async () => {
    const agent = await authenticatedAgent();
    const created: string[] = [];
    const cases: Array<{ title: string; priority?: TaskPriority; expected: TaskPriority }> = [
      { title: "default priority", expected: "medium" },
      { title: "high priority", priority: "high", expected: "high" },
      { title: "medium priority", priority: "medium", expected: "medium" },
      { title: "low priority", priority: "low", expected: "low" },
    ];

    try {
      for (const testCase of cases) {
        const result = await agent
          .post("/api/tasks")
          .send({
            title: `${randomUUID()} ${testCase.title}`,
            ...(testCase.priority === undefined ? {} : { priority: testCase.priority }),
          })
          .expect(201);
        const taskId = result.body.taskId as string;
        created.push(taskId);
        expect(result.body.priority).toBe(testCase.expected);

        const stored = await documentClient.send(
          new GetCommand({
            TableName: config.tableName,
            Key: { PK: `USER#${ownerId}`, SK: `TASK#${taskId}` },
          }),
        );
        expect(stored.Item?.priority).toBe(testCase.expected);
      }
    } finally {
      await deleteTaskItems(created.map((taskId) => ({ ownerId, taskId })));
    }
  });

  it("TC-028 REQ-004 REQ-010 QV-002 QV-022 updates valid values and rejects invalid values", async () => {
    const agent = await authenticatedAgent();
    const task = await agent
      .post("/api/tasks")
      .send({ title: `${randomUUID()} priority validation`, priority: "medium" })
      .expect(201);
    const taskId = task.body.taskId as string;

    try {
      for (const priority of ["high", "medium", "low"] as const) {
        const updated = await agent
          .patch(`/api/tasks/${taskId}`)
          .send({ priority })
          .expect(200);
        expect(updated.body.priority).toBe(priority);
      }

      for (const invalidPriority of ["urgent", 1, null]) {
        await agent
          .post("/api/tasks")
          .send({ title: `${randomUUID()} invalid priority`, priority: invalidPriority })
          .expect(400);
        const rejectedUpdate = await agent
          .patch(`/api/tasks/${taskId}`)
          .send({ priority: invalidPriority })
          .expect(400);
        expect(rejectedUpdate.body.error.code).toBe("VALIDATION_ERROR");
        expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.priority).toBe("low");
      }
    } finally {
      await deleteTaskItems([{ ownerId, taskId }]);
    }
  });

  it("TC-029 REQ-010 QV-002 QV-022 QV-031 treats a task without priority as medium", async () => {
    const agent = await authenticatedAgent();
    const taskId = randomUUID();
    const title = `${randomUUID()} legacy priority task`;

    try {
      await putTaskItem(ownerId, taskId, title);
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.priority).toBe("medium");
      const listed = await agent
        .get(`/api/tasks?search=${encodeURIComponent(title)}`)
        .expect(200);
      expect(listed.body.items).toEqual([
        expect.objectContaining({ taskId, priority: "medium" }),
      ]);

      const medium = await agent.get("/api/tasks?priority=medium").expect(200);
      expect(medium.body.items.map((task: { taskId: string }) => task.taskId)).toContain(taskId);
      const high = await agent.get("/api/tasks?priority=high").expect(200);
      expect(high.body.items.map((task: { taskId: string }) => task.taskId)).not.toContain(taskId);

      await agent.patch(`/api/tasks/${taskId}`).send({ description: "updated" }).expect(200);
      const stored = await documentClient.send(
        new GetCommand({
          TableName: config.tableName,
          Key: { PK: `USER#${ownerId}`, SK: `TASK#${taskId}` },
        }),
      );
      expect(stored.Item).not.toHaveProperty("priority");
      expect((await agent.get(`/api/tasks/${taskId}`).expect(200)).body.priority).toBe("medium");
    } finally {
      await deleteTaskItems([{ ownerId, taskId }]);
    }
  });

  it("TC-073 REQ-003 QV-001 QV-002 sorts by createdAt ascending descending and defaults to descending", async () => {
    const agent = await authenticatedAgent();
    const marker = randomUUID();
    const fixtures = [
      { taskId: randomUUID(), title: `${marker} oldest`, createdAt: "2024-01-01T00:00:00.000Z" },
      { taskId: randomUUID(), title: `${marker} middle`, createdAt: "2025-01-01T00:00:00.000Z" },
      { taskId: randomUUID(), title: `${marker} newest`, createdAt: "2026-01-01T00:00:00.000Z" },
    ];

    try {
      for (const fixture of fixtures) {
        await documentClient.send(
          new PutCommand({
            TableName: config.tableName,
            Item: {
              PK: `USER#${ownerId}`,
              SK: `TASK#${fixture.taskId}`,
              entityType: "TASK",
              taskId: fixture.taskId,
              ownerId,
              title: fixture.title,
              description: "",
              priority: "medium",
              createdAt: fixture.createdAt,
              updatedAt: fixture.createdAt,
              eventStatus: "processed",
              attachments: [],
            },
          }),
        );
      }

      const defaultResult = await agent.get(`/api/tasks?search=${marker}`).expect(200);
      expect(defaultResult.body.items.map((task: { taskId: string }) => task.taskId)).toEqual([
        fixtures[2].taskId,
        fixtures[1].taskId,
        fixtures[0].taskId,
      ]);

      const ascending = await agent.get(`/api/tasks?search=${marker}&sort=asc`).expect(200);
      expect(ascending.body.items.map((task: { taskId: string }) => task.taskId)).toEqual([
        fixtures[0].taskId,
        fixtures[1].taskId,
        fixtures[2].taskId,
      ]);

      const descending = await agent.get(`/api/tasks?search=${marker}&sort=desc`).expect(200);
      expect(descending.body.items.map((task: { taskId: string }) => task.taskId)).toEqual([
        fixtures[2].taskId,
        fixtures[1].taskId,
        fixtures[0].taskId,
      ]);
    } finally {
      await deleteTaskItems(fixtures.map((fixture) => ({ ownerId, taskId: fixture.taskId })));
    }
  });

  it("TC-074 REQ-003 QV-002 rejects invalid sort values and repeated sort parameters", async () => {
    const agent = await authenticatedAgent();
    await agent.get("/api/tasks?sort=newest").expect(400);
    await agent.get("/api/tasks?sort=asc&sort=desc").expect(400);
  });

  it("TC-075 REQ-003 REQ-010 QV-002 treats createdAt-missing records as epoch zero", async () => {
    const agent = await authenticatedAgent();
    const marker = randomUUID();
    const legacyTaskId = randomUUID();
    const datedTaskId = randomUUID();

    try {
      await putTaskItem(ownerId, datedTaskId, `${marker} dated`, "medium");
      await documentClient.send(
        new PutCommand({
          TableName: config.tableName,
          Item: {
            PK: `USER#${ownerId}`,
            SK: `TASK#${legacyTaskId}`,
            entityType: "TASK",
            taskId: legacyTaskId,
            ownerId,
            title: `${marker} legacy`,
            description: "",
            priority: "medium",
            updatedAt: "2025-01-01T00:00:00.000Z",
            eventStatus: "processed",
            attachments: [],
          },
        }),
      );

      const ascending = await agent.get(`/api/tasks?search=${marker}&sort=asc`).expect(200);
      expect(ascending.body.items.map((task: { taskId: string }) => task.taskId)).toEqual([
        legacyTaskId,
        datedTaskId,
      ]);
      expect(ascending.body.items[0].createdAt).toBe("1970-01-01T00:00:00.000Z");

      const descending = await agent.get(`/api/tasks?search=${marker}&sort=desc`).expect(200);
      expect(descending.body.items.map((task: { taskId: string }) => task.taskId)).toEqual([
        datedTaskId,
        legacyTaskId,
      ]);
    } finally {
      await deleteTaskItems([
        { ownerId, taskId: legacyTaskId },
        { ownerId, taskId: datedTaskId },
      ]);
    }
  });

  it("TC-076 REQ-002 REQ-003 REQ-010 QV-002 QV-021 ANDs search priority and sort with owner scope", async () => {
    const agent = await authenticatedAgent();
    const marker = randomUUID();
    const ownerHighOld = randomUUID();
    const ownerHighNew = randomUUID();
    const ownerLow = randomUUID();
    const otherHigh = randomUUID();

    try {
      await putTaskItem(ownerId, ownerHighOld, `${marker} old high`, "high");
      await putTaskItem(ownerId, ownerHighNew, `${marker} new high`, "high");
      await putTaskItem(ownerId, ownerLow, `${marker} low`, "low");
      await putTaskItem("another-user", otherHigh, `${marker} other high`, "high");

      await documentClient.send(
        new PutCommand({
          TableName: config.tableName,
          Item: {
            ...taskItem(ownerId, ownerHighOld, `${marker} old high`, "high"),
            createdAt: "2024-01-01T00:00:00.000Z",
          },
        }),
      );
      await documentClient.send(
        new PutCommand({
          TableName: config.tableName,
          Item: {
            ...taskItem(ownerId, ownerHighNew, `${marker} new high`, "high"),
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        }),
      );

      const filtered = await agent
        .get(`/api/tasks?search=${marker}&priority=high&sort=asc`)
        .expect(200);
      expect(filtered.body.items.map((task: { taskId: string }) => task.taskId)).toEqual([
        ownerHighOld,
        ownerHighNew,
      ]);
      expect(filtered.body.items.map((task: { taskId: string }) => task.taskId))
        .not.toContain(otherHigh);
    } finally {
      await deleteTaskItems([
        { ownerId, taskId: ownerHighOld },
        { ownerId, taskId: ownerHighNew },
        { ownerId, taskId: ownerLow },
        { ownerId: "another-user", taskId: otherHigh },
      ]);
    }
  });

  it("TC-030 REQ-003 REQ-010 QV-001 QV-002 filters priority and ANDs it with text search", async () => {
    const agent = await authenticatedAgent();
    const marker = randomUUID();
    const fixtures = [
      { ownerId, taskId: randomUUID(), title: `${marker} high`, priority: "high" as const },
      { ownerId, taskId: randomUUID(), title: `${marker} medium`, priority: "medium" as const },
      { ownerId, taskId: randomUUID(), title: `${marker} low`, priority: "low" as const },
      { ownerId, taskId: randomUUID(), title: `${marker} legacy`, priority: undefined },
    ];

    try {
      for (const fixture of fixtures) {
        await putTaskItem(fixture.ownerId, fixture.taskId, fixture.title, fixture.priority);
      }
      for (const priority of ["high", "medium", "low"] as const) {
        const result = await agent
          .get(`/api/tasks?search=${marker}&priority=${priority}`)
          .expect(200);
        const actualIds = result.body.items.map((task: { taskId: string }) => task.taskId);
        const expectedIds = fixtures
          .filter((fixture) => (fixture.priority ?? "medium") === priority)
          .map((fixture) => fixture.taskId);
        expect(actualIds).toHaveLength(expectedIds.length);
        expect(actualIds).toEqual(expect.arrayContaining(expectedIds));
      }
      const allPriorities = await agent
        .get(`/api/tasks?search=${marker}`)
        .expect(200);
      expect(allPriorities.body.items.map((task: { taskId: string }) => task.taskId)).toHaveLength(4);
      await agent
        .get(`/api/tasks?search=${marker}&priority=high&priority=low`)
        .expect(400);
      await agent.get(`/api/tasks?search=${marker}&priority=all`).expect(400);
    } finally {
      await deleteTaskItems(fixtures);
    }
  });

  it("TC-031 REQ-002 REQ-010 QV-021 QV-022 keeps filtered task lists owner-scoped", async () => {
    const ownerTaskId = randomUUID();
    const otherOwnerTaskId = randomUUID();
    const marker = randomUUID();
    const unauthenticated = request(createApp());
    const agent = await authenticatedAgent();

    try {
      await putTaskItem(ownerId, ownerTaskId, `${marker} owner`, "high");
      await putTaskItem("another-user", otherOwnerTaskId, `${marker} other owner`, "high");
      await unauthenticated.get("/api/tasks?priority=high").expect(401);
      const filtered = await agent.get("/api/tasks?priority=high").expect(200);
      expect(filtered.body.items.map((task: { taskId: string }) => task.taskId))
        .toContain(ownerTaskId);
      expect(filtered.body.items.map((task: { taskId: string }) => task.taskId))
        .not.toContain(otherOwnerTaskId);
      await agent.get(`/api/tasks/${otherOwnerTaskId}`).expect(404);
    } finally {
      await deleteTaskItems([
        { ownerId, taskId: ownerTaskId },
        { ownerId: "another-user", taskId: otherOwnerTaskId },
      ]);
    }
  });
});

afterAll(async () => {
  await documentClient.destroy();
});
