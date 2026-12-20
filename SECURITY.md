# Reporting a security issue

Please email [hello@meadcorner.com](mailto:hello@meadcorner.com) privately with the subject “Security report”. Include the affected app, version or commit, expected behavior, observed behavior and impact.

Use a local environment with synthetic data. Redact credentials, personal information, QR codes, storage links and hydrometer webhook URLs. If you encounter another person's data, stop and report the issue without copying the data.

Please keep sensitive details out of public issues and pull requests while we investigate.

## Secret scanning

Pull requests scan the new commits with Gitleaks, including values removed in later commits. Pushes to main and weekly checks scan the fetched history. The historical exceptions in `.gitleaksignore` identify exact commit, path, rule and line for reviewed documentation examples, Stripe test placeholders and public Firebase client configuration. New commits receive no blanket exceptions. Never add a real credential to this file. Revoke exposed credentials first and contact the maintainers privately.

## Before opening the repository

The owner can run `node .github/scripts/check-contributor-access.mjs --public` from a trusted checkout with GitHub CLI authenticated. It reads the official public repository's current access and rules, Actions defaults, fork policy, runners and secret and variable counts. CI exercises synthetic fixtures only. Never give external code an administrative token.

Before public launch, recheck the [public fork workflow approval policy](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository). Require approval for all outside collaborators. Use a separate account without write access and a harmless fork PR against an isolated candidate. Confirm the run waits for approval, has read-only permissions after approval, and cannot merge. Verify no provider deploys a service, runs migrations or publishes a mobile update. Record the source fork, SHA and run links privately. A same-repository PR cannot verify this behavior.

- Run the full-history secret scan, dependency audit, native checks and disposable sandbox recovery test. Review historical artifacts, release attachments, issues, PRs and Actions logs separately. Resolve or document every remaining alert with its affected callers.
- Review who can write to main, change workflows, approve deployments and administer hosting or signing credentials. Enforce PRs and required checks before granting contributor write access. Test the rules with a non-admin account.
- Test a fresh fork with synthetic data. Keep production databases, Firebase projects, signing keys, billing integrations and email credentials out of forks and previews. Review provider-side preview configuration separately from GitHub secrets. Never run untrusted PR code with production credentials.

## Checking a deployment

On the upstream repository, Verify main checks each pushed tip for a merged PR, waits for Vercel and Railway statuses on that commit and checks headers on the live homepage and /connect, including referrer protection, HSTS and the production CSP reporting destination. It also checks the public units response. A provider can report success when no paths required deployment. The live checks sample the current site and cannot identify its revision. Forks run only the offline tests.

This runs after a push. It cannot prevent a direct push, enforce approval or detect changes to its own workflow reliably. A failed run needs review. Compare the commit with the merged PR and provider deployment history before retrying. Check for a provider outage, changed status name or a newer deployment before rolling back.

## Responding to an incident

1. Record the time, affected environment, commit and deployment IDs privately. Preserve redacted logs and audit history. Keep customer data out of tickets.
2. Restrict affected access and pause the affected deployment path. Revoke exposed credentials at the issuer, rotate dependent configuration and verify old access is denied. Check active sessions and service accounts.
3. For a bad deployment, identify the last known healthy revision. Check database migration compatibility before reverting the code through a PR. Rehearse any data recovery in isolation and obtain owner approval before replacing live data.
4. Verify provider status, headers and API health. Test account isolation with synthetic users in a safe environment. Review the exposure window, decide on notifications with the owner and assign follow-up tests.

## Matching a diagnostic reference

For failed account cleanup or purchase processing, compare a known provider ID locally using the first 32 lowercase hexadecimal characters of SHA-256 over the UTF-8 string `cleanup:<Firebase UID>` or `purchase:<Stripe purchase ID>` without a trailing newline. Keep identifiers out of shell history, shared logs and tickets. Treat references as sensitive and verify the full record in the authorized system before taking action.
