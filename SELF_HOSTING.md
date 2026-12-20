# Run an independent Mead Corner journal

This guide covers one web instance on a Linux host. The [Compose project](hosting/compose.yaml) runs the compiled web app and API together, with PostgreSQL 16 in a named volume. You provide a domain, HTTPS reverse proxy and your own Firebase Authentication and Storage project. There is no dependency on the official Railway, Vercel, Expo or billing accounts.

**Choose the right setup.** Use [the disposable sandbox](README.md#develop-locally) to try the application or contribute code. Use this guide to retain data across restarts. Hosting and Firebase may incur charges. Work from a trusted revision you have permission to operate.

### What stays separate

- Users register on your site. The official mobile apps, existing accounts, batches and printed QR codes still point to the official service. There is no automatic migration.
- Your hostname appears in new QR codes, shared batch links and hydrometer endpoints. Choose a stable domain before printing. Public profiles and shared batches can be visible to anyone with access to the site.
- The independent build omits hosted AI account linking, app-store promotion and billing support. It uses the contact address you set. Community links, suppliers and attribution can lead to third-party sites.
- Firebase handles verification and password reset email. Optional social notification email, the WorkOS connector, store integrations and push delivery are outside this setup.

## 1. Prepare the services

Use a host with Docker Engine, Compose v2, a TLS reverse proxy and space for PostgreSQL and backups. Run commands from the repository root. The examples assume a POSIX shell. Only the proxy should be accessible from the internet. Do not forward database or emulator ports.

1. Create a separate Firebase project and register a web app. In Authentication, enable [email and password sign-in](https://firebase.google.com/docs/auth/web/password-auth), add your hostname to authorized domains, and configure the verification and password reset templates. Check that an actual message links to the intended project.
2. Provision a Storage bucket. Check the bucket name in Firebase rather than deriving it. Review [storage.rules](storage.rules) and [Firebase's Storage rules guide](https://firebase.google.com/docs/storage/security/get-started). Deploy to the intended project explicitly. The checkout's default Firebase alias belongs to the official service.

   ```sh
   firebase deploy --only storage --project YOUR_FIREBASE_PROJECT_ID
   ```

3. Create a dedicated [Firebase Admin service account](https://firebase.google.com/docs/admin/setup) in that same project. Grant only access needed for user verification, account removal and Storage operations. Store its JSON key outside the checkout and Docker build context. Grant read access to the container's Node user (UID 1000 on a standard Linux Docker host). Keep the file inaccessible to other users. Rotate it if exposed.
4. Point your domain at the host. Decide who can register before exposing the service. The application offers public sign-up. For a private journal use a private network or an access-controlled proxy and review Firebase sign-up settings separately. External hydrometers and shared links also need a route through your access controls.

## 2. Fill in the configuration

Create the local file once. Keep it and its backups private. Do not paste a filled configuration, token, service key or webhook URL into issues or logs.

```sh
umask 077
cp -n hosting/.env.example hosting/.env
chmod 600 hosting/.env
```

Use an editor to fill in [the template](hosting/.env.example). Generate three independent random values with `openssl rand -hex 32`, once per secret. The app and database read settings at different times. Keep both passwords stable after initialization.

| Setting | Value |
| --- | --- |
| `SITE_ORIGIN` | Exact HTTPS origin, for example `https://journal.example.org`. No path or trailing slash. |
| `SUPPORT_EMAIL` | Your public support address. |
| `POSTGRES_PASSWORD` | Random database administrator password. Only the database receives it. |
| `JOURNAL_PASSWORD` | Different random password for the non-superuser application role that owns this database. |
| `HYDROMETER_TOKEN_KEY` | 64 random hex digits. Keep an encrypted copy with your recovery materials. Changing it prevents decryption of saved device tokens. |
| `FIREBASE_ADMIN_FILE` | Absolute host path to the Admin JSON file. Compose mounts it in the app at runtime. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET` | Exact `projectId` and `storageBucket` values from the web configuration, without a `gs://` prefix. The API uses the same values. |
| `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID` | The web app's `apiKey`, `authDomain`, `messagingSenderId` and `appId`. These values and the support address are embedded in browser assets. |

Use the default Firebase web auth domain for this setup. Check [client key restrictions and quotas](https://firebase.google.com/docs/projects/api-keys). Keep all private credentials out of Vite settings. Use a clean deployment shell because exported variables can override the environment file.

## 3. Start and check the instance

```sh
docker compose --env-file hosting/.env -f hosting/compose.yaml config --quiet
docker compose --env-file hosting/.env -f hosting/compose.yaml up --build --wait --wait-timeout 180
docker compose --env-file hosting/.env -f hosting/compose.yaml ps
curl -fsS http://127.0.0.1:8091/api/units
curl -i http://127.0.0.1:8091/api/users/me
```

Both services should be healthy. Units should include `gallons`. The anonymous profile request should return 401. The first database start creates a dedicated role. The app runs versioned migrations and inserts missing reference rows from [seed.sql](sandbox/seed.sql). This file contains only units, ingredient categories and carbonation types. It creates no users or batches.

The app listens on host loopback port 8091. Use a host-level proxy to serve the UI, `/api/` and `/hooks/` on the same origin. Preserve paths. Replace untrusted forwarded IP headers at the edge because rate limiting uses them. Keep access logs free of hook tokens, scan links and query strings. For example, with [Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) directly facing the internet, use your own domain in this site block.

```caddyfile
journal.example.org {
    reverse_proxy 127.0.0.1:8091 {
        header_up X-Forwarded-For {remote_host}
        header_up X-Real-IP {remote_host}
        header_up -CF-Connecting-IP
    }
}
```

If you have an upstream CDN, configure trusted proxies for that topology first. Do not add a wildcard CORS rule. The browser calls `/api` on its own origin.

### Acceptance test before real use

- Open your HTTPS domain and refresh `/signin` directly. Verify the contact address. Confirm network requests use your origin and Firebase project.
- Register two test accounts you control. Verify email and password reset. Add a batch as the first user. Check that the second cannot see it in their journal.
- Upload a test photo and label. Print a sample tag and inspect its scan destination. Delete a disposable account and verify that its Auth record, journal data and uploaded objects are removed.
- Run `docker compose --env-file hosting/.env -f hosting/compose.yaml down` and repeat the startup command. Verify the surviving account still has its batch. **Never add `-v` when stopping a persistent instance.** It removes the named volume.

The local rehearsal used a separate PostgreSQL volume and a Firebase Auth emulator with synthetic users. Live email, Storage IAM, domain routing and TLS must be checked with your own provider configuration.

## 4. Back up and rehearse recovery

Keep encrypted, versioned backups off the host. Choose a backup frequency and retention window based on how much data you can afford to lose. PostgreSQL contains journal rows and references to files. It does not contain the Firebase users, uploaded media or encryption key.

For a consistent recovery point, pause user writes and uploads. Back up the matching application revision and configuration. Preserve Firebase UIDs with a protected [Auth export](https://firebase.google.com/docs/cli/auth), including the information needed to restore authentication. Back up Storage objects and metadata separately. [Bucket versioning](https://docs.cloud.google.com/storage/docs/object-versioning) can help with overwrites. Keep an independent copy as well.

Create a PostgreSQL custom archive outside the checkout. The shell below uses a private backup directory on the host.

```sh
set -eu
umask 077
mkdir -p "$HOME/journal-backups"
backup="$HOME/journal-backups/journal-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose --env-file hosting/.env -f hosting/compose.yaml exec -T db pg_dump -U journal -d journal -Fc > "$backup"
docker compose --env-file hosting/.env -f hosting/compose.yaml exec -T db pg_restore --list < "$backup" > /dev/null
sha256sum "$backup" > "$backup.sha256"
```

Test the archive in a **new database**. Use a new name each time. This does not replace the running journal. Check space first and restrict access to restored personal data.

```sh
sha256sum -c "$backup.sha256"
check_db="restore_$(date -u +%Y%m%d%H%M%S)"
docker compose --env-file hosting/.env -f hosting/compose.yaml exec -T db createdb -U postgres -O journal "$check_db"
docker compose --env-file hosting/.env -f hosting/compose.yaml exec -T db pg_restore -U journal -d "$check_db" --no-owner --exit-on-error < "$backup"
for db in journal "$check_db"; do
  docker compose --env-file hosting/.env -f hosting/compose.yaml exec -T db psql -U journal -d "$db" -c \
    'SELECT current_database(), (SELECT count(*) FROM users), (SELECT count(*) FROM mead_batches), (SELECT count(*) FROM drizzle.__drizzle_migrations);'
done
```

Compare the counts at the backup point. Verify ownership, sample content, uploaded files and login access on an isolated recovery instance. Record the restore time and remove the disposable recovery copy when finished. For a real incident, preserve the failing instance, restore into a clean replacement, validate the matching Firebase identities and objects, then switch traffic. Use [pg_restore](https://www.postgresql.org/docs/16/app-pgrestore.html) only with trusted archives.

## 5. Upgrade and troubleshoot

Record the current Git SHA, image identifiers and database version. Back up first, read the [changelog](CHANGELOG.md) and inspect new migrations. Rehearse with an isolated copy. Deploy one app instance at a time, rerun the startup command with `--build` and repeat the acceptance checks. For a PostgreSQL major upgrade, follow a separate database upgrade plan. An older app image cannot undo a migration.

| Symptom | First check |
| --- | --- |
| Startup fails | Check `docker compose --env-file hosting/.env -f hosting/compose.yaml logs --tail 50 app` privately. Verify the key file path, permissions, project ID, origin and hydrometer key. |
| Database rejects the password | Initialization runs only on an empty volume. Restore the matching configuration or coordinate a role password change. Preserve the volume. |
| Login works but a profile does not load | Check email verification, the public units endpoint, Firebase project match and Admin permissions. |
| Upload or label save fails | Compare the bucket in the web config with the API and the deployed Storage rules. |
| Links use an old hostname | Correct `SITE_ORIGIN`, rebuild and test new links. Preserve the old domain for printed codes. |
