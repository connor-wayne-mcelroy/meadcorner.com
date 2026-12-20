// Local and CI check. This exports JavaScript only and never submits a build or update.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const native = new URL('../../apps/native/', import.meta.url);
const probe = 'isolation-probe.invalid';

// Metro hashes filenames. Compare actual font contents so a barrel import
// cannot silently bring back every font in @expo/vector-icons.
export function verifyFonts(directory, platform) {
  const resolve = createRequire(new URL('package.json', native)).resolve;
  const icons = dirname(resolve('@expo/vector-icons/package.json'));
  const expected = ['Feather', 'Ionicons', 'MaterialCommunityIcons', 'MaterialIcons']
    .map(name => join(icons, 'build/vendor/react-native-vector-icons/Fonts', name + '.ttf'));
  if (platform === 'android') {
    const symbols = dirname(createRequire(resolve('expo-symbols')).resolve('@expo-google-fonts/material-symbols/package.json'));
    for (const weight of ['100Thin', '200ExtraLight', '300Light', '400Regular', '500Medium', '600SemiBold', '700Bold']) {
      expected.push(join(symbols, weight, 'MaterialSymbols_' + weight + '.ttf'));
    }
  }
  const metadata = JSON.parse(readFileSync(join(directory, 'metadata.json'), 'utf8'));
  const fonts = metadata.fileMetadata[platform].assets.filter(asset => /^(ttf|otf|woff2?)$/i.test(asset.ext));
  const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
  const actual = fonts.map(({ path }) => {
    assert.match(path, /^assets[\\/][a-f0-9]+$/);
    return digest(join(directory, path));
  });
  assert.deepEqual(actual.sort(), expected.map(digest).sort(), 'Review ' + platform + ' font changes and update notices');
  console.log(platform + ' verified ' + actual.length + ' exported fonts');
}

export function verifyPreview(directory) {
  const scripts = readdirSync(directory, { recursive: true }).filter(name => name.endsWith('.js'));
  assert.ok(scripts.length, 'No JavaScript in native export');
  const bundle = scripts.map(name => readFileSync(join(directory, name), 'utf8')).join('\n');
  for (const expected of ['127.0.0.1:5180', 'demo-meadcorner', '127.0.0.1:9099', '9199']) {
    assert.ok(bundle.includes(expected), 'Missing local sandbox configuration: ' + expected);
  }
  for (const forbidden of [probe, 'mead-corner-api-production.up.railway.example.test', 'example-journal.firebasestorage.app']) {
    assert.ok(!bundle.includes(forbidden), 'Hosted settings found in a sandbox bundle');
  }
  return bundle;
}

export function previewEnv(parent = process.env) {
  const env = { ...parent, CI: '1', EXPO_NO_DOTENV: '1', EXPO_OFFLINE: '1' };
  for (const key of Object.keys(env)) {
    if (key.startsWith('EXPO_PUBLIC_')) delete env[key];
  }
  const runtime = readFileSync(new URL('runtime.ts', native), 'utf8');
  for (const [, key] of runtime.matchAll(/process\.env\.(EXPO_PUBLIC_\w+)/g)) {
    env[key] = 'https://' + probe + '/' + key;
  }
  env.EXPO_PUBLIC_SANDBOX = '1';
  return env;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cli = createRequire(new URL('package.json', native)).resolve('expo/bin/cli');
  const temp = mkdtempSync(join(tmpdir(), 'mead-preview-'));
  try {
    for (const platform of ['android', 'ios']) {
      const directory = join(temp, platform);
      execFileSync(process.execPath, [cli, 'export', '--platform', platform, '--no-bytecode',
        '--max-workers', '2', '--output-dir', directory], {
        cwd: fileURLToPath(native), env: previewEnv(), stdio: 'inherit',
      });
      const code = verifyPreview(directory);
      verifyFonts(directory, platform);
      for (const credit of ['Cole Bemis', '2015-present Ionic', 'Pictogrammers Free License',
        'Version 2.0, January 2004', 'Joel Arvidsson', 'Sindre Sorhus']) {
        assert.ok(code.includes(credit), 'Missing bundled notice for ' + credit);
      }
      console.log(platform + ' sandbox bundle passed');
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
