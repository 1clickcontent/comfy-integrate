import { Hono } from "hono";
import {
  cancelJob,
  getHealth,
  getJobStatus,
  purgeQueue,
  retryJob,
  runJob,
  runJobSync,
  streamJob,
} from "../lib/runpodClient";
import type { RunOptions } from "../lib/runpodClient";

type RunRequestBody = RunOptions & {
  passthrough?: boolean;
};

const logRoute = (
  action: string,
  details: Record<string, unknown> = {}
) => {
  console.info(`[RunpodRoute] ${action}`, details);
};

function parseRunPayload(body: unknown): RunOptions {
  if (!body || typeof body !== "object") {
    return {};
  }
  const { input, webhook, policy, s3Config } = body as RunRequestBody;

  const payload: RunOptions = {};

  if (input && typeof input === "object") {
    payload.input = input as Record<string, unknown>;
  }
  if (webhook && typeof webhook === "string") {
    payload.webhook = webhook;
  }
  if (policy && typeof policy === "object") {
    payload.policy = policy as Record<string, unknown>;
  }
  if (s3Config && typeof s3Config === "object") {
    payload.s3Config = s3Config as Record<string, unknown>;
  }

  return payload;
}

export const runpodRoute = new Hono();

runpodRoute.post("/run", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const payload = parseRunPayload(body);
  logRoute("POST /run", {
    hasInput: Boolean(payload.input),
    hasWebhook: Boolean(payload.webhook),
    hasPolicy: Boolean(payload.policy),
    hasS3Config: Boolean(payload.s3Config),
  });
  const result = await runJob(payload);
  return c.json(result);
});

runpodRoute.post("/runsync", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const payload = parseRunPayload(body);
  logRoute("POST /runsync", {
    hasInput: Boolean(payload.input),
    hasWebhook: Boolean(payload.webhook),
    hasPolicy: Boolean(payload.policy),
    hasS3Config: Boolean(payload.s3Config),
  });
  const result = await runJobSync(payload);
  return c.json(result);
});

runpodRoute.get("/status/:jobId", async (c) => {
  const { jobId } = c.req.param();
  logRoute("GET /status", { jobId });
  const result = await getJobStatus(jobId);
  return c.json(result);
});

runpodRoute.get("/stream/:jobId", async (c) => {
  const { jobId } = c.req.param();
  logRoute("GET /stream", { jobId });
  const response = await streamJob(jobId);
  return new Response(response.body, {
    headers: response.headers,
    status: response.status,
    statusText: response.statusText,
  });
});

runpodRoute.post("/cancel/:jobId", async (c) => {
  const { jobId } = c.req.param();
  logRoute("POST /cancel", { jobId });
  const result = await cancelJob(jobId);
  return c.json(result);
});

runpodRoute.post("/retry/:jobId", async (c) => {
  const { jobId } = c.req.param();
  logRoute("POST /retry", { jobId });
  const result = await retryJob(jobId);
  return c.json(result);
});

runpodRoute.post("/purge-queue", async (c) => {
  logRoute("POST /purge-queue");
  const result = await purgeQueue();
  return c.json(result);
});

runpodRoute.get("/health", async (c) => {
  logRoute("GET /health");
  const result = await getHealth();
  return c.json(result);
});

