import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { markSent, sendReminder } from '@/lib/reminders';

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { action?: string; kind?: string };
  const kind = String(body.kind ?? '');
  if (!kind) return NextResponse.json({ error: 'Which reminder?' }, { status: 400 });

  try {
    if (body.action === 'send') {
      return NextResponse.json({ ok: true, result: await sendReminder(kind) });
    }
    if (body.action === 'mark-sent') {
      await markSent(kind, true);
      return NextResponse.json({ ok: true });
    }
    if (body.action === 'reset') {
      await markSent(kind, false);
      return NextResponse.json({ ok: true });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Reminder failed.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ error: 'Unknown reminder action.' }, { status: 400 });
}
