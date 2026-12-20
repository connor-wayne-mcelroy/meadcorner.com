import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

// These releases omit license files from npm. Recheck the upstream text on upgrades.
const firebaseVersions = new Map([
  ['firebase', '11.10.0'],
  ['@firebase/app', '0.13.2'],
  ['@firebase/auth', '1.10.8'],
  ['@firebase/component', '0.6.18'],
  ['@firebase/logger', '0.4.4'],
  ['@firebase/storage', '0.13.14'],
  ['@firebase/util', '1.12.1'],
]);

// Read the actual installed version behind each emitted chunk, including lazy routes.
// Ignore virtual modules and local workspace sources.
export function thirdPartyNotices(): Plugin {
  return {
    name: 'third-party-notices',
    apply: 'build',
    generateBundle(_, bundle) {
      const roots = new Set<string>();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const [id, mod] of Object.entries(chunk.modules)) {
          if (!mod.renderedLength || id.startsWith('\0')) continue;
          const match = id.replaceAll('\\', '/').match(/^(.+\/node_modules\/(?:@[^/]+\/)?[^/]+)\//);
          if (match) roots.add(match[1]);
        }
      }
      const sections = new Set<string>();
      let firebase = false;
      for (const root of roots) {
        const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
        const files = readdirSync(root, { withFileTypes: true })
          .filter(f => f.isFile() && /^(licen[cs]e|notice|copying)(\.(md|txt))?$/i.test(f.name))
          .map(f => f.name).sort();
        const texts = files.map(file => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n').trim());
        if (!files.some(f => /^(licen[cs]e|copying)/i.test(f))) {
          if (firebaseVersions.get(pkg.name) === pkg.version && pkg.license === 'Apache-2.0') {
            firebase = true;
            texts.push('See the Firebase JavaScript SDK license below.');
          } else {
            this.error('Review missing license text for ' + pkg.name + '@' + pkg.version);
          }
        }
        sections.add([pkg.name + '@' + pkg.version + ' (' + pkg.license + ')', ...texts].join('\n\n'));
      }
      if (!sections.size) this.error('No third-party package notices found');
      const entries = [...sections].sort();
      if (firebase) {
        // Upstream firebase@11.10.0, git blob 4627db48cf644e15e1ff9bc70b6bc810d9620c63.
        entries.push('Firebase JavaScript SDK\n\n' +
          readFileSync(new URL('./firebase-LICENSE.txt', import.meta.url), 'utf8').trim());
      }
      // MUI's package license covers the wrapper code. Include the artwork license too.
      entries.push('Material Icons by Google (Apache-2.0)\n\n' +
        readFileSync(new URL('./material-icons-LICENSE.txt', import.meta.url), 'utf8').trim());
      this.emitFile({
        type: 'asset',
        fileName: 'third-party-notices.txt',
        source: entries.join('\n\n' + '='.repeat(72) + '\n\n') + '\n',
      });
    },
  };
}
