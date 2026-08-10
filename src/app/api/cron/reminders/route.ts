import { NextResponse } from 'next/server';
import { dueReminders, emailConfigured, sendReminder } from '@/lib/reminders';

export const dynamic = 'force-dynamic';

/**
 * Fires any reminder whose send date has arrived. Point a scheduler at this once
 * a day (Vercel Cron, GitHub Actions, Task Scheduler, cron) once the app is hosted:
 *
 *   GET /api/cron/reminders?key=<CRON_SECRET>
 *
 * Safe to call repeatedly — a reminder is only ever sent once.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: 'CRON_SECRET is not set, so this endpoint is disabled.' },
      { status: 503 }
    );
  }

  const key = new URL(req.url).searchParams.get('key');
  const auth = req.headers.get('authorization');
  if (key !== secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 401 });
  }

  if (!emailConfigured()) {
    return NextResponse.json(
      {
        error:
          'No mail provider configured. Set RESEND_API_KEY and REMINDER_FROM, or send reminders from the admin console.',
      },
      { status: 503 }
    );
  }

  const due = await dueReminders();
  const results = [];
  for (const reminder of due) {
    results.push({ kind: reminder.kind, ...(await sendReminder(reminder.kind)) });
  }

  return NextResponse.json({ ok: true, due: due.length, results });
}
