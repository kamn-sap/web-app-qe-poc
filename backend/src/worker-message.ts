import type { Message } from "@aws-sdk/client-sqs";

export interface TaskCreatedEvent {
  eventId: string;
  taskId: string;
  ownerId: string;
}

export interface WorkerMessageHandlers {
  markProcessed: (event: TaskCreatedEvent) => Promise<boolean>;
  markRetrying: (event: TaskCreatedEvent) => Promise<void>;
  markDlq: (event: TaskCreatedEvent) => Promise<void>;
  acknowledge: (receiptHandle: string) => Promise<void>;
}

const parseEvent = (body: string): TaskCreatedEvent => {
  const parsed: unknown = JSON.parse(body);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("eventId" in parsed) ||
    !("taskId" in parsed) ||
    !("ownerId" in parsed) ||
    typeof parsed.eventId !== "string" ||
    typeof parsed.taskId !== "string" ||
    typeof parsed.ownerId !== "string"
  ) {
    throw new Error("Received task event without eventId, taskId, and ownerId");
  }
  return {
    eventId: parsed.eventId,
    taskId: parsed.taskId,
    ownerId: parsed.ownerId,
  };
};

const receiveCount = (message: Message): number => {
  const value = Number(message.Attributes?.ApproximateReceiveCount);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error("Received SQS message without a valid ApproximateReceiveCount");
  }
  return value;
};

export const processWorkerMessage = async (
  message: Message,
  handlers: WorkerMessageHandlers,
): Promise<void> => {
  if (!message.Body || !message.ReceiptHandle) {
    throw new Error("Received malformed SQS message");
  }
  const event = parseEvent(message.Body);
  const attempts = receiveCount(message);

  try {
    await handlers.markProcessed(event);
  } catch (error) {
    try {
      if (attempts >= 3) {
        await handlers.markDlq(event);
      } else {
        await handlers.markRetrying(event);
      }
    } catch (statusError) {
      throw new AggregateError(
        [error, statusError],
        "Event processing and event status update both failed",
      );
    }
    throw error;
  }

  await handlers.acknowledge(message.ReceiptHandle);
};
