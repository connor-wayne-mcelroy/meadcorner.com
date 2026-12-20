import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Keep this list in sync with the Railway partial. A directory ends in /.
const workspace = ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'patches/'];
export const apiInputs = ['apps/api/', 'infra/prepare.mjs', 'packages/brewing/measurements.ts', 'packages/brewing/package.json', ...workspace];

export function impact(paths) {
  const touches = (...inputs) => paths.some(path => inputs.some(input =>
    input.endsWith('/') ? path.startsWith(input) : path === input));
  return {
    api: touches(...apiInputs),
    web: touches('apps/web/', 'infra/web/', 'infra/prepare.mjs', 'packages/brewing/', ...workspace),
    native: touches('apps/native/', 'packages/brewing/', 'infra/prepare.mjs', 'pnpm-lock.yaml'),
    sharedMobile: touches('packages/brewing/', ...workspace),
    migrations: touches('apps/api/drizzle/', 'apps/api/drizzle.config.ts', 'apps/api/src/db/'),
    storage: touches('storage.rules', 'firebase.json', '.firebaserc'),
    railway: touches('.railway/'),
    automation: touches('.github/', 'infra/', 'apps/native/.eas/', 'apps/native/eas.json', 'apps/web/vercel.json'),
  };
}

export function changes(base, head = 'HEAD') {
  return impact(execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', '--end-of-options', base, head, '--'],
    { encoding: 'utf8' }).split('\0'));
}

// Only fixed text goes into GitHub summaries. Never interpolate filenames.
export function summary(i) {
  return [
    '### Release review',
    i.web && '- Check the web build and Vercel deployment.',
    i.api && '- Verify the Railway production deployment and database-backed health check.',
    i.migrations && '- Review migration compatibility with the previous API and the data recovery plan.',
    i.native && '- A main push can publish an Expo update or submit both store builds. Review the release before merging.',
    i.sharedMobile && !i.native && '- Shared inputs changed outside the native trigger. Check mobile impact and plan a separate release if needed.',
    i.storage && '- Review Storage rules in the emulator. An operator deploys them separately to an explicit Firebase project.',
    i.railway && '- Review the Railway plan separately. Merging does not apply service settings.',
    i.automation && '- Review changes to automation and deployment permissions before merging.',
    !Object.values(i).some(Boolean) && '- No known release inputs changed.',
  ].filter(Boolean).join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(summary(changes(process.argv[2] ?? 'origin/main')));
}
