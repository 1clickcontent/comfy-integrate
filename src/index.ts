import { Hono } from "hono";
import { config } from "./config/env";
import { runpodRoute } from "./routes/runpod";
import { logger } from "hono/logger";

const app = new Hono();

app.use("*", logger());

app.get("/", (c) => {
  return c.json({
    message: "Runpod ComfyUI testing service",
    endpoints: {
      run: "/runpod/run",
      runsync: "/runpod/runsync",
      status: "/runpod/status/:jobId",
      stream: "/runpod/stream/:jobId",
      cancel: "/runpod/cancel/:jobId",
      retry: "/runpod/retry/:jobId",
      purgeQueue: "/runpod/purge-queue",
      health: "/runpod/health",
    },
  });
});

app.route("/runpod", runpodRoute);

Bun.serve({
  port: config.server.port,
  fetch: app.fetch,
});

console.info(
  `💡 Runpod tester berjalan di http://localhost:${config.server.port}`
);

