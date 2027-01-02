import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
} from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { config } from "./config.js";
import { dynamoClient, documentClient } from "./aws.js";
import { ApiError, dependencyUnavailable, notFound } from "./errors.js";
import type { TaskPriority } from "./task-validation.js";

export interface AttachmentRecord {
  attachmentId: string;
  key: string;
  fileName: string;
  size: number;
  contentType: string;
  createdAt: string;
}

export interface TaskRecord {
  PK: string;
  SK: string;
  entityType: "TASK";
  taskId: string;
  ownerId: string;
  title: string;
  description: string;
  priority?: TaskPriority;
  eventId: string;
  processedEventIds?: string[];
  createdAt?: string;
  updatedAt: string;
  eventStatus: "pending" | "retrying" | "processed" | "dlq" | "failed";
  attachments: AttachmentRecord[];
}

export const taskKey = (ownerId: string, taskId: string) => ({
  PK: `USER#${ownerId}`,
  SK: `TASK#${taskId}`,
});

export const ensureTable = async (
  client: DynamoDBClient = dynamoClient,
  tableName = config.tableName,
): Promise<void> => {
  let lastError: unknown;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const result = await client.send(new DescribeTableCommand({ TableName: tableName }));
      if (result.Table?.TableStatus === "ACTIVE") {
        return;
      }
    } catch (error) {
      if ((error as { name?: string }).name === "ResourceNotFoundException") {
        try {
          await client.send(
            new CreateTableCommand({
              TableName: tableName,
              BillingMode: "PAY_PER_REQUEST",
              AttributeDefinitions: [
                { AttributeName: "PK", AttributeType: "S" },
                { AttributeName: "SK", AttributeType: "S" },
              ],
              KeySchema: [
                { AttributeName: "PK", KeyType: "HASH" },
                { AttributeName: "SK", KeyType: "RANGE" },
              ],
            }),
          );
        } catch (createError) {
          if ((createError as { name?: string }).name !== "ResourceInUseException") {
            lastError = createError;
          }
        }
      } else {
        lastError = error;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw dependencyUnavailable("DynamoDB", lastError);
};

export const putTask = async (task: TaskRecord): Promise<void> => {
  try {
    await documentClient.send(
      new PutCommand({
        TableName: config.tableName,
        Item: task,
        ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
      }),
    );
  } catch {
    throw dependencyUnavailable("DynamoDB");
  }
};

export const getTask = async (ownerId: string, taskId: string): Promise<TaskRecord> => {
  try {
    const result = await documentClient.send(
      new GetCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
      }),
    );
    if (!result.Item || result.Item.ownerId !== ownerId) {
      throw notFound();
    }
    return result.Item as TaskRecord;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const listTasks = async (ownerId: string): Promise<TaskRecord[]> => {
  const items: TaskRecord[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  try {
    do {
      const result = await documentClient.send(
        new QueryCommand({
          TableName: config.tableName,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: {
            ":pk": `USER#${ownerId}`,
            ":prefix": "TASK#",
          },
          ExclusiveStartKey,
        }),
      );
      items.push(...((result.Items ?? []) as TaskRecord[]));
      ExclusiveStartKey = result.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return items;
  } catch {
    throw dependencyUnavailable("DynamoDB");
  }
};

export const updateTask = async (
  ownerId: string,
  taskId: string,
  fields: { title?: string; description?: string; priority?: TaskPriority },
): Promise<TaskRecord> => {
  const names: Record<string, string> = {
    "#ownerId": "ownerId",
    "#updatedAt": "updatedAt",
  };
  const values: Record<string, unknown> = {
    ":ownerId": ownerId,
    ":updatedAt": new Date().toISOString(),
  };
  const assignments = ["#updatedAt = :updatedAt"];
  if (fields.title !== undefined) {
    names["#title"] = "title";
    values[":title"] = fields.title;
    assignments.push("#title = :title");
  }
  if (fields.description !== undefined) {
    names["#description"] = "description";
    values[":description"] = fields.description;
    assignments.push("#description = :description");
  }
  if (fields.priority !== undefined) {
    names["#priority"] = "priority";
    values[":priority"] = fields.priority;
    assignments.push("#priority = :priority");
  }

  try {
    const result = await documentClient.send(
      new UpdateCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
        UpdateExpression: `SET ${assignments.join(", ")}`,
        ConditionExpression: "attribute_exists(PK) AND #ownerId = :ownerId",
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: "ALL_NEW",
      }),
    );
    return result.Attributes as TaskRecord;
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      throw notFound();
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const deleteTask = async (ownerId: string, taskId: string): Promise<void> => {
  try {
    await documentClient.send(
      new DeleteCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
        ConditionExpression: "attribute_exists(PK) AND ownerId = :ownerId",
        ExpressionAttributeValues: { ":ownerId": ownerId },
      }),
    );
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      throw notFound();
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const addAttachment = async (
  ownerId: string,
  taskId: string,
  attachment: AttachmentRecord,
): Promise<void> => {
  try {
    await documentClient.send(
      new UpdateCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
        UpdateExpression:
          "SET attachments = list_append(if_not_exists(attachments, :empty), :attachment)",
        ConditionExpression: "attribute_exists(PK) AND ownerId = :ownerId",
        ExpressionAttributeValues: {
          ":empty": [],
          ":attachment": [attachment],
          ":ownerId": ownerId,
        },
      }),
    );
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      throw notFound();
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const removeAttachment = async (
  ownerId: string,
  task: TaskRecord,
  attachment: AttachmentRecord,
): Promise<void> => {
  const remaining = (task.attachments ?? []).filter(
    (item) => item.attachmentId !== attachment.attachmentId,
  );
  try {
    await documentClient.send(
      new UpdateCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, task.taskId),
        UpdateExpression: "SET attachments = :attachments",
        ConditionExpression: "attribute_exists(PK) AND ownerId = :ownerId AND attachments = :current",
        ExpressionAttributeValues: {
          ":attachments": remaining,
          ":current": task.attachments,
          ":ownerId": ownerId,
        },
      }),
    );
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      throw new ApiError(409, "CONFLICT", "Attachments changed; reload the task and retry");
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const markEventProcessed = async (
  ownerId: string,
  taskId: string,
  eventId: string,
): Promise<boolean> => {
  try {
    await documentClient.send(
      new UpdateCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
        UpdateExpression:
          "SET eventStatus = :processed, processedEventIds = list_append(if_not_exists(processedEventIds, :empty), :eventIds)",
        ConditionExpression:
          "attribute_exists(PK) AND ownerId = :ownerId AND eventId = :eventId AND eventStatus <> :dlq AND (attribute_not_exists(processedEventIds) OR NOT contains(processedEventIds, :eventId))",
        ExpressionAttributeValues: {
          ":processed": "processed",
          ":ownerId": ownerId,
          ":eventId": eventId,
          ":eventIds": [eventId],
          ":empty": [],
          ":dlq": "dlq",
        },
      }),
    );
    return true;
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      const task = await getTask(ownerId, taskId);
      if (
        task.processedEventIds?.includes(eventId) ||
        (task.eventId === eventId && task.eventStatus === "dlq")
      ) {
        return false;
      }
      throw notFound();
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const markEventFailed = async (
  ownerId: string,
  taskId: string,
  eventId: string,
): Promise<void> => {
  try {
    await documentClient.send(
      new UpdateCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
        UpdateExpression: "SET eventStatus = :failed",
        ConditionExpression: "attribute_exists(PK) AND ownerId = :ownerId AND eventId = :eventId",
        ExpressionAttributeValues: {
          ":failed": "failed",
          ":ownerId": ownerId,
          ":eventId": eventId,
        },
      }),
    );
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      throw notFound();
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

const markEventAttemptStatus = async (
  ownerId: string,
  taskId: string,
  eventId: string,
  status: "retrying" | "dlq",
): Promise<void> => {
  try {
    await documentClient.send(
      new UpdateCommand({
        TableName: config.tableName,
        Key: taskKey(ownerId, taskId),
        UpdateExpression: "SET eventStatus = :status",
        ConditionExpression:
          "attribute_exists(PK) AND ownerId = :ownerId AND eventId = :eventId AND eventStatus <> :processed AND eventStatus <> :dlq",
        ExpressionAttributeValues: {
          ":status": status,
          ":ownerId": ownerId,
          ":eventId": eventId,
          ":processed": "processed",
          ":dlq": "dlq",
        },
      }),
    );
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") {
      const task = await getTask(ownerId, taskId);
      if (
        task.processedEventIds?.includes(eventId) ||
        (task.eventId === eventId && task.eventStatus === "dlq")
      ) {
        return;
      }
      throw notFound();
    }
    throw dependencyUnavailable("DynamoDB");
  }
};

export const markEventRetrying = (
  ownerId: string,
  taskId: string,
  eventId: string,
): Promise<void> => markEventAttemptStatus(ownerId, taskId, eventId, "retrying");

export const markEventDlq = (
  ownerId: string,
  taskId: string,
  eventId: string,
): Promise<void> => markEventAttemptStatus(ownerId, taskId, eventId, "dlq");
