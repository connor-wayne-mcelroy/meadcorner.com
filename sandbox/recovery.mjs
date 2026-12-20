// This rehearsal only handles the synthetic sandbox. No database URL or external dump is accepted.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const compose = fileURLToPath(new URL('./compose.yaml', import.meta.url));
function transfer(path) {
  // Cross the container boundary twice. Never write the archive to the checkout.
  const exec = ['compose', '-f', compose, 'exec', '-T', 'db'];
  const options = { timeout: 60000, maxBuffer: 16 * 1024 * 1024 };
  const expected = db('sha256sum', path).split(' ')[0];
  const bytes = execFileSync('docker', [...exec, 'cat', path], options);
  assert.ok(bytes.length > 1);
  function receive(input) {
    assert.equal(createHash('sha256').update(input).digest('hex'), expected, 'Archive digest mismatch');
    execFileSync('docker', [...exec, 'dd', 'of=' + path, 'status=none'], { ...options, input });
    assert.equal(db('sha256sum', path).split(' ')[0], expected);
  }
  db('rm', path);
  assert.throws(() => receive(bytes.subarray(1)), /Archive digest mismatch/);
  const altered = Buffer.from(bytes);
  altered[0] ^= 1;
  assert.throws(() => receive(altered), /Archive digest mismatch/);
  db('test', '!', '-e', path);
  receive(bytes);
}
function db(...args) {
  return execFileSync('docker', ['compose', '-f', compose, 'exec', '-T', 'db', ...args],
    { encoding: 'utf8', timeout: 60000 }).trim();
}
function sql(database, statement) {
  return db('psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'sandbox', '-d', database, '-Atc', statement);
}
function snapshot(database) {
  // Hash each row inside Postgres, then sort the digests so heap order is irrelevant.
  const counts = sql(database,
    `SELECT string_agg(format($query$
       SELECT %L, count(*), sha256(string_agg(digest, ''::bytea ORDER BY digest))
       FROM (SELECT sha256(convert_to(to_jsonb(t)::text, 'UTF8')) AS digest FROM %I.%I t) hashed
     $query$, tablename, schemaname, tablename), ' UNION ALL ' ORDER BY tablename)
     FROM pg_tables WHERE schemaname='public'`);
  assert.ok(counts);
  const sequences = sql(database,
    "SELECT string_agg(format('SELECT %L, last_value, is_called FROM %I.%I', sequencename, schemaname, sequencename), ' UNION ALL ' ORDER BY sequencename) FROM pg_sequences WHERE schemaname='public'");
  return {
    rows: sql(database, counts + ' ORDER BY 1'),
    sequences: sequences && sql(database, sequences + ' ORDER BY 1'),
    migrations: sql(database, "SELECT id, hash FROM drizzle.__drizzle_migrations ORDER BY id"),
    constraints: sql(database,
      "SELECT conrelid::regclass, conname, convalidated, pg_get_constraintdef(oid) FROM pg_constraint WHERE connamespace='public'::regnamespace ORDER BY conrelid::regclass::text, conname"),
    indexes: sql(database,
      "SELECT indexname, indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY indexname"),
    accounts: sql(database,
      "SELECT DISTINCT u.id FROM users u JOIN mead_batches b ON b.user_id=u.id WHERE u.id IN ('alex','sam') AND b.name='Orchard Blossom' ORDER BY u.id"),
  };
}
const source = snapshot('sandbox');
assert.equal(source.accounts, 'alex\nsam');
assert.ok(source.constraints && source.migrations);
// Exercise both the custom format and the scheduled worker's gzipped tar format.
// Each step must succeed independently, including decompression and archive parsing.
for (const format of ['custom', 'tar']) {
  const started = performance.now();
  const target = 'restore_' + randomUUID().replaceAll('-', '') + '_test';
  const archive = '/dev/shm/' + target + (format === 'tar' ? '.tar' : '.dump');
  const compressed = archive + '.gz';
  db('createdb', '-U', 'sandbox', '-T', 'template0', target);
  try {
    // A failed dump may still create a file. Never promote it to a restore input.
    assert.throws(() => db('pg_dump', '-U', 'sandbox', '--format=' + format,
      '--table=' + target, '-f', archive, 'sandbox'),
      err => err.status === 1 && /no matching tables were found/i.test(String(err.stderr)));
    db('rm', '-f', archive);
    db('pg_dump', '-U', 'sandbox', '--format=' + format, '-f', archive, 'sandbox');
    if (format === 'tar') {
      db('gzip', archive);
      transfer(compressed);
      db('gzip', '-t', compressed);
      db('gzip', '-dk', compressed);
      // Truncate only the compressed fixture after extracting a verified copy.
      db('truncate', '-s', '-1', compressed);
      assert.throws(() => db('gzip', '-t', compressed),
        err => err.status === 1 && /unexpected end of file/i.test(String(err.stderr)),
        'Expected gzip to detect the missing footer byte');
    } else {
      transfer(archive);
    }
    db('pg_restore', '-U', 'sandbox', '--single-transaction', '--exit-on-error', '-d', target, archive);
    assert.deepEqual(snapshot(target), source);
    console.log('Verified dump, transfer and restore in milliseconds', Math.round(performance.now() - started));
    sql(target, 'CREATE INDEX restore_negative_control ON users (email)');
    assert.notEqual(snapshot(target).indexes, source.indexes, 'Index drift went undetected');
    // Negative control on the disposable copy only. Counts and ownership stay unchanged.
    sql(target, "UPDATE users SET email='restore-check@example.invalid' WHERE id='alex'");
    assert.notEqual(snapshot(target).rows, source.rows, 'Content change went undetected');
    console.log('Synthetic restore verified across', source.rows.split('\n').length, 'tables and',
      source.migrations.split('\n').length, 'migrations using', format === 'tar' ? 'tar.gz' : format);
  } finally {
    try {
      db('rm', '-f', archive, compressed);
    } finally {
      db('dropdb', '-U', 'sandbox', target);
    }
  }
}
