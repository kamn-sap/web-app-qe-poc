import { randomUUID } from "node:crypto";

const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3000";
const username = process.env.SEED_USERNAME ?? "demo";
const password = process.env.SEED_PASSWORD ?? "demo-password";
const expectEmulatorUnavailable = process.env.EXPECT_EMULATOR_UNAVAILABLE === "1";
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

const waitForEventStatus = async (expected) => {
  const deadline = Date.now() + 30_000;
  let lastStatus = "unavailable";
  while (Date.now() < deadline) {
    const response = await call("GET", `/api/tasks/${taskId}/events`);
    await expectStatus(response, 200, "get event status");
    lastStatus = (await response.json()).status;
    if (lastStatus === expected) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(
    `event status did not reach ${expected} within 30 seconds; last status: ${lastStatus}`,
  );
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
  const expectedEventStatus = expectEmulatorUnavailable ? "failed" : "processed";
  if (!["pending", expectedEventStatus].includes(task.eventStatus)) {
    throw new Error(`expected event status pending or ${expectedEventStatus}, got ${task.eventStatus}`);
  }
  await waitForEventStatus(expectedEventStatus);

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

  const form = new FormData();
  const attachmentContent = Buffer.from([0, 1, 2, 127, 128, 255]);
  form.append(
    "file",
    new Blob([attachmentContent], { type: "application/octet-stream" }),
    "smoke.bin",
  );
  const attachmentResponse = await call("POST", `/api/tasks/${taskId}/attachments`, form);
  if (expectEmulatorUnavailable) {
    await expectStatus(attachmentResponse, 503, "attachment with stopped AWS Emulator");
    const taskAfterFailure = await call("GET", `/api/tasks/${taskId}`);
    await expectStatus(taskAfterFailure, 200, "get task after S3 failure");
    if ((await taskAfterFailure.json()).attachments.length !== 0) {
      throw new Error("failed S3 upload created attachment metadata");
    }
  } else {
    await expectStatus(attachmentResponse, 201, "upload attachment");
    const attachment = await attachmentResponse.json();
    const downloaded = await call(
      "GET",
      `/api/tasks/${taskId}/attachments/${attachment.attachmentId}/content`,
    );
    await expectStatus(downloaded, 200, "download attachment");
    const downloadedBytes = Buffer.from(await downloaded.arrayBuffer());
    if (!downloadedBytes.equals(attachmentContent)) {
      throw new Error("downloaded attachment content differs from uploaded bytes");
    }
    if (!downloaded.headers.get("content-type")?.startsWith("application/octet-stream")) {
      throw new Error("downloaded attachment content type did not match");
    }

    await expectStatus(
      await call(
        "DELETE",
        `/api/tasks/${taskId}/attachments/${attachment.attachmentId}/content`,
      ),
      204,
      "delete attachment",
    );
    await expectStatus(
      await call(
        "GET",
        `/api/tasks/${taskId}/attachments/${attachment.attachmentId}/content`,
      ),
      404,
      "get deleted attachment",
    );
  }

  await expectStatus(await call("DELETE", `/api/tasks/${taskId}`), 204, "delete task");
  taskId = undefined;
  await expectStatus(await call("GET", `/api/tasks/${task.taskId}`), 404, "get deleted task");
  await expectStatus(await call("POST", "/api/auth/logout"), 204, "logout");
  sessionCookie = undefined;
  await expectStatus(await call("GET", "/api/auth/me"), 401, "request after logout");

  console.info(
    `PASS: login, validation, task CRUD, search, event ${expectedEventStatus}, S3 ${expectEmulatorUnavailable ? "failure" : "upload/download/delete"}, and logout`,
  );
} finally {
  if (taskId && sessionCookie) {
    await call("DELETE", `/api/tasks/${taskId}`);
  }
}
