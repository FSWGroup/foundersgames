'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Reminder } from '@/lib/types';

export type ReminderView = Reminder & {
  subject: string;
  body: string;
  isDue: boolean;
};

export function RemindersTab({
  reminders,
  recipientCount,
  missingEmail,
  emailReady,
  today,
  eventIso,
}: {
  reminders: ReminderView[];
  recipientCount: number;
  missingEmail: number;
  emailReady: boolean;
  today: string;
  eventIso: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [copied, setCopied] = useState('');

  const daysToEvent = eventIso
    ? Math.round((Date.parse(eventIso) - Date.parse(today)) / 86_400_000)
    : null;

  async function call(action: string, kind: string) {
    setBusy(kind + action);
    setNote(null);
    const res = await fetch('/api/admin/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, kind }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy('');
    if (!res.ok) {
      setNote({ kind: 'bad', text: data.error || 'That did not work.' });
      return;
    }
    if (action === 'send') {
      const r = data.result;
      setNote(
        r.mode === 'sent'
          ? {
              kind: r.failures.length ? 'bad' : 'ok',
              text: r.retryScheduled
                ? `Nothing got through — the reminder is still queued and will retry. ${r.failures.join(' | ')}`
                : `Emailed ${r.delivered} of ${r.attempted} neighbors.${
                    r.failures.length ? ` Problems: ${r.failures.join(' | ')}` : ''
                  }`,
            }
          : {
              kind: 'ok',
              text: 'Marked as sent. No mail provider is connected, so copy the message below and send it yourself.',
            }
      );
    }
    router.refresh();
  }

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-club-900">Reminder schedule</h2>
            <p className="mt-1 text-sm text-ink-500">
              Two reminders go out automatically: five days before the games and again the day
              before.
            </p>
          </div>
          {daysToEvent !== null && (
            <div className="text-right">
              <p className="font-display text-3xl font-bold text-club-900 tabular-nums">
                {daysToEvent > 0 ? daysToEvent : 0}
              </p>
              <p className="eyebrow text-ink-500">days to go</p>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Stat label="Will be emailed" value={recipientCount} />
          <Stat label="No email on file" value={missingEmail} />
          <Stat label="Mail provider" value={emailReady ? 'Connected' : 'Not set up'} />
        </div>

        {!emailReady && (
          <p className="mt-4 rounded-md border border-brass-400/40 bg-brass-400/10 px-4 py-3 text-sm text-ink-700">
            <strong className="font-bold text-club-900">Manual mode.</strong> No mail provider is
            connected yet, so nothing sends on its own. On each reminder date the console will hand
            you the finished message and the neighbors&rsquo; addresses to paste into an email or
            the group chat. Connect a provider and it becomes automatic — see the README.
          </p>
        )}

        {note && (
          <p
            className={`mt-4 rounded-md px-4 py-3 text-sm font-bold ${
              note.kind === 'ok'
                ? 'border border-club-600/30 bg-club-600/10 text-club-800'
                : 'border border-cup-500/30 bg-cup-500/10 text-cup-600'
            }`}
          >
            {note.text}
          </p>
        )}
      </section>

      {reminders.map((r) => (
        <section key={r.kind} className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-200 bg-club-900 px-6 py-4 text-ivory-100">
            <div>
              <h3 className="font-display text-lg font-bold">{r.label}</h3>
              <p className="text-sm text-ivory-200">
                {r.send_on ? `Sends ${r.send_on}` : 'No event date set'}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                r.sent_at
                  ? 'bg-brass-400 text-club-950'
                  : r.isDue
                    ? 'bg-cup-500 text-white'
                    : 'bg-club-800 text-ivory-200'
              }`}
            >
              {r.sent_at ? 'Sent' : r.isDue ? 'Due now' : 'Scheduled'}
            </span>
          </div>

          <div className="space-y-4 p-6">
            <div>
              <p className="label">Subject</p>
              <p className="rounded border border-ivory-200 bg-ivory-50 px-3 py-2 text-sm font-bold text-club-900">
                {r.subject}
              </p>
            </div>
            <div>
              <p className="label">Message</p>
              <textarea
                readOnly
                rows={12}
                value={r.body}
                className="field resize-y font-mono text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                className="btn btn-ghost"
                onClick={() => copy(`${r.subject}\n\n${r.body}`, `msg-${r.kind}`)}
              >
                {copied === `msg-${r.kind}` ? 'Copied' : 'Copy message'}
              </button>
              <a className="btn btn-ghost" href="/api/admin/export">
                Export addresses (CSV)
              </a>
              {r.sent_at ? (
                <button
                  className="btn btn-danger ml-auto"
                  disabled={busy !== ''}
                  onClick={() => call('reset', r.kind)}
                >
                  Mark as not sent
                </button>
              ) : (
                <button
                  className="btn btn-primary ml-auto"
                  disabled={busy !== ''}
                  onClick={() => call('send', r.kind)}
                >
                  {busy === `${r.kind}send`
                    ? 'Working…'
                    : emailReady
                      ? 'Send now'
                      : 'Mark as sent'}
                </button>
              )}
            </div>

            {r.sent_at && (
              <p className="text-xs text-ink-500">
                Sent {r.sent_at} UTC
                {r.sent_count > 0 && ` · ${r.sent_count} email${r.sent_count === 1 ? '' : 's'}`}
                {r.last_error && ` · problems: ${r.last_error}`}
              </p>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border border-ivory-200 px-4 py-3">
      <p className="eyebrow text-ink-500">{label}</p>
      <p className="mt-1 font-display text-xl font-bold text-club-900">{value}</p>
    </div>
  );
}
