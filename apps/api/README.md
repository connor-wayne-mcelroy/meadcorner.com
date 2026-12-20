# Mead Corner API

For everyday development use [the local sandbox](../../README.md#develop-locally). Run `pnpm dev` from the repository root. It supplies a disposable database and emulators and reloads the API when TypeScript files change. The configuration below is for running the API separately.

For a persistent journal, follow [independent hosting](../../SELF_HOSTING.md). The reference stack serves the web app and API on one origin and initializes required reference rows.

## Prerequisites

- **Node.js** v22 or higher
- **PostgreSQL** database accessible via connection string

## Environment Variables

The application expects the following environment variables:

- `DATABASE_URL` – PostgreSQL connection string
- `FIREBASE_PRIVATE_KEY` – private key for the Firebase service account
- `FIREBASE_PROJECT_ID` – Firebase project ID
- `FIREBASE_CLIENT_EMAIL` – service account email
- `FIREBASE_STORAGE_BUCKET` – optional; the Storage bucket clients upload to. Defaults to `<FIREBASE_PROJECT_ID>.firebasestorage.app`. Must match the web/native storage bucket, or saving photos and labels is rejected
- `ADMIN_UID` – Firebase UID of the admin user; admin routes require a Firebase UID matching this value
- `REVENUECAT_API_KEY` supports RevenueCat customer cleanup during account deletion. Labels and tags work without billing credentials.

## Development

Install dependencies and start the development server:

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

The API will be available at `http://localhost:3000`.

## Building

Create a production build:

```bash
pnpm build
```

## Database Migrations

Schema changes use versioned SQL migrations in `drizzle/`, applied automatically on Railway deploy.

**Editing the schema:**

```bash
# 1. Edit src/db/schema.ts
# 2. Generate the migration SQL
pnpm generate
# 3. Commit both schema.ts and the new drizzle/NNNN_*.sql together
```

**New standalone database**

Set `DATABASE_URL` to an empty PostgreSQL database you control. From this directory, apply migrations and load the reference rows. The default volume unit is required on first sign-in.

```bash
pnpm migrate
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ../../sandbox/seed.sql
```

The baseline migration creates all tables and seeds `drizzle.__drizzle_migrations`.

For a pre-migration database, back up first and reconcile the schema and migration journal on a copy. Do not wipe an existing database to initialize migrations.

**Production:** Railway's `preDeployCommand` (in the repo-root `.railway/railway.ts`) runs `pnpm --filter @meadcorner/api migrate` automatically before each new container starts. A failing migration aborts the deploy; the previous container keeps serving.

`drizzle-kit push` is no longer used. It bypasses the migration journal and is unsafe against prod.

## Production

After building, start the server:

```bash
pnpm start
```

## Testing

Use a fresh disposable database if setting `TEST_DATABASE_URL`. The database suite truncates tables. It skips when that variable is absent.

```bash
pnpm test
```
