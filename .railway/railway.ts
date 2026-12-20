import { defineRailway, github, project, service } from "railway/iac";

// Only the API belongs to this partial. Postgres and backups stay independent.
export const partial = "mead-corner-api";

export default defineRailway((ctx) => {
  const api = service("mead-corner-api", {
    source: github("connor-wayne-mcelroy/meadcorner.com", {
      branch: "main",
      checkSuites: false,
    }),
    build: {
      buildCommand: "pnpm --filter @meadcorner/api build",
      buildEnvironment: "V3",
      builder: "RAILPACK",
      watchPatterns: [
        "/apps/api/**", "/infra/prepare.mjs", "/packages/brewing/measurements.ts", "/packages/brewing/package.json",
        "/package.json", "/pnpm-lock.yaml", "/pnpm-workspace.yaml", "/patches/**",
      ],
    },
    start: "pnpm --filter @meadcorner/api start",
    preDeploy: "pnpm --filter @meadcorner/api migrate",
    replicas: { "us-west2": 1 },
    ...(ctx.isEnvironment("production") ? { domains: [{ domain: "mcp.meadcorner.com", port: 3000 }] } : {}),
  });

  return project("mead-corner", {
    variables: { managed: false },
    resources: [api],
  });
});
