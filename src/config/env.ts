type Config = {
  runpod: {
    apiKey: string;
    endpointId: string;
    baseUrl: string;
  };
  server: {
    port: number;
  };
};

const REQUIRED_VARS = ["RUNPOD_API_KEY"] as const;

for (const key of REQUIRED_VARS) {
  if (!Bun.env[key]) {
    throw new Error(`Environment variable ${key} is required`);
  }
}

const endpointId =
  Bun.env.RUNPOD_ENDPOINT_ID && Bun.env.RUNPOD_ENDPOINT_ID.length > 0
    ? Bun.env.RUNPOD_ENDPOINT_ID
    : "ns0kzuko048dbt";

export const config: Config = {
  runpod: {
    apiKey: Bun.env.RUNPOD_API_KEY!,
    endpointId,
    baseUrl: `https://api.runpod.ai/v2/${endpointId}`,
  },
  server: {
    port: Bun.env.PORT ? Number(Bun.env.PORT) : 3000,
  },
};

