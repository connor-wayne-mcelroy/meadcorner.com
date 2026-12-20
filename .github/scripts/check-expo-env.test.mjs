import assert from 'node:assert/strict';
import test from 'node:test';
import { emptySandboxEnvironment } from './check-expo-env.mjs';

test('verify the expected Expo environment and reject inherited variables or incomplete responses', () => {
  const text = 'Environment: preview\r\nNo variables found for this environment.\r\n';
  assert.ok(emptySandboxEnvironment(text, 'preview'));
  assert.ok(emptySandboxEnvironment(text.replace('preview', 'development'), 'development'));
  assert.ok(!emptySandboxEnvironment(text, 'development'));
  assert.ok(!emptySandboxEnvironment(text.replace('preview', 'production'), 'production'));
  for (const bad of ['', 'Environment: preview', text + 'EXPO_PUBLIC_API_URL=example', 'not signed in']) {
    assert.ok(!emptySandboxEnvironment(bad, 'preview'));
  }
});
