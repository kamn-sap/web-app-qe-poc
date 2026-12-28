import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3000";
const username = process.env.SEED_USERNAME ?? "demo";
const password = process.env.SEED_PASSWORD ?? "demo-password";
const sampleCount = Number(process.env.API_PERF_SAMPLES ?? 50);
const warmupCount = 5;
const runMarker = `perf-${randomUUID()}`;
const createdTaskIds = new Set();
let sessionCookie;

if (!Number.isInteger(sampleCount) || sampleCount < 10) {
  throw new Error("API_PERF_SAMPLES must be an integer greater than or equal to 10");
}

const call = async (method, path, body) => {
  const headers = new Headers();
  if (sessionCookie) headers.set("Cookie", sessionCookie);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
};

const requireStatus = async (response, expected, operation) => {
  if (response.status !== expected) {
    throw new Error(
      `${operation}: expected HTTP ${expected}, received ${response.status}: ${await response.text()}`,
    );
  }
};

const login = async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  await requireStatus(response, 204, "login");
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) throw new Error("login did not set an authentication cookie");
  sessionCookie = setCookie.split(";", 1)[0];
};

const createTask = async (title) => {
  const response = await call("POST", "/api/tasks", {
    title,
    description: "CR-004 API response-time sample",
  });
  await requireStatus(response, 201, "create task");
  const task = await response.json();
  if (typeof task.taskId !== "string") {
    throw new Error("task registration response did not contain a taskId");
  }
  createdTaskIds.add(task.taskId);
  return task.taskId;
};

const measureTaskRegistration = async (title) => {
  const startedAt = performance.now();
  await createTask(title);
  return performance.now() - startedAt;
};

const measureTaskList = async () => {
  const startedAt = performance.now();
  const response = await call("GET", "/api/tasks");
  await requireStatus(response, 200, "list tasks");
  const result = await response.json();
  if (!Array.isArray(result.items)) {
    throw new Error("task-list response did not contain an items array");
  }
  return { elapsedMs: performance.now() - startedAt, itemCount: result.items.length };
};

const summarize = (samples) => {
  const sorted = [...samples].sort((a, b) => a - b);
  const percentile = (fraction) => sorted[Math.ceil(sorted.length * fraction) - 1];
  return {
    sampleCount: sorted.length,
    p50Ms: Number(percentile(0.5).toFixed(2)),
    p95Ms: Number(percentile(0.95).toFixed(2)),
    maxMs: Number(sorted.at(-1).toFixed(2)),
    samplesMs: samples.map((sample) => Number(sample.toFixed(2))),
  };
};

const cleanup = async () => {
  if (!sessionCookie) return;
  const response = await call("GET", `/api/tasks?search=${encodeURIComponent(runMarker)}`);
  await requireStatus(response, 200, "find performance test tasks for cleanup");
  const result = await response.json();
  const taskIds = new Set([
    ...createdTaskIds,
    ...result.items
      .filter((task) => task.title.startsWith(runMarker))
      .map((task) => task.taskId),
  ]);
  for (const taskId of taskIds) {
    const deletion = await call("DELETE", `/api/tasks/${taskId}`);
    if (deletion.status !== 204 && deletion.status !== 404) {
      throw new Error(`cleanup failed for performance task ${taskId}: HTTP ${deletion.status}`);
    }
  }
};

let report;
try {
  await login();

  for (let index = 0; index < warmupCount; index += 1) {
    await measureTaskList();
  }
  for (let index = 0; index < warmupCount; index += 1) {
    const taskId = await createTask(`${runMarker}-warmup-${index}`);
    const deletion = await call("DELETE", `/api/tasks/${taskId}`);
    await requireStatus(deletion, 204, "delete warm-up task");
    createdTaskIds.delete(taskId);
  }

  const registrationSamples = [];
  for (let index = 0; index < sampleCount; index += 1) {
    registrationSamples.push(
      await measureTaskRegistration(`${runMarker}-create-${index}`),
    );
  }

  const listSamples = [];
  let observedTaskCount = 0;
  for (let index = 0; index < sampleCount; index += 1) {
    const sample = await measureTaskList();
    listSamples.push(sample.elapsedMs);
    observedTaskCount = sample.itemCount;
  }

  report = {
    profile: {
      baseUrl,
      runMarker,
      warmupRequestsPerEndpoint: warmupCount,
      samplesPerEndpoint: sampleCount,
      concurrency: 1,
      listItemCount: observedTaskCount,
      taskRegistrationIncludesQueueEnqueue: true,
    },
    endpoints: {
      "GET /api/tasks": summarize(listSamples),
      "POST /api/tasks": summarize(registrationSamples),
    },
  };
} finally {
  await cleanup();
}

console.log(JSON.stringify(report, null, 2));
