import { Agent } from "node:https";
import { NodeHttpHandler } from "@smithy/node-http-handler";

export const createAwsRequestHandler = (): NodeHttpHandler | undefined => {
  const servername = process.env.AWS_EMULATOR_TLS_SERVERNAME;
  if (!servername) {
    return undefined;
  }
  return new NodeHttpHandler({ httpsAgent: new Agent({ servername }) });
};
