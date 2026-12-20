// Pipe short CLI output directly here on a trusted operator machine. On
// unexpected input, report only the failure, never a line from the response.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function emptySandboxEnvironment(text, expected) {
  if (!['development', 'preview'].includes(expected)) return false;
  const lines = text.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return lines.length === 2 && lines[0] === 'Environment: ' + expected &&
    lines[1] === 'No variables found for this environment.';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!emptySandboxEnvironment(readFileSync(0, 'utf8'), process.argv[2])) {
    console.error('Review Expo scope, variables and CLI output format privately.');
    process.exitCode = 1;
  } else {
    console.log('Empty Expo sandbox environment confirmed.');
  }
}
