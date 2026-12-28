import { randomUUID } from "node:crypto";
import {
  CreateQueueCommand,
  DeleteMessageCommand,
  DeleteQueueCommand,
  GetQueueAttributesCommand,
  GetQueueUrlCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  type Message,
} from "@aws-sdk/client-sqs";
import { afterAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { documentClient, sqsClient } from "../src/aws.js";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import {
  deleteTask,
  ensureTable,
  getTask,
  markEventDlq,
  markEventProcessed,
  markEventRetrying,
  putTask,
  type TaskRecord,
} from "../src/store.js";
import {
  processWorkerMessage,
  type TaskCreatedEvent,
} from "../src/worker-message.js";

const messageFor = (taskEvent: TaskCreatedEvent, count: number): Message => ({
  Body: JSON.stringify(taskEvent),
  ReceiptHandle: "test-receipt",
  Attributes: { ApproximateReceiveCount: String(count) },
});

const getSqs = () => {
  if (!sqsClient || !config.sqsQueueUrl) {
    throw new Error("TC-040/042 requires the configured AWS Emulator SQS client");
  }
  return { client: sqsClient, queueUrl: config.sqsQueueUrl };
};

const taskForEvent = (taskEvent: TaskCreatedEvent): TaskRecord => ({
  PK: `USER#${taskEvent.ownerId}`,
  SK: `TASK#${taskEvent.taskId}`,
  entityType: "TASK",
  taskId: taskEvent.taskId,
  ownerId: taskEvent.ownerId,
  eventId: taskEvent.eventId,
  processedEventIds: [],
  title: "CR-003 worker test",
  description: "",
  priority: "medium",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  eventStatus: "pending",
  attachments: [],
});

const authenticatedAgent = async () => {
  const agent = request.agent(createApp());
  await agent
    .post("/api/auth/login")
    .send({ username: "demo", password: "demo-password" })
    .expect(204);
  return agent;
};

describe("TD-007 SQS worker reliability", () => {
  it("TC-040 REQ-006 REQ-007 QV-008 QV-017 verifies main and DLQ queue configuration", async () => {
    const { client, queueUrl } = getSqs();
    const mainAttributes = await client.send(
      new GetQueueAttributesCommand({
        QueueUrl: queueUrl,
        AttributeNames: ["VisibilityTimeout", "RedrivePolicy"],
      }),
    );
    expect(mainAttributes.Attributes?.VisibilityTimeout).toBe("10");

    const redrivePolicy = JSON.parse(mainAttributes.Attributes?.RedrivePolicy ?? "{}") as {
      deadLetterTargetArn?: string;
      maxReceiveCount?: number;
    };
    expect(redrivePolicy.maxReceiveCount).toBe(3);
    expect(redrivePolicy.deadLetterTargetArn).toContain("task-created-events-dlq");

    const deadLetterQueue = await client.send(
      new GetQueueUrlCommand({ QueueName: "task-created-events-dlq" }),
    );
    if (!deadLetterQueue.QueueUrl) {
      throw new Error("AWS Emulator did not return the configured DLQ URL");
    }
    const deadLetterAttributes = await client.send(
      new GetQueueAttributesCommand({
        QueueUrl: deadLetterQueue.QueueUrl,
        AttributeNames: ["MessageRetentionPeriod"],
      }),
    );
    expect(deadLetterAttributes.Attributes?.MessageRetentionPeriod).toBe("1209600");
  });

  it("TC-041 REQ-006 QV-017 QV-019 retries once and acknowledges after success", async () => {
    await ensureTable();
    const taskEvent: TaskCreatedEvent = {
      eventId: randomUUID(),
      taskId: randomUUID(),
      ownerId: "demo-user",
    };
    const task = taskForEvent(taskEvent);
    const agent = await authenticatedAgent();
    await putTask(task);
    let attempts = 0;
    const handlers = {
      markProcessed: async (receivedEvent: TaskCreatedEvent) => {
        attempts += 1;
        if (attempts === 1) throw new Error("transient store failure");
        return markEventProcessed(
          receivedEvent.ownerId,
          receivedEvent.taskId,
          receivedEvent.eventId,
        );
      },
      markRetrying: ({ ownerId, taskId, eventId }: TaskCreatedEvent) =>
        markEventRetrying(ownerId, taskId, eventId),
      markDlq: vi.fn().mockResolvedValue(undefined),
      acknowledge: vi.fn().mockResolvedValue(undefined),
    };

    try {
      await expect(
        processWorkerMessage(messageFor(taskEvent, 1), handlers),
      ).rejects.toThrow("transient store failure");
      expect((await getTask(task.ownerId, task.taskId)).eventStatus).toBe("retrying");
      await agent
        .get(`/api/tasks/${task.taskId}/events`)
        .expect(200, { taskId: task.taskId, status: "retrying" });
      expect(handlers.markDlq).not.toHaveBeenCalled();
      expect(handlers.acknowledge).not.toHaveBeenCalled();

      await processWorkerMessage(
        messageFor(taskEvent, 2),
        handlers,
      );
      expect(attempts).toBe(2);
      expect(handlers.acknowledge).toHaveBeenCalledWith("test-receipt");
      const updated = await getTask(task.ownerId, task.taskId);
      expect(updated.eventStatus).toBe("processed");
      expect(updated.processedEventIds).toEqual([taskEvent.eventId]);
      await agent
        .get(`/api/tasks/${task.taskId}/events`)
        .expect(200, { taskId: task.taskId, status: "processed" });
    } finally {
      await deleteTask(task.ownerId, task.taskId);
    }
  });

  it("TC-042 REQ-006 QV-008 QV-019 QV-020 redrives a third failed delivery to a DLQ", async () => {
    const { client } = getSqs();
    const suffix = randomUUID();
    const taskEvent: TaskCreatedEvent = {
      eventId: randomUUID(),
      taskId: randomUUID(),
      ownerId: "demo-user",
    };
    const task = taskForEvent(taskEvent);
    const agent = await authenticatedAgent();
    const mainQueueName = `cr003-main-${suffix}`;
    const dlqName = `cr003-dlq-${suffix}`;
    let mainQueueUrl: string | undefined;
    let dlqUrl: string | undefined;
    const attemptCounts: number[] = [];
    const handlers = {
      markProcessed: vi.fn().mockRejectedValue(new Error("injected processing failure")),
      markRetrying: vi.fn(({ ownerId, taskId, eventId }: TaskCreatedEvent) =>
        markEventRetrying(ownerId, taskId, eventId),
      ),
      markDlq: vi.fn(({ ownerId, taskId, eventId }: TaskCreatedEvent) =>
        markEventDlq(ownerId, taskId, eventId),
      ),
      acknowledge: vi.fn().mockResolvedValue(undefined),
    };

    let taskCreated = false;
    try {
      await ensureTable();
      await putTask(task);
      taskCreated = true;
      const deadLetterQueue = await client.send(
        new CreateQueueCommand({
          QueueName: dlqName,
          Attributes: { MessageRetentionPeriod: "1209600" },
        }),
      );
      if (!deadLetterQueue.QueueUrl) throw new Error("DLQ creation returned no queue URL");
      dlqUrl = deadLetterQueue.QueueUrl;
      const dlqAttributes = await client.send(
        new GetQueueAttributesCommand({
          QueueUrl: dlqUrl,
          AttributeNames: ["QueueArn"],
        }),
      );
      const dlqArn = dlqAttributes.Attributes?.QueueArn;
      if (!dlqArn) throw new Error("DLQ creation returned no queue ARN");

      const mainQueue = await client.send(
        new CreateQueueCommand({
          QueueName: mainQueueName,
          Attributes: {
            VisibilityTimeout: "1",
            RedrivePolicy: JSON.stringify({
              deadLetterTargetArn: dlqArn,
              maxReceiveCount: "3",
            }),
          },
        }),
      );
      if (!mainQueue.QueueUrl) throw new Error("Main queue creation returned no queue URL");
      mainQueueUrl = mainQueue.QueueUrl;
      await client.send(
        new SendMessageCommand({
          QueueUrl: mainQueueUrl,
          MessageBody: JSON.stringify(taskEvent),
        }),
      );

      const deadline = Date.now() + 20_000;
      let deadLetterMessage: Message | undefined;
      while (Date.now() < deadline && !deadLetterMessage) {
        const received = await client.send(
          new ReceiveMessageCommand({
            QueueUrl: mainQueueUrl,
            MaxNumberOfMessages: 1,
            WaitTimeSeconds: 1,
            MessageSystemAttributeNames: ["ApproximateReceiveCount"],
          }),
        );
        for (const message of received.Messages ?? []) {
          const count = Number(message.Attributes?.ApproximateReceiveCount);
          attemptCounts.push(count);
          try {
            await processWorkerMessage(message, handlers);
          } catch {
            // The test consumer deliberately leaves failed messages unacknowledged for SQS redrive.
          }
        }

        const deadLetterResult = await client.send(
          new ReceiveMessageCommand({
            QueueUrl: dlqUrl,
            MaxNumberOfMessages: 1,
            WaitTimeSeconds: 1,
          }),
        );
        deadLetterMessage = deadLetterResult.Messages?.[0];
      }

      expect(deadLetterMessage?.Body).toBe(JSON.stringify(taskEvent));
      expect(attemptCounts).toEqual([1, 2, 3]);
      expect(handlers.markRetrying).toHaveBeenCalledTimes(2);
      expect(handlers.markDlq).toHaveBeenCalledTimes(1);
      expect(handlers.acknowledge).not.toHaveBeenCalled();
      expect((await getTask(task.ownerId, task.taskId)).eventStatus).toBe("dlq");
      await agent
        .get(`/api/tasks/${task.taskId}/events`)
        .expect(200, { taskId: task.taskId, status: "dlq" });
      if (deadLetterMessage?.ReceiptHandle) {
        await client.send(
          new DeleteMessageCommand({
            QueueUrl: dlqUrl,
            ReceiptHandle: deadLetterMessage.ReceiptHandle,
          }),
        );
      }
    } finally {
      if (mainQueueUrl) {
        await client.send(new DeleteQueueCommand({ QueueUrl: mainQueueUrl }));
      }
      if (dlqUrl) {
        await client.send(new DeleteQueueCommand({ QueueUrl: dlqUrl }));
      }
      if (taskCreated) await deleteTask(task.ownerId, task.taskId);
    }
  }, 30_000);

  it("TC-043 REQ-002 REQ-006 QV-017 QV-022 records a processed event ID only once", async () => {
    await ensureTable();
    const taskEvent: TaskCreatedEvent = {
      eventId: randomUUID(),
      taskId: randomUUID(),
      ownerId: "demo-user",
    };
    const task = taskForEvent(taskEvent);
    const handlers = {
      markProcessed: ({ ownerId, taskId, eventId }: TaskCreatedEvent) =>
        markEventProcessed(ownerId, taskId, eventId),
      markRetrying: ({ ownerId, taskId, eventId }: TaskCreatedEvent) =>
        markEventRetrying(ownerId, taskId, eventId),
      markDlq: ({ ownerId, taskId, eventId }: TaskCreatedEvent) =>
        markEventDlq(ownerId, taskId, eventId),
      acknowledge: vi.fn().mockResolvedValue(undefined),
    };
    await putTask(task);

    try {
      await processWorkerMessage(messageFor(taskEvent, 1), handlers);
      await processWorkerMessage(messageFor(taskEvent, 2), handlers);
      expect(handlers.acknowledge).toHaveBeenCalledTimes(2);
      const updated = await getTask(task.ownerId, taskEvent.taskId);
      expect(updated.eventStatus).toBe("processed");
      expect(updated.processedEventIds).toEqual([taskEvent.eventId]);
    } finally {
      await deleteTask(task.ownerId, taskEvent.taskId);
    }
  });
});

afterAll(async () => {
  await documentClient.destroy();
  sqsClient?.destroy();
});
