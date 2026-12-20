import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const web = 'http://127.0.0.1:5180';
const auth = 'http://127.0.0.1:9099';
const bucket = 'http://127.0.0.1:9199/v0/b/demo-meadcorner.firebasestorage.app/o';
const me = web + '/api/users/me';
function inside(service, ...args) {
  return execFileSync('docker', ['compose', '-f', fileURLToPath(new URL('./compose.yaml', import.meta.url)),
    'exec', '-T', service, ...args], { encoding: 'utf8' }).trim();
}
async function check(url, status, options = {}) {
  const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, (options.method ?? 'GET') + ' ' + url.split('?')[0] + ' returned ' + response.status + ', expected ' + status);
  return response;
}
function json(body) {
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
function account(action, body, status = 200) {
  return check(auth + '/identitytoolkit.googleapis.com/v1/accounts:' + action + '?key=demo-local-only',
    status, { method: 'POST', ...json(body) }).then(r => r.json());
}
async function login(email, action = 'signInWithPassword') {
  const { localId, idToken } = await account(action, { email, password: 'local-only', returnSecureToken: true });
  const claims = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url'));
  assert.equal(claims.aud, 'demo-meadcorner');
  assert.equal(claims.sub, localId);
  return { uid: localId, token: idToken, headers: { Authorization: 'Bearer ' + idToken } };
}

const page = await check(web, 200);
const html = await page.text();
assert.match(html, /Local sandbox/);
const dev = process.argv.includes('--dev');
if (!dev) {
  const notices = await (await check(web + '/third-party-notices.txt', 200)).text();
  assert.match(notices, /^react@\d.*\(MIT\)/m);
  assert.match(notices, /Copyright .*Meta Platforms|Copyright .*Facebook/);
  assert.match(notices, /Material Icons by Google \(Apache-2\.0\)\s+Apache License\s+Version 2\.0/);
  assert.match(notices, /^chartjs-adapter-date-fns@\d.*\(MIT\)\s+The MIT License/m);
  assert.match(notices, /^date-fns@\d.*\(MIT\)/m);
  assert.doesNotMatch(notices, /node_modules|[A-Z]:\\Users\\/);
}
const asset = html.match(/src="(\/assets\/[\w.-]+\.js)"/);
if (dev) {
  assert.match(html, /\/@vite\/client/);
  await check(web + '/src/main.tsx', 200);
  assert.match(page.headers.get('content-security-policy'), /connect-src 'self' ws:\/\/127\.0\.0\.1:5180 http:\/\/127\.0\.0\.1:9099 http:\/\/127\.0\.0\.1:9199;/);
} else {
  assert.ok(asset);
  assert.match((await check(web + asset[1], 200)).headers.get('content-type'), /javascript/);
  assert.match(page.headers.get('content-security-policy'), /connect-src 'self' http:\/\/127\.0\.0\.1:9099 http:\/\/127\.0\.0\.1:9199;/);
}
assert.doesNotMatch(inside('app', 'cat', '/proc/net/route'), /^\S+\s+00000000\s/m);
await check(web, 403, { headers: { Origin: 'https://example.test' } });
await check(auth + '/emulator/v1/projects/demo-meadcorner/oobCodes', 403);
await check(me, 401);
console.log('Private network, gateway, authentication passed');

const [alex, sam] = await Promise.all(['alex', 'sam'].map(id => login(id + '@example.test')));
await check(web + '/api/stripe/create-checkout-session', 410, { method: 'POST', headers: alex.headers });
const batches = await Promise.all([alex, sam].map(async user => {
  assert.equal((await (await check(me, 200, user)).json()).id, user.uid);
  return (await check(web + '/api/batches', 200, user)).json();
}));
assert.ok(batches.every(list => list.some(b => b.name === 'Orchard Blossom')));
assert.ok(batches[0].every(a => !batches[1].some(b => a.id === b.id)));
await check(web + '/api/tags/pdf', 401);
const createTag = json({});
await check(web + '/api/tags/create', 201, {
  method: 'POST', ...createTag, headers: { ...createTag.headers, ...alex.headers },
});
for (const user of [alex, sam]) {
  assert.equal((await check(web + '/api/tags/pdf', 200, user)).headers.get('content-type'), 'application/pdf');
}
console.log('Separate batch lists and free tag printing passed');

const email = crypto.randomUUID() + '@example.test';
const fresh = await login(email, 'signUp');
await check(me, 403, fresh);
const name = encodeURIComponent('user_uploads/' + fresh.uid + '/avatar.png');
function upload(user, status, type = 'image/png', objectName = name) {
  const metadata = JSON.stringify({ name: decodeURIComponent(objectName), contentType: type });
  return check(bucket + '?name=' + objectName, status, {
    method: 'POST',
    headers: { Authorization: 'Firebase ' + user.token, 'Content-Type': 'multipart/related; boundary=local', 'X-Goog-Upload-Protocol': 'multipart' },
    body: Buffer.concat([
      Buffer.from('--local\r\nContent-Type: application/json; charset=utf-8\r\n\r\n' + metadata +
        '\r\n--local\r\nContent-Type: ' + type + '\r\n\r\n'),
      Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
      Buffer.from('\r\n--local--\r\n'),
    ]),
  });
}
await upload(fresh, 403);
await account('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: fresh.token });
const code = inside('app', 'node', '-e',
  "fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-meadcorner/oobCodes').then(r=>r.json()).then(x=>console.log(x.oobCodes.find(c=>c.email===process.argv[1]).oobCode))", email);
await account('update', { oobCode: code });
const owner = await login(email);
assert.equal(owner.uid, fresh.uid);
await check(me, 200, owner);
await upload(alex, 403);
await upload(owner, 403, 'image/svg+xml');
const object = await (await upload(owner, 200)).json();
assert.ok(object.downloadTokens);
const avatarUrl = bucket + '/' + name + '?alt=media&token=' + object.downloadTokens;
await check(avatarUrl, 200);
for (const [user, expected] of [[alex, 400], [owner, 200]]) {
  const patch = json({ avatarUrl });
  await check(me, expected, { ...patch, method: 'PATCH', headers: { ...patch.headers, ...user.headers } });
}
console.log('Verification, upload rules and avatar ownership passed');
// Synthetic variants exercise owner-only storage rules without any hosted extension.
const copies = [256, 1080].map(n => encodeURIComponent(
  'user_uploads/' + owner.uid + '/resized/example_' + n + 'x' + n + '.webp'));
for (const copy of copies) {
  await upload(owner, 200, 'image/webp', copy);
  const url = bucket + '/' + copy;
  await check(url, 403, { headers: { Authorization: 'Firebase ' + alex.token } });
  await check(url, 403, { method: 'DELETE', headers: { Authorization: 'Firebase ' + alex.token } });
  await check(url, 200, { headers: { Authorization: 'Firebase ' + owner.token } });
}
await check(bucket + '/' + copies[0], 204, { method: 'DELETE', headers: { Authorization: 'Firebase ' + owner.token } });
console.log('Resized file ownership and deletion rules passed');
await check(me, 200, { method: 'DELETE', headers: owner.headers });
await check(me, 401, owner);
await check(avatarUrl, 403);
// A denied download alone does not prove erasure. Check metadata inside the emulator as well.
for (const key of [name, ...copies]) assert.equal(inside('app', 'node', '-e',
  "fetch(process.argv[1], {headers:{Authorization:'Bearer owner'}, redirect:'error'}).then(r=>console.log(r.status))",
  bucket + '/' + key), '404');
assert.equal(inside('db', 'psql', '-U', 'sandbox', '-Atc', "SELECT count(*) FROM users WHERE email='" + email + "'"), '0');
await check(me, 200, alex);
console.log('Account deletion removed the database row, login access and uploaded file');
