import { DeleteMessageCommand, ReceiveMessageCommand } from "@aws-sdk/client-sqs";
import { config } from "./config.js";
import { sqsClient } from "./aws.js";
import { ensureTable, markEventProcessed } from "./store.js";

const run = async () => {
  await ensureTable();
  if (!sqsClient || !config.sqsQueueUrl) {
    console.error(
      "Worker is waiting: SQS_ENDPOINT and SQS_QUEUE_URL must identify an approved SQS-compatible service",
    );
  }

  while (true) {
    if (!sqsClient || !config.sqsQueueUrl) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      continue;
    }
    try {
      const result = await sqsClient.send(
        new ReceiveMessageCommand({
          QueueUrl: config.sqsQueueUrl,
          MaxNumberOfMessages: 5,
          WaitTimeSeconds: 10,
        }),
      );
      for (const message of result.Messages ?? []) {
        if (!message.Body || !message.ReceiptHandle) {
          throw new Error("Received malformed SQS message");
        }
        const event = JSON.parse(message.Body) as { taskId?: unknown; ownerId?: unknown };
        if (typeof event.taskId !== "string" || typeof event.ownerId !== "string") {
          throw new Error("Received task event without taskId and ownerId");
        }
        await markEventProcessed(event.ownerId, event.taskId);
        await sqsClient.send(
          new DeleteMessageCommand({
            QueueUrl: config.sqsQueueUrl,
            ReceiptHandle: message.ReceiptHandle,
          }),
        );
      }
    } catch (error) {
      console.error("SQS worker processing failed; message was not acknowledged", error);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
};

run().catch((error: unknown) => {
  console.error("Worker startup failed", error);
  process.exitCode = 1;
});
