// Resolve through the actual consumers under pnpm, without adding dev-only copies.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const native = createRequire(new URL('../../apps/native/package.json', import.meta.url));
const expo = createRequire(native.resolve('expo'));
const plugins = createRequire(expo.resolve('@expo/config-plugins'));
const project = plugins('xcode').project('sample.pbxproj');
project.hash = { project: { objects: {} } };
assert.match(project.generateUuid(), /^[0-9A-F]{24}$/i);

const svg = createRequire(native.resolve('react-native-svg'));
const selector = svg('css-select');
const root = { type: 'tag', name: 'svg', attribs: {}, children: [] };
const path = { type: 'tag', name: 'path', attribs: { class: 'icon' }, children: [], parent: root };
root.children.push(path);
assert.deepEqual(selector.selectAll('svg > path.icon:not([hidden])', [root]), [path]);

const fingerprint = createRequire(expo.resolve('@expo/fingerprint'));
const { globSync } = fingerprint('glob');
const { minimatch } = fingerprint('minimatch');
assert.deepEqual(globSync('apps/*/package.json', { posix: true, ignore: ['apps/api/**', 'apps/web/**'] }), ['apps/native/package.json']);
assert.ok(minimatch('apps/native/package.json', 'apps/*/package.json'));
