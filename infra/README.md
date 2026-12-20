# Production reference for operators

A clone defaults to independent builds. Official provider identifiers are public so operators can audit them. Change them before connecting a fork to any provider. Store credentials, signing keys and artwork stay outside Git.

The repository describes how to build, test and run the app. The operator decides **which repository, branch and people may deploy it** in each provider. A clone should work with [the local sandbox](../README.md#develop-locally) and no cloud login. An independent deployment uses [its own Firebase project and database](../SELF_HOSTING.md).

## Release paths

| Event | What runs | What grants access |
| --- | --- | --- |
| Local development | Docker, temporary PostgreSQL, Auth and Storage emulators | Local machine only |
| Outside pull request | GitHub-hosted tests, synthetic credentials and disposable data | Read-only workflow token. No provider login or deployment approval |
| Reviewed change to main | Vercel builds the site. Railway builds the API on watched changes and runs migrations before startup | Provider Git integrations and branch settings |
| Native changes on main | The Expo workflow can publish updates or build and submit iOS and Android binaries | Expo project membership, Git integration, signing and store permissions |
| Storage policy or Railway infrastructure change | An operator reviews and applies a separate change | Explicit Firebase project or Railway project and environment |

The web and native clients sign in with Firebase and use ID tokens for API calls. Only the API talks to PostgreSQL. Clients upload directly to Storage under the signed-in user. Keep the client project, Storage bucket, API token verifier and upload checks aligned within each environment. The official API also handles webhooks and MCP requests.

## What belongs where

| Service | Review in Git | Configure with the operator account |
| --- | --- | --- |
| GitHub | [Checks and post-merge verification](../.github/workflows), [expected deployment identities](official.json) | Visibility, rulesets, allowed Actions, runner access, app installations and writer permissions |
| Vercel | [Routing, CSP and headers](../apps/web/vercel.json), web build and tests | Git link, main branch, Vite root `apps/web`, domains, fork protection, preview authentication and environment values |
| Railway | [API service definition](../.railway/railway.ts), [migrations](../apps/api/drizzle) and build scripts | Linked project, GitHub access, variables, private networking, databases, volumes, backup retention and recovery |
| Firebase | [Storage rules](../storage.rules), [CLI configuration](../firebase.json), [emulator settings](../sandbox/firebase.json) | Projects, IAM, Auth providers, authorized domains, bucket policies and service credentials |
| Expo and stores | [Native app identity](../apps/native/app.json), [runtime routing](../apps/native/runtime.ts) | Project and repository link, channel mappings, credentials, signing keys and store roles |

The Railway partial owns just the API service. Keep data resources independent so a Git source change cannot propose replacing the database. Changes to the partial need a separate [plan and apply](../.railway/README.md). Keep plans and state private. Do not introduce a second provisioning tool for a resource already managed by this partial.

Browser and mobile settings prefixed with `VITE_` or `EXPO_PUBLIC_` are visible to users. Firebase client configuration and app IDs identify resources. Keep server credentials, database passwords, signing material and provider tokens out of client builds, Git, PR workflows and logs. Treat preview builds as untrusted even if visitors must sign in. [Vercel fork protection](https://vercel.com/docs/project-configuration/security-settings) and [GitHub workflow permissions](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) are separate controls.

## Before merging

Run these from the root with Node 22 or later and a local main tracking ref.

```sh
pnpm infra:check
pnpm release:impact
```

The first command runs offline repository tests. The second compares committed HEAD with `origin/main` by default. Supply a different base revision as an argument if needed. The dependency job shows the equivalent summary for a proposed merge. This is a review aid. It cannot predict every transitive dependency or provider setting.

- Review the latest diff, especially changes to the checks themselves. Require `contribution-tests`, `dependencies` and `gitleaks` from GitHub Actions on main. Keep one writer until an approval policy for additional writers is in place.
- Check migrations against both the current and previous API. Verify a recent backup and an actual restore before irreversible changes. A rollback of the API does not reverse a database migration.
- Shared brewing code and dependency changes may affect native clients without matching the `apps/native/**` trigger. Review whether a mobile release is needed. Changes under that trigger can reach the stores automatically. [Expo documents workflow triggers and skip markers](https://docs.expo.dev/eas/workflows/syntax/). A skip marker is not an access control.
- Test Storage policy with the sandbox. The root checkout has no tracked Firebase project selection. Check the project ID explicitly even if the operator has a local alias. The [Firebase CLI](https://firebase.google.com/docs/cli/) accepts `--project`. Use `firebase deploy --only storage --project YOUR_PROJECT_ID --dry-run` before an authorized deployment.

## Official builds

Use disposable checkouts. The release preparation script rewrites example text and colors in the build workspace. It verifies the digest of each private artwork bundle before writing a fixed set of images. Never commit the resulting files. Forks must use their own artwork, project IDs and domains.

- Vercel production on main uses VITE_OFFICIAL=1 and MC_ARTWORK_TOKEN. Preview builds have neither. Keep the system Git variables enabled.
- Railway builds the API with the service name and environment supplied by Railway. The service runs migrations before startup. Only the API is managed by the Railway partial.
- EAS production uses EXPO_PUBLIC_SANDBOX=0, the MC_ARTWORK_FILE and GOOGLE_SERVICES_JSON file variables, and hosted public client settings. The production workflow can submit binaries or publish updates. Do not connect untrusted branches or forks to this project.

## Operator checks

Run only on trusted code with the correct accounts selected. Keep the Vercel responses in the pipes. The checks print no environment values. Never expose operator credentials to contributor jobs.

```sh
node .github/scripts/check-contributor-access.mjs --public
vercel api /v9/projects/mead-corner | node .github/scripts/check-hosting.mjs --project
vercel api /v10/projects/mead-corner/env | node .github/scripts/check-hosting.mjs
railway config plan --project mead-corner --environment production --detailed-exit-code
```

The GitHub audit defaults to a private repository. After an approved visibility change, run it with `--public` to require approval of every external workflow run while retaining the sole-writer and required-check policy. Verify an outside fork separately. Vercel checks cover project settings and metadata. Separately verify that preview endpoints, datasets and Firebase projects are isolated from production. Railway plan exit code 2 means a change is pending. Review the diff privately.

After a merge, [Verify main](../.github/scripts/verify-main.mjs) checks the exact commit for a merged PR and inspects individual GitHub statuses. Railway staging and production share a status name. Only the expected production service and environment qualify for API changes. For an unrelated diff, an explicit skip from that service is acceptable. The check also probes the website headers and production units endpoint. It runs after deployment starts and cannot block it. A failure calls for investigation before another release.

### Expo preview and development

The local clients use synthetic settings. Production client settings belong only in the Expo production environment. In `apps/native`, verify the intended project with `eas project:info`. Run the following for both `preview` and `development`, substituting the same name on both sides of each pipe. The check expects an empty environment and rejects unknown output. Keep the pipes intact.

```sh
eas env:list preview --scope project --format short | node ../../.github/scripts/check-expo-env.mjs preview
eas env:list preview --scope account --format short | node ../../.github/scripts/check-expo-env.mjs preview
```

## Before changing the source repository

1. Prepare a reviewed snapshot in isolation. Keep the production integrations disconnected. Use a synthetic environment to test initialization, outside PRs, shared package changes, migrations, recovery and provider permissions.
2. Verify the integration identities in [official.json](official.json), the repository guard in [Verify main](../.github/workflows/verify-main.yml), and the Git source in [Railway](../.railway/railway.ts) together. These identifiers confer no authority. Recreate branch protections before connecting a deployment provider.
3. Confirm that previews cannot reach customer data, issue updates or submit builds. Recheck Expo project and account scopes. Check the Android Firebase file, notifications, update URL and channel mappings in actual native builds. Offline JavaScript exports cover only the JavaScript layer.
4. Rehearse each provider connection in staging. Preserve the existing production service, domains, database, Firebase users and store app identities. Record the last good commits and original source settings. Only one repository should be able to trigger production at a time.
5. At an approved cutover, pause releases, switch integrations individually and verify the deployed revisions and customer paths. On failure, pause new triggers before reconnecting the original source. Check data compatibility first. Keep the historical repository private.
