# How Mead Corner is maintained

Mead Corner is maintainer-led. The repository owner, [Connor McElroy](https://github.com/connor-wayne-mcelroy), makes final decisions about scope, merges and official releases. Contributors can propose changes without needing access to production.

## Proposing a change

Use the bug report or feature template for public discussion when available. Describe the brewing task and expected result. For a large change, agree on behavior, data compatibility and a test plan before implementation. Follow [the contribution guide](CONTRIBUTING.md) for a first PR. Send security findings privately through [SECURITY.md](SECURITY.md).

Anyone can offer feedback. The owner reviews the latest changes and decides whether to merge. A passing test run does not authorize a release. The owner can merge their own PRs after checks pass. Before adding another writer, review required approvals, workflow permissions and who can deploy.

## Releases

Changes to main can trigger the official web and API deployments. Native changes can also publish updates or submit store builds. Before merging, check which deployment paths the diff affects. Include a migration and rollback plan for database changes. Keep [release notes](CHANGELOG.md) focused on what users and operators need to know.

Independent deployments have separate accounts, data, domains, credentials and support. Their operators decide when to upgrade. Do not represent a fork as the official service.

## Roadmap

- **Now** — make development reproducible and document an independent installation, backup and recovery.
- **Before publication** — verify outside contributions in isolation, clear licenses and third-party assets, and review repository history and deployment access.
- **Ongoing** — preserve existing QR links, keep brewing tools free, and prioritize data integrity, accessible interfaces and reliable exports.

These priorities can change as contributors and brewers report issues. They are not release dates.
