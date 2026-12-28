import { config } from "./config.js";
import { randomUUID } from "node:crypto";
import { SendMessageCommand } from "@aws-sdk/client-sqs";
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { documentClient, sqsClient } from "./aws.js";
import { ensureTable, markEventFailed, putTask, taskKey, type TaskRecord } from "./store.js";

const seedTaskId = "00000000-0000-4000-8000-000000000001";

const run = async () => {
  await ensureTable();
  const key = taskKey(config.seedUserId, seedTaskId);
  const existing = await documentClient.send(
    new GetCommand({ TableName: config.tableName, Key: key }),
  );
  if (existing.Item) {
    console.info(
      `Seed fixture already exists: task ID ${seedTaskId}, eventStatus ${String(existing.Item.eventStatus)}.`,
    );
    return;
  }

  const now = new Date().toISOString();
  const eventId = randomUUID();
  const task: TaskRecord = {
    ...key,
    entityType: "TASK",
    taskId: seedTaskId,
    ownerId: config.seedUserId,
    eventId,
    processedEventIds: [],
    title: "Seed task",
    description: "Test fixture created by the seed script",
    priority: "medium",
    createdAt: now,
    updatedAt: now,
    eventStatus: "pending",
    attachments: [],
  };
  await putTask(task);

  if (!sqsClient || !config.sqsQueueUrl) {
    await markEventFailed(config.seedUserId, seedTaskId, eventId);
    console.error("Seed task event was not queued; eventStatus is failed because SQS is unavailable.");
  } else {
    try {
      await sqsClient.send(
        new SendMessageCommand({
          QueueUrl: config.sqsQueueUrl,
          MessageBody: JSON.stringify({
            eventId,
            taskId: seedTaskId,
            ownerId: config.seedUserId,
          }),
        }),
      );
    } catch (error) {
      await markEventFailed(config.seedUserId, seedTaskId, eventId);
      console.error(
        "Seed task was created but its event could not be queued",
        error instanceof Error ? error.message : "Unknown queue error",
      );
    }
  }
  console.info(
    `Seed account and task fixture are ready for user ID ${config.seedUserId}; credentials are not written or logged.`,
  );
};

run().catch((error: unknown) => {
  console.error("Seed initialization failed", error);
  process.exitCode = 1;
});
