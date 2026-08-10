import { mutate, nowStamp, readData } from './store';
import { getBoard, getEvent } from './queries';
import type { Reminder } from './types';

/**
 * Two reminders go out for every Founders Games: one five days ahead so people
 * still have time to shop, and one the day before.
 */
export const REMINDER_PLAN = [
  { kind: 'five_day', label: 'Five days out', offset_days: 5 },
  { kind: 'one_day', label: 'The day before', offset_days: 1 },
] as const;

export function publicBaseUrl(): string {
  const raw =
    process.env.PUBLIC_BASE_URL ||
    process.env.URL || // Netlify sets this to the site's primary address
    'http://localhost:3100';
  return raw.replace(/\/+$/, '');
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.REMINDER_FROM);
}

function shiftIsoDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  const t = Date.UTC(y, m - 1, d) - days * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * Today's date in the event's own timezone. Using UTC here would roll over at
 * 8pm Eastern, firing the day-before reminder two evenings early.
 */
export function todayIso(): string {
  const tz = process.env.EVENT_TIMEZONE || 'America/New_York';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Keeps the two scheduled entries in step with the event date. Rewrites the send
 * date of anything not already sent, so moving the event moves its reminders.
 */
export async function syncSchedule(): Promise<Reminder[]> {
  return mutate((d) => {
    const iso = d.event.event_date_iso;
    for (const plan of REMINDER_PLAN) {
      const sendOn = iso ? shiftIsoDate(iso, plan.offset_days) : '';
      const existing = d.reminders.find((r) => r.kind === plan.kind);
      if (!existing) {
        d.reminders.push({
          id: d.nextId++,
          kind: plan.kind,
          label: plan.label,
          offset_days: plan.offset_days,
          send_on: sendOn,
          sent_at: null,
          sent_count: 0,
          last_error: '',
        });
      } else if (!existing.sent_at && existing.send_on !== sendOn) {
        existing.send_on = sendOn;
        existing.label = plan.label;
      }
    }
    return [...d.reminders].sort((a, b) => b.offset_days - a.offset_days);
  });
}

export async function listReminders(): Promise<Reminder[]> {
  return syncSchedule();
}

export async function dueReminders(today = todayIso()): Promise<Reminder[]> {
  const list = await listReminders();
  return list.filter((r) => !r.sent_at && r.send_on && r.send_on <= today);
}

export type Recipient = { name: string; email: string; bringing: string };

/** Everyone who signed up and left an email, deduplicated by address. */
export async function recipients(): Promise<Recipient[]> {
  const d = await readData();
  const slotTitle = new Map(d.slots.map((s) => [s.id, s.title]));

  const byEmail = new Map<string, Recipient>();
  for (const s of [...d.signups].sort((a, b) => a.id - b.id)) {
    const email = s.email.trim().toLowerCase();
    if (!email.includes('@')) continue;
    const title = slotTitle.get(s.slot_id) ?? 'your item';
    const bringing = s.item ? `${s.item} (${title})` : title;
    const prev = byEmail.get(email);
    byEmail.set(email, {
      name: prev?.name ?? s.name,
      email,
      bringing: prev ? `${prev.bringing}; ${bringing}` : bringing,
    });
  }
  return [...byEmail.values()];
}

export async function signupsMissingEmail(): Promise<number> {
  const d = await readData();
  return d.signups.filter((s) => !s.email.trim().includes('@')).length;
}

export async function openSpots(): Promise<
  Array<{ category: string; title: string; open: number }>
> {
  const board = await getBoard();
  return board.flatMap((cat) =>
    cat.slots
      .filter((s) => s.remaining > 0)
      .map((s) => ({ category: cat.name, title: s.title, open: s.remaining }))
  );
}

function whenPhrase(offsetDays: number): string {
  return offsetDays === 1 ? 'tomorrow' : `in ${offsetDays} days`;
}

export async function subjectFor(reminder: Reminder): Promise<string> {
  const event = await getEvent();
  const name = `${event.title} ${event.subtitle}`.trim();
  if (reminder.offset_days === 1) return `Tomorrow: ${name}`;
  const phrase = whenPhrase(reminder.offset_days);
  return `${phrase[0].toUpperCase()}${phrase.slice(1)} — ${name}`;
}

/** The personalised note that goes to one neighbour. */
export async function bodyFor(reminder: Reminder, to?: Recipient): Promise<string> {
  const event = await getEvent();
  const lines: string[] = [];

  lines.push(to ? `Hi ${to.name.split(' ')[0]},` : 'Neighbors,');
  lines.push('');
  lines.push(
    `The ${event.title} ${event.subtitle} are ${whenPhrase(reminder.offset_days)} — ` +
      `${event.event_date}${event.event_time ? ` at ${event.event_time}` : ''}.`
  );
  if (event.location) lines.push(`Where: ${event.location}`);
  if (event.after_party) lines.push(`After party: ${event.after_party}`);
  lines.push('');

  if (to?.bringing) {
    lines.push(`You are down for: ${to.bringing}`);
    lines.push('');
  }

  const open = await openSpots();
  if (open.length > 0) {
    const total = open.reduce((n, o) => n + o.open, 0);
    lines.push(
      `${total} spot${total === 1 ? '' : 's'} still need${total === 1 ? 's' : ''} a neighbor:`
    );
    for (const o of open) lines.push(`  · ${o.category} — ${o.open} open`);
    lines.push('');
  }

  lines.push(
    'Bring your own drinks if you have a preference, or help yourself to the light beers we will have on hand for the games.'
  );
  lines.push('');
  lines.push(`The full list: ${publicBaseUrl()}/roster`);
  lines.push(`Change what you are bringing: ${publicBaseUrl()}/`);
  if (event.host_contact) {
    lines.push('');
    lines.push(`Questions: ${event.host_contact}`);
  }

  return lines.join('\n');
}

type SendResult = {
  mode: 'sent' | 'manual';
  attempted: number;
  delivered: number;
  failures: string[];
  /** True when nothing got through, so the reminder stays queued for the next run. */
  retryScheduled: boolean;
};

async function sendOne(
  to: Recipient,
  subject: string,
  text: string,
  replyTo: string
): Promise<void> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.REMINDER_FROM,
      to: [to.email],
      reply_to: replyTo || undefined,
      subject,
      text,
    }),
  });
  if (!res.ok) {
    throw new Error(`${to.email}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
}

/**
 * Sends a reminder to everyone with an email on file and records the outcome.
 * Without a mail provider configured this marks the reminder done and hands the
 * organizer the text to send themselves, rather than silently doing nothing.
 */
export async function sendReminder(kind: string): Promise<SendResult> {
  const all = await listReminders();
  const reminder = all.find((r) => r.kind === kind);
  if (!reminder) throw new Error('Unknown reminder.');

  const list = await recipients();
  const subject = await subjectFor(reminder);
  const event = await getEvent();
  const failures: string[] = [];
  let delivered = 0;

  if (emailConfigured()) {
    for (const to of list) {
      try {
        await sendOne(to, subject, await bodyFor(reminder, to), event.host_contact);
        delivered++;
      } catch (err) {
        failures.push(err instanceof Error ? err.message : String(err));
      }
    }
  }

  // If every single send failed, leave the reminder unsent so the next daily run
  // retries it. A provider outage should not silently swallow a reminder.
  const totalFailure = emailConfigured() && list.length > 0 && delivered === 0;
  const errorText = failures.slice(0, 3).join(' | ');

  await mutate((d) => {
    const r = d.reminders.find((x) => x.kind === kind);
    if (!r) return;
    r.last_error = errorText;
    if (totalFailure) {
      r.sent_count = 0;
    } else {
      r.sent_at = nowStamp();
      r.sent_count = delivered;
    }
  });

  return {
    mode: emailConfigured() ? 'sent' : 'manual',
    attempted: list.length,
    delivered,
    failures,
    retryScheduled: totalFailure,
  };
}

export async function markSent(kind: string, sent: boolean) {
  await mutate((d) => {
    const r = d.reminders.find((x) => x.kind === kind);
    if (!r) return;
    if (sent) {
      r.sent_at = nowStamp();
    } else {
      r.sent_at = null;
      r.sent_count = 0;
    }
  });
}
