import { defineRailway, github, project, service } from "railway/iac";

// Only the API belongs to this partial. Postgres and backups stay independent.
export const partial = "journal-sandbox-api";

export default defineRailway(() => {
  const api = service("journal-sandbox-api", {
    source: github("connor-wayne-mcelroy/meadcorner.com", {
      branch: "main",
      checkSuites: false,
    }),
    build: {
      buildCommand: "pnpm --filter @meadcorner/api build",
      buildEnvironment: "V3",
      builder: "RAILPACK",
      watchPatterns: [
        "/apps/api/**", "/packages/brewing/measurements.ts", "/packages/brewing/package.json",
        "/package.json", "/pnpm-lock.yaml", "/pnpm-workspace.yaml", "/patches/**",
      ],
    },
    start: "pnpm --filter @meadcorner/api start",
    preDeploy: "pnpm --filter @meadcorner/api migrate",
    replicas: { "us-west2": 1 },
    domains: [{ domain: "mcp.journal.example.test", port: 3000 }],
  });

  return project("journal-sandbox", {
    variables: { managed: false },
    resources: [api],
  });
});
