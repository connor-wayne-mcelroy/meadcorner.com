import { defineConfig } from 'vitest/config';

import { testDatabaseUrl } from './src/testDatabase.js';

const testUrl = testDatabaseUrl(process.env.TEST_DATABASE_URL);

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // The *.db.test.ts files share the one TEST_DATABASE_URL database and
    // truncate its tables between tests, so they must not run side by side.
    fileParallelism: !testUrl,
    // Cold imports plus schema migrations can exceed the default ten seconds.
    hookTimeout: testUrl ? 30000 : 10000,
    // Pin both variables before dotenv or any test modules load.
    env: {
      TEST_DATABASE_URL: testUrl,
      DATABASE_URL: testUrl || 'postgres://127.0.0.1:1/disabled_test',
    },
  },
});
