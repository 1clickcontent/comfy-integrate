import { config } from "../config/env";
import { getWorkflow } from "../config/workflows";

type Dictionary = Record<string, unknown>;

export type RunOptions = {
  input?: Dictionary;
  webhook?: string;
  policy?: Dictionary;
  s3Config?: Dictionary;
};

type JobRequest = {
  input: Dictionary;
  webhook?: string;
  policy?: Dictionary;
  s3Config?: Dictionary;
};

export class RunpodError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: string
  ) {
    super(message);
    this.name = "RunpodError";
  }
}

async function buildJobRequest(options: RunOptions = {}): Promise<JobRequest> {
  const { input, webhook, policy, s3Config } = options;

  const requestInput: Dictionary = {
    ...(input ?? {}),
  };

  if (!("workflow" in requestInput)) {
    requestInput.workflow = await getWorkflow("api");

    console.info("[Runpod] Injected workflow payload", {
      hasInputOverride: Boolean(input && "workflow" in input),
      variant: "api",
    });
  }

  const request: JobRequest = {
    input: requestInput,
  };

  if (webhook) {
    request.webhook = webhook;
  }
  if (policy) {
    request.policy = policy;
  }
  if (s3Config) {
    request.s3Config = s3Config;
  }

  return request;
}

function buildHeaders(extra?: RequestInit["headers"]): Headers {
  const headers = new Headers({
    Authorization: `Bearer ${config.runpod.apiKey}`,
    "Content-Type": "application/json",
  });

  if (extra) {
    if (extra instanceof Headers) {
      extra.forEach((value, key) => headers.set(key, value));
    } else if (Array.isArray(extra)) {
      (extra as Array<[string, string]>).forEach(([key, value]) =>
        headers.set(key, value)
      );
    } else {
      Object.entries(extra as Record<string, string>).forEach(([key, value]) => {
        if (typeof value === "string") {
          headers.set(key, value);
        }
      });
    }
  }

  return headers;
}

async function fetchJson<T>(
  path: string,
  init: RequestInit
): Promise<T | Record<string, never>> {
  const method = init.method ?? "GET";
  let bodySummary: unknown;

  if (typeof init.body === "string") {
    bodySummary = summarizeRequestBody(init.body);
  }

  console.info("[Runpod] → request", {
    method,
    path,
    body: bodySummary,
  });

  const response = await fetch(`${config.runpod.baseUrl}${path}`, {
    ...init,
    headers: buildHeaders(init.headers),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new RunpodError(
      `Runpod request failed: ${response.status} ${response.statusText}`,
      response.status,
      body
    );
  }

  const contentType = response.headers.get("content-type");
  console.info("[Runpod] ← response", {
    method,
    path,
    status: response.status,
    ok: response.ok,
    contentType,
  });

  if (contentType && contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return {} as Record<string, never>;
}

function summarizeRequestBody(body: string) {
  try {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      return { type: typeof parsed };
    }

    const input = parsed.input as Record<string, unknown> | undefined;

    return {
      hasInput: Boolean(input),
      inputKeys: input ? Object.keys(input) : undefined,
      workflowInfo: summarizeWorkflow(input?.workflow),
      hasWebhook: Boolean(parsed.webhook),
      hasPolicy: Boolean(parsed.policy),
      hasS3Config: Boolean(parsed.s3Config),
    };
  } catch {
    return { rawLength: body.length };
  }
}

function summarizeWorkflow(workflow: unknown) {
  if (!workflow || typeof workflow !== "object") {
    return undefined;
  }

  const value = workflow as Record<string, unknown>;
  return {
    keys: Object.keys(value).slice(0, 5),
    nodeCount:
      Array.isArray(value.nodes) && value.nodes.length
        ? value.nodes.length
        : undefined,
    hasId: typeof value.id === "string",
  };
}

export async function runJob(options?: RunOptions) {
  return fetchJson("/run", {
    method: "POST",
    body: JSON.stringify(await buildJobRequest(options)),
  });
}

export async function runJobSync(options?: RunOptions) {
  return fetchJson("/runsync", {
    method: "POST",
    body: JSON.stringify(await buildJobRequest(options)),
  });
}

export async function getJobStatus<T = Dictionary>(jobId: string) {
  return fetchJson<T>(`/status/${jobId}`, {
    method: "GET",
  });
}

export async function streamJob(jobId: string): Promise<Response> {
  const response = await fetch(`${config.runpod.baseUrl}/stream/${jobId}`, {
    headers: buildHeaders(),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new RunpodError(
      `Runpod stream failed: ${response.status} ${response.statusText}`,
      response.status,
      body
    );
  }

  return response;
}

export async function cancelJob(jobId: string) {
  return fetchJson("/cancel", {
    method: "POST",
    body: JSON.stringify({ jobId }),
  });
}

export async function retryJob(jobId: string) {
  return fetchJson("/retry", {
    method: "POST",
    body: JSON.stringify({ jobId }),
  });
}

export async function purgeQueue() {
  return fetchJson("/purge-queue", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function getHealth<T = Dictionary>() {
  return fetchJson<T>("/health", {
    method: "GET",
  });
}

