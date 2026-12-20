// Runs only in disposable provider workspaces. Never load provider values in PR tests.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const digests = {
  web: 'd3dc8c673559b750631b9cac498ae9145ecfd1a8533bcbca0e72ef87edee486a',
  native: 'f6e905477617e5009bec166eac810e746505e26172ddae3828acbe28a0125221',
};

export function officialText(source) {
  return source.replaceAll('journal.example.test', 'meadcorner.com')
    .replaceAll('sandbox-preview', 'connors-projects-d1f4f4f1')
    .replaceAll('https://assets.example.test/transparent_logo.png', 'https://raw.githubusercontent.com/XYZZ-Dev/mead-assets/main/transparent_logo.png')
    .replaceAll('G-0000000000', 'G-8GRXDE1XDG')
    .replaceAll('0000000000000000000', '1956828912903958638')
    .replaceAll('id0000000000', 'id6747457886')
    .replaceAll('test.example.journal', 'com.xyzz.MeadCorner')
    .replaceAll('BATCH JOURNAL', 'MEAD CORNER')
    .replaceAll(/(?<!Add to )Batch Journal/g, 'Mead Corner')
    .replaceAll('#B8C5FF', '#FFA726')
    .replaceAll('#414E90', '#B44907').replaceAll('#24646B', '#375B97')
    .replaceAll('#A9BCF9', '#FFA726').replaceAll('#E9EDFC', '#FFF1E6');
}

function update(file) {
  const source = readFileSync(file, 'utf8');
  const result = officialText(source);
  if (result !== source) writeFileSync(file, result);
}

function prepareSources(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory() && !['node_modules', 'dist', '__tests__'].includes(entry.name)) prepareSources(path);
    if (entry.isFile() && /\.(tsx?|js|xml)$/.test(entry.name) && !/\.(spec|test)\./.test(entry.name)) update(path);
  }
}

export function decodeArtwork(bytes, digest) {
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw Error('Unexpected artwork digest');
  return JSON.parse(bytes.toString('utf8'));
}

async function artwork(app, dir) {
  const digest = digests[app];
  const token = app === 'native' ? readFileSync(process.env.MC_ARTWORK_FILE, 'utf8').trim() : process.env.MC_ARTWORK_TOKEN;
  if (!token) throw Error('Missing official artwork configuration');
  const url = new URL('https://firebasestorage.googleapis.com/v0/b/mead-corner.firebasestorage.app/o/release-assets%2F' + app + '-' + digest + '.json');
  url.searchParams.set('alt', 'media');
  url.searchParams.set('token', token);
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) })
    .catch(() => { throw Error('Artwork request failed'); });
  if (!response.ok) throw Error('Artwork unavailable: ' + response.status);
  const files = decodeArtwork(Buffer.from(await response.arrayBuffer()), digest);
  mkdirSync(dir, { recursive: true });
  const names = app === 'web' ? ['favicon.ico', 'og-image.png', 'grayscale-horizontal-cropped.svg']
    : ['icon.png', 'adaptive-icon.png', 'splash-icon.png', 'transparent-logo.png'];
  for (const name of names) writeFileSync(join(dir, name), Buffer.from(files[name], 'base64'));
}

async function prepare(app) {
  const base = join(root, 'apps', app);
  if (app === 'api') {
    if (process.env.RAILWAY_SERVICE_NAME !== 'mead-corner-api') return;
    if (!['production', 'staging'].includes(process.env.RAILWAY_ENVIRONMENT_NAME)) throw Error('Unknown API environment');
    prepareSources(join(base, 'dist/src'));
    return;
  }
  if (app === 'web') {
    if (process.env.VERCEL_ENV !== 'production') return;
    if (process.env.VERCEL_GIT_REPO_ID !== '1504806020') {
      if (process.env.VITE_OFFICIAL === '1') throw Error('Unexpected production repository');
      return;
    }
    if (process.env.VITE_OFFICIAL !== '1') throw Error('Missing production build flag');
    if (process.env.VERCEL_GIT_COMMIT_REF !== 'main') throw Error('Unexpected production source');
    await artwork('web', join(base, 'public'));
    prepareSources(join(base, 'src'));
    update(join(base, 'public/sitemap.xml'));
    for (const name of ['robots.txt', 'mcp-setup.txt']) {
      writeFileSync(join(base, 'public', name), readFileSync(join(root, 'infra/web', name)));
    }
    const html = join(base, 'index.html');
    writeFileSync(html, officialText(readFileSync(html, 'utf8')).replace('<meta name="twitter:card" content="summary" />', [
      '<link rel="icon" href="/favicon.ico" />',
      '<meta property="og:image" content="https://www.meadcorner.com/og-image.png" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      '<meta name="twitter:image" content="https://www.meadcorner.com/og-image.png" />',
      '<meta name="apple-itunes-app" content="app-id=6747457886" />',
    ].join('\n    ')));
  } else if (app === 'native') {
    const stamp = join(base, '.official-assets');
    if (existsSync(stamp) && readFileSync(stamp, 'utf8') === digests.native) return;
    await artwork('native', join(base, 'assets/images'));
    for (const dir of ['app', 'screens', 'components', 'hooks', 'utils']) prepareSources(join(base, dir));
    update(join(base, 'theme/index.ts'));
    update(join(base, 'runtime.ts'));
    writeFileSync(stamp, digests.native);
  } else throw Error('Unknown build target');
  for (const name of ['support.ts', 'studio.ts']) update(join(root, 'packages/brewing', name));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await prepare(process.argv[2]);
