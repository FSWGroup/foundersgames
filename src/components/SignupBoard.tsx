'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { CategoryWithSlots, SlotWithSignups } from '@/lib/types';
import { CategoryIcon } from './CategoryIcon';

const MINE_KEY = 'fg.my-signups';

type Mine = Record<string, { token: string; name: string }>;

function readMine(): Mine {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(MINE_KEY) || '{}') as Mine;
  } catch {
    return {};
  }
}

function rememberMine(id: number, token: string, name: string) {
  const mine = readMine();
  mine[String(id)] = { token, name };
  window.localStorage.setItem(MINE_KEY, JSON.stringify(mine));
}

export function SignupBoard({
  board,
  open,
}: {
  board: CategoryWithSlots[];
  open: boolean;
}) {
  const router = useRouter();
  const [active, setActive] = useState<SlotWithSignups | null>(null);
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [mine, setMine] = useState<Mine>({});
  const [toast, setToast] = useState<{ text: string; href?: string } | null>(null);

  useEffect(() => setMine(readMine()), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 9000);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board
      .map((cat) => ({
        ...cat,
        slots: cat.slots.filter((slot) => {
          if (onlyOpen && slot.remaining === 0) return false;
          if (!q) return true;
          const hay = [
            cat.name,
            slot.title,
            slot.description,
            ...slot.signups.flatMap((s) => [s.name, s.item, s.notes]),
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        }),
      }))
      .filter((cat) => cat.slots.length > 0);
  }, [board, query, onlyOpen]);

  const totals = useMemo(() => {
    const needed = board.reduce((n, c) => n + c.needed, 0);
    const filled = board.reduce((n, c) => n + c.filled, 0);
    return { needed, filled, pct: needed ? Math.round((filled / needed) * 100) : 0 };
  }, [board]);

  function handleSaved(res: { id: number; token: string; name: string; manageUrl: string }) {
    rememberMine(res.id, res.token, res.name);
    setMine(readMine());
    setActive(null);
    setToast({
      text: `Thank you, ${res.name.split(' ')[0]} — you are on the board.`,
      href: res.manageUrl,
    });
    router.refresh();
  }

  return (
    <div id="categories" className="scroll-mt-20">
      {/* ---- control bar ---- */}
      <div className="no-print sticky top-[73px] z-20 -mx-5 mb-8 border-y border-ivory-200 bg-ivory-50/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              className="field pl-9"
              placeholder="Search dishes, supplies, or neighbors…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search the sign-up sheet"
            />
          </div>

          <label className="flex cursor-pointer select-none items-center gap-2 rounded-md border border-ivory-300 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700 transition hover:border-brass-400">
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
              className="h-4 w-4 accent-club-700"
            />
            Only spots still open
          </label>

          <div className="hidden items-center gap-3 md:flex">
            <div className="h-2 w-40 overflow-hidden rounded-full bg-ivory-200">
              <div
                className="h-full rounded-full bg-club-600 transition-all duration-500"
                style={{ width: `${Math.min(100, totals.pct)}%` }}
              />
            </div>
            <span className="text-sm font-bold text-club-800 tabular-nums">
              {totals.filled}/{totals.needed} spots claimed
            </span>
          </div>
        </div>
      </div>

      {/* ---- category jump rail ---- */}
      <nav className="no-print mb-10 flex flex-wrap gap-2">
        {board.map((cat) => (
          <a
            key={cat.id}
            href={`#cat-${cat.id}`}
            className="group flex items-center gap-2 rounded-full border border-ivory-300 bg-white px-4 py-2 text-sm font-bold text-club-800 shadow-sm transition hover:border-brass-400 hover:bg-ivory-100"
          >
            <CategoryIcon name={cat.icon} className="h-4 w-4 text-brass-600" />
            {cat.name}
            <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-xs font-bold text-ink-500 tabular-nums group-hover:bg-white">
              {cat.filled}/{cat.needed}
            </span>
          </a>
        ))}
      </nav>

      {filtered.length === 0 && (
        <p className="card p-10 text-center text-ink-500">
          Nothing matches that search. Try a different word, or clear the filters.
        </p>
      )}

      <div className="space-y-14">
        {filtered.map((cat) => (
          <CategorySection
            key={cat.id}
            cat={cat}
            mine={mine}
            open={open}
            onPick={setActive}
          />
        ))}
      </div>

      {active && (
        <SignupModal
          slot={active}
          onClose={() => setActive(null)}
          onSaved={handleSaved}
        />
      )}

      {toast && (
        <div className="no-print fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md animate-fade-up rounded-lg border border-club-700 bg-club-900 p-4 text-ivory-100 shadow-lift">
          <div className="flex items-start gap-3">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-brass-300" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flex-1 text-sm">
              <p className="font-bold">{toast.text}</p>
              {toast.href && (
                <p className="mt-1 text-ivory-200">
                  Need to change it later?{' '}
                  <Link href={toast.href} className="font-bold text-brass-300 underline">
                    Save your private edit link
                  </Link>
                  .
                </p>
              )}
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-ivory-200 transition hover:text-white"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CategorySection({
  cat,
  mine,
  open,
  onPick,
}: {
  cat: CategoryWithSlots;
  mine: Mine;
  open: boolean;
  onPick: (s: SlotWithSignups) => void;
}) {
  const pct = cat.needed ? Math.round((cat.filled / cat.needed) * 100) : 0;
  return (
    <section id={`cat-${cat.id}`} className="scroll-mt-32">
      <div className="mb-5 flex items-end justify-between gap-6 border-b border-ivory-300 pb-4">
        <div className="flex items-start gap-4">
          <span className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brass-400/60 bg-white text-club-700 shadow-sm">
            <CategoryIcon name={cat.icon} className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-3xl font-bold text-club-900">{cat.name}</h2>
            {cat.blurb && <p className="mt-1 max-w-2xl text-ink-700">{cat.blurb}</p>}
          </div>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <p className="font-display text-2xl font-bold text-club-800 tabular-nums">{pct}%</p>
          <p className="eyebrow text-ink-500">covered</p>
        </div>
      </div>

      <div className="grid gap-4">
        {cat.slots.map((slot) => (
          <SlotCard key={slot.id} slot={slot} mine={mine} open={open} onPick={onPick} />
        ))}
      </div>
    </section>
  );
}

function SlotCard({
  slot,
  mine,
  open,
  onPick,
}: {
  slot: SlotWithSignups;
  mine: Mine;
  open: boolean;
  onPick: (s: SlotWithSignups) => void;
}) {
  const full = slot.remaining === 0;
  return (
    <article
      className={`card overflow-hidden transition hover:shadow-lift ${
        full ? 'border-l-4 border-l-club-600' : 'border-l-4 border-l-brass-400'
      }`}
    >
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h3 className="font-display text-xl font-bold text-club-900">{slot.title}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                full
                  ? 'bg-club-800 text-ivory-100'
                  : 'bg-brass-400/20 text-brass-600 ring-1 ring-inset ring-brass-400/40'
              }`}
            >
              {full ? 'Covered' : `${slot.remaining} of ${slot.spots_needed} open`}
            </span>
          </div>
          {slot.description && <p className="mt-1.5 text-sm text-ink-700">{slot.description}</p>}

          {slot.signups.length > 0 ? (
            <ul className="mt-4 space-y-2 border-t border-dashed border-ivory-300 pt-4">
              {slot.signups.map((s) => {
                const isMine = Boolean(mine[String(s.id)]);
                return (
                  <li key={s.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass-400" />
                    <div className="min-w-0">
                      <span className="font-bold text-club-900">{s.name}</span>
                      {isMine && (
                        <span className="ml-2 rounded bg-club-800 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ivory-100">
                          You
                        </span>
                      )}
                      {s.quantity > 1 && (
                        <span className="ml-2 text-xs font-bold text-ink-500">×{s.quantity}</span>
                      )}
                      {s.item && <span className="text-ink-700"> — {s.item}</span>}
                      {s.notes && (
                        <p className="mt-0.5 text-[13px] italic text-ink-500">“{s.notes}”</p>
                      )}
                      {isMine && (
                        <Link
                          href={`/manage/${mine[String(s.id)].token}`}
                          className="mt-0.5 inline-block text-xs font-bold text-club-600 underline hover:text-club-800"
                        >
                          Edit or cancel your sign-up
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 border-t border-dashed border-ivory-300 pt-4 text-sm italic text-ink-500">
              No one yet — be the first to claim it.
            </p>
          )}
        </div>

        <div className="no-print shrink-0 sm:pt-1">
          <button
            className={full ? 'btn btn-ghost w-full sm:w-auto' : 'btn btn-brass w-full sm:w-auto'}
            onClick={() => onPick(slot)}
            disabled={!open}
            title={!open ? 'Sign-ups are closed' : undefined}
          >
            {full ? 'Add anyway' : 'Sign up'}
          </button>
        </div>
      </div>
    </article>
  );
}

function SignupModal({
  slot,
  onClose,
  onSaved,
}: {
  slot: SlotWithSignups;
  onClose: () => void;
  onSaved: (r: { id: number; token: string; name: string; manageUrl: string }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const form = new FormData(e.currentTarget);
    const payload = {
      slot_id: slot.id,
      name: String(form.get('name') || ''),
      email: String(form.get('email') || ''),
      phone: String(form.get('phone') || ''),
      item: String(form.get('item') || ''),
      notes: String(form.get('notes') || ''),
      quantity: Number(form.get('quantity') || 1),
    };
    if (!payload.name.trim()) {
      setError('Please tell us your name.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/signups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      onSaved(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-club-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-title"
        className="relative max-h-[92vh] w-full max-w-lg animate-fade-up overflow-y-auto rounded-t-xl bg-ivory-50 shadow-lift sm:rounded-xl"
      >
        <div className="border-b border-club-800 bg-club-900 px-6 py-5 text-ivory-100">
          <p className="eyebrow text-brass-300">Claim a spot</p>
          <h3 id="signup-title" className="mt-1 font-display text-2xl font-bold">
            {slot.title}
          </h3>
          {slot.description && <p className="mt-1 text-sm text-ivory-200">{slot.description}</p>}
        </div>

        <form onSubmit={submit} className="space-y-4 px-6 py-6">
          <div>
            <label className="label" htmlFor="su-name">
              Your name <span className="text-cup-500">*</span>
            </label>
            <input id="su-name" name="name" className="field" required autoFocus placeholder="Jane Founder" />
          </div>

          <div>
            <label className="label" htmlFor="su-item">
              What are you bringing?
            </label>
            <input
              id="su-item"
              name="item"
              className="field"
              placeholder="Grandma's buffalo chicken dip"
            />
            <p className="mt-1 text-xs text-ink-500">
              Be specific so we don&rsquo;t end up with nine pasta salads.
            </p>
          </div>

          <div>
            <label className="label" htmlFor="su-notes">
              Notes for the group
            </label>
            <textarea
              id="su-notes"
              name="notes"
              rows={3}
              className="field resize-y"
              placeholder="Gluten free · needs an outlet for the slow cooker · arriving around noon"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="su-qty">
                Spots taken
              </label>
              <input
                id="su-qty"
                name="quantity"
                type="number"
                min={1}
                max={20}
                defaultValue={1}
                className="field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="su-email">
                Email{' '}
                <span className="font-normal normal-case tracking-normal text-ink-500">
                  (private — for reminders)
                </span>
              </label>
              <input id="su-email" name="email" type="email" className="field" placeholder="jane@email.com" />
              <p className="mt-1 text-xs text-ink-500">
                We send two reminders: five days before the games, and the day before.
              </p>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="su-phone">
              Phone <span className="font-normal normal-case tracking-normal text-ink-500">(private)</span>
            </label>
            <input id="su-phone" name="phone" className="field" placeholder="(555) 555-0134" />
          </div>

          <p className="rounded-md border border-ivory-300 bg-white px-3 py-2 text-xs text-ink-500">
            Your name, dish, and notes are visible to the neighborhood. Your email and phone are
            only visible to the host, and are used for event reminders.
          </p>

          {error && (
            <p className="rounded-md border border-cup-500/30 bg-cup-500/10 px-3 py-2 text-sm font-semibold text-cup-600">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
              {busy ? 'Saving…' : 'Put me down for it'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
