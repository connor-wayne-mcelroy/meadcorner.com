import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('ignore local state while keeping templates and migrations visible', () => {
  const privatePaths = [
    '.firebaserc',
    '.codex-attachments/synthetic.png', 'apps/web/.codex-attachments/document.pdf',
    'db.sql.tar.gz', 'archive.pgdump', 'archive.pgdump.gz',
    'apps/web/.env.local', '.vercel/project.json', '.aws/credentials',
    'apps/api/export.dump', 'backup.sql.gz', 'pgpass.conf',
    'local/signing.pem', 'local/signing.key', 'local/signing.pfx',
    'infra/terraform.tfstate.backup', 'infra/local.tfvars.json',
    'application_default_credentials.json',
  ];
  const publicPaths = ['apps/web/.env.example', 'apps/api/drizzle/0000_sample.sql',
    'infra/local.tfvars.example', 'infra/.terraform.lock.hcl'];
  const ignored = execFileSync('git', ['-c', 'core.excludesFile=', 'check-ignore',
    '--no-index', '--stdin', '-z'], {
    cwd: new URL('../../', import.meta.url),
    input: [...privatePaths, ...publicPaths, ''].join('\0'), encoding: 'utf8',
  });
  assert.deepEqual(ignored.split('\0').filter(Boolean), privatePaths);
});

test('root and workspace packages opt out of registry publication', () => {
  const root = new URL('../../', import.meta.url);
  const files = execFileSync('git', ['ls-files', '-z', '--', 'package.json',
    ':(glob)apps/*/package.json', ':(glob)packages/*/package.json'],
    { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  assert.ok(files.includes('package.json') && files.includes('apps/api/package.json'));
  for (const file of files) {
    const manifest = JSON.parse(readFileSync(new URL(file, root), 'utf8'));
    assert.equal(manifest.private, true, file + ' must opt out of registry publication');
  }
});
