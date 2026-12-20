# Mead Corner

Mead Corner is a free mead-making journal. Track batches and gravity readings, plan additions, print bottle labels and link bottles to batches with QR codes.

[Develop locally](#develop-locally) · [Run your own instance](SELF_HOSTING.md) · [Contribute](CONTRIBUTING.md) · [Report a vulnerability](SECURITY.md)

Development and self-hosted builds use the neutral display name **Batch Journal**. The official artwork stays separate. See [brand guidelines](BRANDING.md) before publishing your own app.

## Choose a setup

| Goal | Start here | Data |
| --- | --- | --- |
| Edit the website or API | `pnpm dev` | Disposable sample accounts with local Firebase emulators |
| Check the compiled application | [Sandbox checks](#run-the-local-sandbox) | Disposable, including the backup rehearsal |
| Work on iOS or Android | [Native setup](apps/native/README.md) | Development client connected to the local sandbox |
| Keep your own journal on a server | [Independent hosting](SELF_HOSTING.md) | Persistent PostgreSQL and your own Firebase project |

## Develop locally

Install Node.js 22 or newer, pnpm 10.33.0 and Docker with Linux containers and a recent Compose plugin that supports Watch and file inclusion rules. From the repository root, run

```sh
pnpm dev
```

Docker installs the locked dependencies in the image. The first build needs internet access. No environment file or cloud account is needed. Wait for the gateway to start, then visit [local sign-in](http://127.0.0.1:5180/signin). Use **alex@example.test** or **sam@example.test** with **local-only**. Use the numeric address exactly as shown.

| Edit | What happens |
| --- | --- |
| `apps/web/src` | Vite updates the browser for React, TypeScript, CSS and SVG changes. The sandbox supplies its own Firebase client. |
| `apps/api/src` | The API restarts on TypeScript edits. PostgreSQL and the Firebase emulators stay up. |
| `packages/brewing/*.ts` | The API reloads and Vite updates modules used by the web client. |
| Dependencies, migrations, storage rules or sandbox configuration | Stop and restart the sandbox to rebuild with the new inputs. |

Run `node sandbox/check.mjs --dev` in a second terminal to exercise the development stack. For editor support and tests outside Docker, run `pnpm install --frozen-lockfile --ignore-scripts` at the root. See [contributing](CONTRIBUTING.md) for checks and [native setup](apps/native/README.md) for phones and simulators.

**Local data is disposable.** Press Ctrl+C to stop. Run `pnpm dev:down` to remove the containers. Stopping PostgreSQL clears the temporary database. Use synthetic data only. If startup fails, check Docker is running and ports 5180, 9099 and 9199 are free. These two modes use the same ports and Compose project, so run one at a time. Clear local site data after resetting if the browser still has an old login.

## Run the local sandbox

For a compiled build like the one used in CI, use the following command instead of `pnpm dev`.

Use Docker with Linux containers and Docker Compose v2. Start from the repository root in a clean checkout. The first build needs internet access to download images and dependencies. No cloud accounts, API keys, local environment files or production database exports are needed.

```sh
docker compose -f sandbox/compose.yaml up --build --wait --wait-timeout 150
```

Open [the local sign-in page](http://127.0.0.1:5180/signin). Use **alex@example.test** or **sam@example.test** with the password **local-only**. Each has a separate Orchard Blossom batch. Sam also has a sample bottle tag.

Use synthetic data only. Anyone with access to the local ports can use these disposable accounts. Never expose the ports through a tunnel. External links can take you out of the sandbox.

### Verify and reset

Run the following with Node.js 22 or newer while the sandbox is running.

```sh
node sandbox/check.mjs
node sandbox/recovery.mjs
```

The check exercises the local gateway, account verification, separate batch lists, free PDF printing, upload rules and profile ownership. It creates a temporary account, deletes it through the API and checks the database, login token and stored file. It expects the seeded accounts and their sample records to exist.

The recovery rehearsal tests both PostgreSQL custom dumps and gzip-compressed tar backups in memory. Each format restores into a separate disposable database. The drill checks failed dumps, transfers each archive through host memory with SHA-256 checks, rejects partial and altered transfers, and confirms that gzip rejects a truncated copy. It reports elapsed time for each synthetic exercise. It compares row counts and content hashes, sequence state, migrations, constraint and index definitions, and account ownership. It then changes one fixture in the copy to verify that the comparison detects a change before removing the copy. It runs on relevant pull requests and weekly. It never reads a hosted archive or validates production backup retention.

To stop and erase the sandbox, run the command below. Start it again to recreate the fixtures. If you deleted a seeded account, clear site data for 127.0.0.1 or use a fresh private window after resetting.

```sh
docker compose -f sandbox/compose.yaml down
```

### What runs locally

- PostgreSQL uses temporary storage and runs the API migrations. Firebase Auth and Storage use the demo-meadcorner emulators and the repository's Storage rules.
- The web app, API and emulators share a private Docker network with PostgreSQL. Only the gateway publishes ports, all on IPv4 loopback. Port 5180 serves the app and API. Ports 9099 and 9199 serve browser requests for Auth and Storage.
- The sandbox image replaces the web Firebase configuration and HTML entry point. Its build adapts the API's two Storage URL checks to require the local emulator origin. Bucket, path and user ownership checks remain in place. The production sources are unchanged.
- Both accounts have the same access. Email verification in the automated test uses an emulator code. No real emails or payments are sent.
- This environment covers web and API development. See [native sandbox setup](apps/native/README.md) for development clients.

## Repository map

| Directory | Responsibility |
| --- | --- |
| [apps/web](apps/web) | React and Vite browser application, public calculators and shared batches |
| [apps/api](apps/api) | Hono HTTP routes, Firebase token checks, Drizzle schema and PostgreSQL migrations |
| [apps/native](apps/native) | Expo app, mobile user interface and native builds |
| [packages/brewing](packages/brewing) | Shared measurements, brewing calculations and validation |
| [sandbox](sandbox) | Isolated development stack, emulator configuration and recovery checks |
| [hosting](hosting) | Independent web and API image, persistent database and configuration template |
| [infra](infra/README.md) | Service boundaries, release checks and operator settings |
| [.github/workflows](.github/workflows) | Automated tests, security checks and deployment verification |

The clients authenticate with Firebase and send ID tokens to the API. PostgreSQL holds the journal records. Photos and labels go directly to Firebase Storage under the user's ID. The [Storage rules](storage.rules) and API ownership checks both matter.

See [project governance](GOVERNANCE.md) for the roadmap and release process, and the [changelog](CHANGELOG.md) for release notes.

## License status

This checkout is being prepared for open-source publication. A software license and asset permissions are still under review. The hosting guide describes technical setup for authorized operators.

## License and branding

Copyright 2025–2026 Connor McElroy. The original software and documentation are available under the [Apache License 2.0](LICENSE), including for commercial use. Keep the [attribution notice](NOTICE) and identify modified files when redistributing derivatives. See [sources and permissions](PROVENANCE.md) for exclusions and third-party terms. The [brand guidelines](BRANDING.md) explain how to credit the project and distinguish independent products.
