export type WorkflowVariant = "ui" | "api";

const WORKFLOW_FILES: Record<WorkflowVariant, string> = {
  ui: "../../workflows/NewComfyUIWorkflow.json",
  api: "../../workflows/NewComfyUIWorkflowAPI.json",
};

type WorkflowCache = Partial<Record<WorkflowVariant, unknown>>;

const cache: WorkflowCache = {};

async function readWorkflowFile(variant: WorkflowVariant): Promise<unknown> {
  const filePath = WORKFLOW_FILES[variant];
  const file = Bun.file(new URL(filePath, import.meta.url));
  const content = await file.text();
  return JSON.parse(content);
}

export async function getWorkflow(
  variant: WorkflowVariant
): Promise<unknown> {
  if (!cache[variant]) {
    cache[variant] = await readWorkflowFile(variant);
  }
  return structuredClone(cache[variant]!);
}

export async function getCombinedWorkflows(): Promise<{
  workflow: unknown;
  workflow_api: unknown;
}> {
  const [workflow, workflow_api] = await Promise.all([
    getWorkflow("ui"),
    getWorkflow("api"),
  ]);

  return { workflow, workflow_api };
}

