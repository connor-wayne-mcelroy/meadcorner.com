// These tests truncate tables. Accept only an explicit, local test database,
// without connection options that can override the host or database name.
export function testDatabaseUrl(value: string | undefined): string {
  if (!value) return '';
  const local = /^postgres(?:ql)?:\/\/(?:[^\s\\/?#@]+@)?(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/[a-zA-Z0-9_]+_test$/;
  if (!local.test(value) || value.trim() !== value) {
    throw new Error('TEST_DATABASE_URL must name a disposable loopback database ending in _test without URL options');
  }
  return value;
}
