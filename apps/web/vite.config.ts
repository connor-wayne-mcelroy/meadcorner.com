import { thirdPartyNotices } from './thirdPartyNotices';
import { gzipSync } from 'node:zlib';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { configDefaults } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    thirdPartyNotices(),
    {
      name: 'initial-javascript-budget',
      apply: 'build',
      writeBundle(_, bundle) {
        // Count every static dependency once, including modulepreloaded vendors.
        // Moving code between files cannot hide a startup regression.
        const seen = new Set<string>();
        let bytes = 0;
        const visit = (file: string) => {
          const chunk = bundle[file];
          if (seen.has(file) || chunk?.type !== 'chunk') return;
          seen.add(file);
          bytes += gzipSync(chunk.code).length;
          chunk.imports.forEach(visit);
        };
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === 'chunk' && chunk.isEntry) visit(chunk.fileName);
        }
        this.info('Initial JavaScript (gzip) ' + bytes + ' bytes');
        if (bytes > 210_000) this.error('Initial JavaScript exceeds 210 kB gzip. Check eager imports.');
      },
    },
  ],
  // Resolve the form resolver's Zod subpaths from this app even when
  // the deployment's pnpm layout does not hoist optional peers.
  resolve: { dedupe: ['zod'] },
  build: {
    rollupOptions: {
      output: {
        // Cache stable framework code across application releases. Keep storage
        // out of the auth chunk so only photo operations download it.
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/auth/')) return 'firebase-auth';
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-runtime';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
    exclude: [...configDefaults.exclude, 'dist/**'],
  },
})
