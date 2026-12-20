import { thirdPartyNotices } from './thirdPartyNotices';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), thirdPartyNotices()],
  resolve: {
    dedupe: ['zod'],
  },
});
