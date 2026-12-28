import { DeleteMessageCommand, ReceiveMessageCommand } from "@aws-sdk/client-sqs";
import { config } from "./config.js";
import { sqsClient } from "./aws.js";
import {
  ensureTable,
  markEventDlq,
  markEventProcessed,
  markEventRetrying,
} from "./store.js";
import { processWorkerMessage } from "./worker-message.js";

const run = async () => {
  await ensureTable();
  if (!sqsClient || !config.sqsQueueUrl) {
    console.error(
      "Worker is waiting: SQS_ENDPOINT and SQS_QUEUE_URL must identify an approved SQS-compatible service",
    );
  }

  while (true) {
    const client = sqsClient;
    const queueUrl = config.sqsQueueUrl;
    if (!client || !queueUrl) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      continue;
    }
    try {
      const result = await client.send(
        new ReceiveMessageCommand({
          QueueUrl: queueUrl,
          MaxNumberOfMessages: 5,
          WaitTimeSeconds: 10,
          MessageSystemAttributeNames: ["ApproximateReceiveCount"],
        }),
      );
      for (const message of result.Messages ?? []) {
        try {
          await processWorkerMessage(message, {
            markProcessed: ({ ownerId, taskId, eventId }) =>
              markEventProcessed(ownerId, taskId, eventId),
            markRetrying: ({ ownerId, taskId, eventId }) =>
              markEventRetrying(ownerId, taskId, eventId),
            markDlq: ({ ownerId, taskId, eventId }) =>
              markEventDlq(ownerId, taskId, eventId),
            acknowledge: (receiptHandle) =>
              client.send(
                new DeleteMessageCommand({
                  QueueUrl: queueUrl,
                  ReceiptHandle: receiptHandle,
                }),
              ).then(() => undefined),
          });
        } catch (error) {
          console.error("SQS worker message failed; message was not acknowledged", {
            messageId: message.MessageId,
            error,
          });
        }
      }
    } catch (error) {
      console.error("SQS worker receive failed", error);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
};

run().catch((error: unknown) => {
  console.error("Worker startup failed", error);
  process.exitCode = 1;
});
