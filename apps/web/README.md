# Mead Corner

Mead Corner is a web application for managing mead batches. It is built with
React, TypeScript and Vite, uses Firebase for authentication and storage and
communicates with a REST API for all data operations.

For a persistent deployment with your own Firebase project, follow the [self-hosting guide](../../SELF_HOSTING.md).

## Local development

From the repository root, run `pnpm dev`. The [quick start](../../README.md#develop-locally) explains Docker, sign-in and hot reload. Use the verified sample accounts. The Firebase emulators do not send email.

For type checks and tests on the host, install Node.js 22 or newer and pnpm 10.33.0. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm --filter @meadcorner/web exec tsc -b
pnpm --filter @meadcorner/web exec vitest run
```

## Independent web build

For a standalone deployment, configure your own API and Firebase project in `apps/web/.env.local`. Vite embeds these values in the browser bundle. Keep service credentials and private keys out of this file.

```bash
# API server
VITE_API_BASE_URL=http://localhost:3000/api

# Firebase configuration
VITE_FIREBASE_API_KEY=<your firebase api key>
VITE_FIREBASE_AUTH_DOMAIN=<your firebase auth domain>
VITE_FIREBASE_PROJECT_ID=<your firebase project id>
VITE_FIREBASE_STORAGE_BUCKET=<your firebase storage bucket>
VITE_FIREBASE_MESSAGING_SENDER_ID=<your messaging sender id>
VITE_FIREBASE_APP_ID=<your firebase app id>
VITE_FIREBASE_MEASUREMENT_ID=<your measurement id>
```

These environment variables are consumed at build time. The API base URL is
referenced in `src/api/client.ts` and the Firebase variables are used in
`src/firebase.ts`.

Run `pnpm --filter @meadcorner/web build` to produce `apps/web/dist`. Configure SPA fallback to `index.html` and review the content security policy and reporting destinations in `vercel.json` for your own origins.
