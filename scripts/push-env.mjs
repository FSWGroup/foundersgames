/**
 * Copies the settings from .env.local up to the live Netlify site, so the
 * deployed app uses the same password, secrets, and email settings as your
 * local copy.  Run: npm run push-settings
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const KEYS = [
  'ADMIN_PASSWORD',
  'SESSION_SECRET',
  'CRON_SECRET',
  'EVENT_TIMEZONE',
  'PUBLIC_BASE_URL',
  'RESEND_API_KEY',
  'REMINDER_FROM',
];

const file = path.join(process.cwd(), '.env.local');
if (!fs.existsSync(file)) {
  console.error('No .env.local found. Nothing to push.');
  process.exit(1);
}

const env = {};
for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}

if (env.ADMIN_PASSWORD === 'founders2026') {
  console.error('\n  Refusing to push: ADMIN_PASSWORD is still the default.');
  console.error('  Open .env.local, set a real password, then run this again.\n');
  process.exit(1);
}

const netlify = process.platform === 'win32' ? 'netlify.cmd' : 'netlify';
let pushed = 0;

for (const key of KEYS) {
  const value = env[key];
  if (!value) {
    console.log(`  skipped ${key} (empty)`);
    continue;
  }
  // Pushing the local address would put "localhost" links inside every reminder
  // email. Netlify supplies the real address at runtime, so just leave it unset.
  if (key === 'PUBLIC_BASE_URL' && /localhost|127\.0\.0\.1/.test(value)) {
    console.log(`  skipped ${key} (points at your own computer)`);
    continue;
  }
  const res = spawnSync(netlify, ['env:set', key, value, '--force'], {
    stdio: ['ignore', 'ignore', 'inherit'],
    shell: process.platform === 'win32',
  });
  if (res.status === 0) {
    console.log(`  set ${key}`);
    pushed++;
  } else {
    console.error(`  FAILED ${key} — is this folder linked to a site yet?`);
    process.exit(res.status ?? 1);
  }
}

console.log(`\nDone. ${pushed} setting${pushed === 1 ? '' : 's'} pushed to Netlify.`);
console.log('Run "npm run deploy" to publish with the new settings.\n');
