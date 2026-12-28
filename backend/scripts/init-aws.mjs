import { writeFile } from "node:fs/promises";
import { Agent } from "node:https";
import { CreateBucketCommand, HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";
import {
  CreateQueueCommand,
  GetQueueAttributesCommand,
  SQSClient,
} from "@aws-sdk/client-sqs";
import { NodeHttpHandler } from "@smithy/node-http-handler";

const region = process.env.AWS_REGION ?? "us-east-1";
const credentials = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "local",
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "local",
};
const servername = process.env.AWS_EMULATOR_TLS_SERVERNAME;
const requestHandler = servername
  ? new NodeHttpHandler({ httpsAgent: new Agent({ servername }) })
  : undefined;
const emulatorTransport = requestHandler ? { requestHandler } : {};
const s3Endpoint = process.env.S3_ENDPOINT;
const sqsEndpoint = process.env.SQS_ENDPOINT;
const bucketName = process.env.S3_BUCKET ?? "task-attachments";
const queueName = process.env.SQS_QUEUE_NAME ?? "task-created-events";
const deadLetterQueueName = `${queueName}-dlq`;
const queueUrlFile = process.env.AWS_EMULATOR_STATE_FILE ?? "/aws-emulator-state/sqs-queue-url";

if (!s3Endpoint || !sqsEndpoint) {
  throw new Error("S3_ENDPOINT and SQS_ENDPOINT must be configured for AWS initialization");
}

const s3 = new S3Client({
  endpoint: s3Endpoint,
  region,
  forcePathStyle: true,
  credentials,
  ...emulatorTransport,
});
const sqs = new SQSClient({
  endpoint: sqsEndpoint,
  region,
  credentials,
  ...emulatorTransport,
});

try {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucketName }));
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode;
    if (status !== 404 && error?.name !== "NotFound" && error?.name !== "NoSuchBucket") {
      throw error;
    }
    await s3.send(new CreateBucketCommand({ Bucket: bucketName }));
  }

  const deadLetterQueue = await sqs.send(
    new CreateQueueCommand({
      QueueName: deadLetterQueueName,
      Attributes: { MessageRetentionPeriod: "1209600" },
    }),
  );
  if (!deadLetterQueue.QueueUrl) {
    throw new Error(`AWS Emulator did not return a URL for queue ${deadLetterQueueName}`);
  }
  const deadLetterQueueAttributes = await sqs.send(
    new GetQueueAttributesCommand({
      QueueUrl: deadLetterQueue.QueueUrl,
      AttributeNames: ["QueueArn"],
    }),
  );
  const deadLetterQueueArn = deadLetterQueueAttributes.Attributes?.QueueArn;
  if (!deadLetterQueueArn) {
    throw new Error(`AWS Emulator did not return an ARN for queue ${deadLetterQueueName}`);
  }

  const queue = await sqs.send(
    new CreateQueueCommand({
      QueueName: queueName,
      Attributes: {
        VisibilityTimeout: "10",
        RedrivePolicy: JSON.stringify({
          deadLetterTargetArn: deadLetterQueueArn,
          maxReceiveCount: "3",
        }),
      },
    }),
  );
  if (!queue.QueueUrl) {
    throw new Error(`AWS Emulator did not return a URL for queue ${queueName}`);
  }
  await writeFile(queueUrlFile, `${queue.QueueUrl}\n`, { encoding: "utf8", mode: 0o600 });
  console.info(
    `Initialized AWS Emulator bucket ${bucketName}, queue ${queueName}, and DLQ ${deadLetterQueueName}`,
  );
} finally {
  s3.destroy();
  sqs.destroy();
}
