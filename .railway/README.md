# Railway API deployment

The named partial in [railway.ts](railway.ts) manages the hosted Mead Corner API only. Railway retains service variables. Postgres, its volume and the backup service are outside this partial. A fork should run locally or use its own project, repository, domains and credentials.

## Release process

The desired watch list includes `apps/api/`, shared brewing measurements and package manifest, root package and pnpm configuration, lockfile and dependency patches. Confirm the live list after applying a plan. Lockfile changes for another workspace may also trigger an API build. The service runs Drizzle migrations before the new container starts. Keep migrations compatible with the previously deployed API. A code rollback does not undo database changes.

Changes to this TypeScript file need a separate Railway plan and apply. Git pushes alone do not apply infrastructure. For a migration between configuration formats, apply and verify equivalent settings before removing the old configuration.

1. Work from a reviewed, trusted checkout with the locked dependencies installed. Use a Railway login scoped to the intended project. An inherited project token can select another project. Verify the project, production environment and service before proceeding.
2. Run `railway config plan --project journal-sandbox --environment production`. Verify the plan lists only the intended API settings and leaves variables unmanaged. Stop for database, volume, service deletion or unrelated changes.
3. Run `railway config apply --project journal-sandbox --environment production` and compare the preview again before confirming. Keep plan artifacts outside the repo.
4. Repeat the plan. Expect no differences. Check the deployment commit and pre-deploy logs for one successful migration step, then confirm the API is healthy.
5. To reverse a settings change, plan and apply the last known good TypeScript configuration. Keep the migration hook in place. If a deployment fails, check the previous deployment and database state before retrying.

## Verification

After a configuration migration, check `railway config migrate status` and the deployed service manifest. The API must have a single pre-deploy command even when no legacy file exists. A successful plan alone does not verify that the new deployment ran. Confirm the deployment SHA matches main and check the public units endpoint for a successful database-backed response.
