import { randomUUID } from "node:crypto";

const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3000";
const username = process.env.SEED_USERNAME ?? "demo";
const password = process.env.SEED_PASSWORD ?? "demo-password";
let sessionCookie;
let taskId;

const waitForBackend = async () => {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      // Startup can race the smoke command; retry until the bounded deadline.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Backend readiness polling timed out after 30 seconds");
};

const call = async (method, path, body, headers = {}) => {
  const requestHeaders = new Headers(headers);
  if (sessionCookie) requestHeaders.set("Cookie", sessionCookie);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: requestHeaders,
    ...(body === undefined ? {} : { body }),
  });
  return response;
};

const expectStatus = async (response, expected, name) => {
  if (response.status !== expected) {
    const details = await response.text();
    throw new Error(`${name}: expected ${expected}, received ${response.status}: ${details}`);
  }
};

try {
  await waitForBackend();

  const login = await call(
    "POST",
    "/api/auth/login",
    JSON.stringify({ username, password }),
    { "Content-Type": "application/json" },
  );
  await expectStatus(login, 204, "login");
  const setCookie = login.headers.get("set-cookie");
  if (!setCookie) throw new Error("login did not set an authentication cookie");
  sessionCookie = setCookie.split(";", 1)[0];

  await expectStatus(await call("GET", "/api/auth/me"), 200, "current user");
  await expectStatus(
    await call("POST", "/api/tasks", JSON.stringify({ title: "   " }), {
      "Content-Type": "application/json",
    }),
    400,
    "empty title validation",
  );

  const created = await call(
    "POST",
    "/api/tasks",
    JSON.stringify({
      title: `Phase1 smoke ${randomUUID()}`,
      description: "searchable smoke note",
    }),
    { "Content-Type": "application/json" },
  );
  await expectStatus(created, 201, "create task");
  const task = await created.json();
  taskId = task.taskId;
  if (task.eventStatus !== "failed") {
    throw new Error(`expected explicit failed event state without SQS, got ${task.eventStatus}`);
  }

  const search = await call("GET", "/api/tasks?search=SMOKE");
  await expectStatus(search, 200, "search tasks");
  const searchBody = await search.json();
  if (!searchBody.items.some((item) => item.taskId === taskId)) {
    throw new Error("case-insensitive task search did not return the created task");
  }

  const updated = await call(
    "PATCH",
    `/api/tasks/${taskId}`,
    JSON.stringify({ title: "Updated smoke task" }),
    { "Content-Type": "application/json" },
  );
  await expectStatus(updated, 200, "update task");
  await expectStatus(await call("GET", `/api/tasks/${taskId}`), 200, "get task");

  const status = await call("GET", `/api/tasks/${taskId}/events`);
  await expectStatus(status, 200, "get event status");
  if ((await status.json()).status !== "failed") {
    throw new Error("event status did not expose the missing SQS dependency");
  }

  const form = new FormData();
  form.append("file", new Blob(["smoke attachment"]), "smoke.txt");
  const attachment = await call("POST", `/api/tasks/${taskId}/attachments`, form);
  await expectStatus(attachment, 503, "attachment without configured S3");

  await expectStatus(await call("DELETE", `/api/tasks/${taskId}`), 204, "delete task");
  taskId = undefined;
  await expectStatus(await call("GET", `/api/tasks/${task.taskId}`), 404, "get deleted task");
  await expectStatus(await call("POST", "/api/auth/logout"), 204, "logout");
  sessionCookie = undefined;
  await expectStatus(await call("GET", "/api/auth/me"), 401, "request after logout");

  console.info(
    "PASS: login, validation, task CRUD, search, event failure state, S3 failure, and logout",
  );
} finally {
  if (taskId && sessionCookie) {
    await call("DELETE", `/api/tasks/${taskId}`);
  }
}
