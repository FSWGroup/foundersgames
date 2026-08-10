/**
 * Wipes every sign-up but keeps the categories, items, and event details.
 * Handy for a dry run before the real link goes out.  Run: npm run clear-signups
 *
 * This edits the LOCAL data file. To clear sign-ups on the live Netlify site, use
 * Remove on each row in the admin console's Sign-ups tab.
 */
import fs from 'node:fs';
import path from 'node:path';

const file = path.join(process.cwd(), 'data', 'founders-games.json');
if (!fs.existsSync(file)) {
  console.log('No local data file yet — nothing to clear.');
  process.exit(0);
}

const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const before = data.signups.length;
data.signups = [];
for (const r of data.reminders ?? []) {
  r.sent_at = null;
  r.sent_count = 0;
  r.last_error = '';
}
fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');

console.log(`Cleared ${before} sign-up${before === 1 ? '' : 's'}. Categories and items were kept.`);
