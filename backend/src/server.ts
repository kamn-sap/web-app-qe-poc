import { createApp } from "./app.js";
import { config } from "./config.js";
import { ensureTable } from "./store.js";

const start = async () => {
  await ensureTable();
  createApp().listen(config.port, "0.0.0.0", () => {
    console.info(`Backend listening on port ${config.port}`);
  });
};

start().catch((error: unknown) => {
  console.error("Backend startup failed", error);
  process.exitCode = 1;
});
