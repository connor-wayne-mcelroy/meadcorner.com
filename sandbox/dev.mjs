// Runs inside the isolated development image with apps/api as cwd.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const web = await createServer({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envFile: false,
  server: {
    host: '0.0.0.0',
    port: 5180,
    strictPort: true,
    cors: false,
    proxy: { '^/api/': { target: 'http://127.0.0.1:5181', changeOrigin: false } },
    headers: {
      'Content-Security-Policy': [
        "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: http://127.0.0.1:9199",
        "connect-src 'self' ws://127.0.0.1:5180 http://127.0.0.1:9099 http://127.0.0.1:9199",
        "frame-ancestors 'none'", "form-action 'self'", "base-uri 'none'",
      ].join('; '),
    },
  },
});
await web.listen();

// Keep the encryption key stable while the API reloads.
const api = spawn('node_modules/.bin/tsx', [
  'watch', '--clear-screen=false', '--include', 'src/**/*.ts',
  '--include', '../../packages/brewing/*.ts', 'start.mjs', '--dev',
], {
  stdio: 'inherit',
  env: { ...process.env, SANDBOX_RUN: randomBytes(12).toString('hex'), SANDBOX_SESSION_KEY: randomBytes(32).toString('hex') },
});
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => api.kill(signal));
api.once('exit', async code => {
  await web.close();
  process.exitCode = code ?? 1;
});
