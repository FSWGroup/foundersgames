/**
 * Netlify scheduled function. Runs once a day and asks the app whether a
 * reminder is due; the app decides and makes sure each one only ever sends once.
 *
 * 13:00 UTC is 9am Eastern in summer, 8am in winter.
 */
export default async () => {
  const base = process.env.PUBLIC_BASE_URL || process.env.URL;
  const key = process.env.CRON_SECRET;

  if (!base || !key) {
    console.log('daily-reminders: PUBLIC_BASE_URL/URL or CRON_SECRET missing — nothing to do.');
    return new Response('not configured', { status: 200 });
  }

  const res = await fetch(`${base.replace(/\/+$/, '')}/api/cron/reminders`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  const body = await res.text();
  console.log(`daily-reminders: ${res.status} ${body}`);

  return new Response(body, { status: 200 });
};

export const config = {
  schedule: '0 13 * * *',
};
