import type { FullConfig } from "@playwright/test";

const delay = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const globalSetup = async (config: FullConfig): Promise<void> => {
  const baseURL = config.projects[0]?.use.baseURL;
  if (typeof baseURL !== "string") {
    throw new Error("Playwright baseURL is required to check frontend readiness");
  }

  const deadline = Date.now() + 60_000;
  let lastObservation = "no response";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseURL);
      lastObservation = `HTTP ${response.status}`;
      if (response.ok) return;
    } catch (error) {
      lastObservation = error instanceof Error ? error.message : String(error);
    }
    await delay(500);
  }

  throw new Error(`Frontend readiness timed out after 60 seconds; last observation: ${lastObservation}`);
};

export default globalSetup;
