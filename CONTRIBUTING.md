# Contributing to Mead Corner

Start with [local development](README.md#develop-locally) in a disposable checkout. Use the synthetic accounts and emulator services. Never copy hosted settings, logs, signing material, database snapshots or real user files into the sandbox. Vercel Development intentionally omits the hosted Firebase and API defaults.

## Your first change

1. Create a branch from the latest main in your fork. Run `pnpm dev` at the repository root.
2. Sign in as Alex, then open a private window as Sam to compare separate accounts. Make a small change and verify the result.
3. Run the relevant checks below. Open a pull request against the official main branch. Include the behavior you changed, how you tested it and screenshots with synthetic data for UI changes.
4. A maintainer reviews and merges changes. You do not need deployment access or store credentials.

After installing workspace dependencies, run these commands from the repository root as applicable.

```sh
pnpm --filter @meadcorner/web exec vitest run
pnpm --filter @meadcorner/native exec jest --runInBand
pnpm --filter @meadcorner/api exec vitest run
```

API database tests skip without `TEST_DATABASE_URL`. They truncate tables. Only use an isolated, disposable test database. The sandbox workflow creates one in CI.

## Before opening a pull request

1. Keep the change focused. Include a regression test for changed access rules, billing decisions or data handling. Use two synthetic accounts when testing account boundaries.
2. Run `node --test .github/scripts/*.test.mjs` with Node 22 or later. For sandbox changes run the access and recovery checks in the README. Record what you ran and any tests you skipped.
3. Review the entire commit range for sensitive files and personal information. Report security issues through [SECURITY.md](SECURITY.md). Do not attach raw reports or provider screenshots.
4. Explain any new permissions, external services, costs or data retention. Include rollback steps for migrations and configuration changes.

## Maintainer checks

The contribution workflow runs the full web and native suites, API tests against disposable PostgreSQL, and the compiled sandbox access and recovery checks. The `contribution-tests` job aggregates them. A failed, cancelled or skipped suite cannot pass that job. The official repository requires `contribution-tests`, `gitleaks` and `dependencies` on main.

The owner currently reviews and merges contributions. Only the owner has write access. GitHub does not require a second reviewer for the owner's own PRs. Revisit the review policy before adding a writer. Review the latest diff, especially edits to workflows, scripts and deployment configuration, before approving a run or merging.

Review workflow changes, Docker build contexts, dependency patches and install scripts before running external contributions. Use disposable runners without secrets. Keep production deployments restricted to reviewed main changes. Do not authorize a fork to access hosted preview settings. A passing scan cannot replace review of changes to the scan itself.

After changing hosting settings, run the following from a trusted checkout with the Vercel CLI authenticated to the correct team. Substitute your project name. Keep the pipe intact and avoid shell tracing or saving raw responses.

```sh
vercel api /v10/projects/PROJECT_NAME/env | node .github/scripts/check-hosting.mjs
```

This checks target metadata only. Separately confirm that preview uses isolated services and that branch overrides are intentional. Run the check again after restoring configuration. Existing local environment files need separate review.

For the legacy glob advisory, use a checkout path without braces and explicit file allowlists for packaging. Never rely on glob ignore rules to keep credentials out of artifacts. Revisit the exception when React Native, Jest or their transitive dependencies change.

## Refreshing sandbox dependencies

The disposable sandbox and its API test job use multi-platform image digests. Review upstream fixes when updating dependencies. Use `docker buildx imagetools inspect IMAGE:TAG` against the official image and verify support for both Linux amd64 and arm64. Update the top-level digest wherever the tag appears in the sandbox Dockerfiles, Compose configuration and sandbox workflow. Run the full sandbox checks before merging. Digest pins require deliberate updates to pick up security fixes.

The dependency workflow checks the resolved workspace graph as well as the advisory report. Run `pnpm -r list glob --lockfile-only --depth Infinity --json | node .github/scripts/check-glob.mjs` to reproduce the legacy caller check. Investigate changes in the native callers before updating the list. Remove callers when their dependency is upgraded.

## Licensing contributions

Submit only work you have authority to contribute. Unless explicitly stated otherwise, contributions intentionally submitted for inclusion are offered under [Apache 2.0, section 5](LICENSE). Identify any third-party code, text, data or artwork and provide the source, license and required credits in your pull request. Raise incompatible or unclear terms before submitting the material. Keep official brand files and private permission records out of commits. See [sources and permissions](PROVENANCE.md) and [brand guidelines](BRANDING.md).
