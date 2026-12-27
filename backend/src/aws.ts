import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Client } from "@aws-sdk/client-s3";
import { SQSClient } from "@aws-sdk/client-sqs";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { config } from "./config.js";
import { createAwsRequestHandler } from "./aws-transport.js";

const credentials = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "local",
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "local",
};
const requestHandler = createAwsRequestHandler();
const emulatorTransport = requestHandler ? { requestHandler } : {};

export const dynamoClient = new DynamoDBClient({
  endpoint: config.dynamodbEndpoint,
  region: config.region,
  credentials,
});

export const documentClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: { removeUndefinedValues: true },
});

export const s3Client = config.s3Endpoint
  ? new S3Client({
      endpoint: config.s3Endpoint,
      region: config.region,
      forcePathStyle: true,
      credentials,
      ...emulatorTransport,
    })
  : undefined;

export const sqsClient = config.sqsEndpoint
  ? new SQSClient({
      endpoint: config.sqsEndpoint,
      region: config.region,
      credentials,
      ...emulatorTransport,
    })
  : undefined;
