'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Category, EventInfo, Signup, Slot } from '@/lib/types';
import { CategoryIcon, ICON_CHOICES } from './CategoryIcon';
import { RemindersTab, type ReminderView } from './RemindersTab';

type Stats = { people: number; signups: number; spotsNeeded: number; spotsClaimed: number };
type ReminderMeta = {
  recipientCount: number;
  missingEmail: number;
  emailReady: boolean;
  today: string;
};
type Tab = 'overview' | 'signups' | 'sheet' | 'event' | 'reminders' | 'share';

async function act(action: string, data: Record<string, unknown> = {}) {
  const res = await fetch('/api/admin/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'That did not save.');
  }
  return res.json();
}

const TABS: Array<[Tab, string]> = [
  ['overview', 'Overview'],
  ['signups', 'Sign-ups'],
  ['sheet', 'Sign-up sheet'],
  ['event', 'Event details'],
  ['reminders', 'Reminders'],
  ['share', 'Share'],
];

export function AdminConsole({
  event,
  categories,
  slots,
  signups,
  stats,
  reminders,
  reminderMeta,
}: {
  event: EventInfo;
  categories: Category[];
  slots: Slot[];
  signups: Signup[];
  stats: Stats;
  reminders: ReminderView[];
  reminderMeta: ReminderMeta;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);

  async function run(action: string, data?: Record<string, unknown>, message = 'Saved.') {
    try {
      await act(action, data);
      setBanner({ kind: 'ok', text: message });
      router.refresh();
    } catch (e) {
      setBanner({ kind: 'bad', text: e instanceof Error ? e.message : 'Something went wrong.' });
    }
    setTimeout(() => setBanner(null), 4000);
  }

  const shared = { categories, slots, signups, run };

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-brass-600">Committee console</p>
          <h1 className="mt-2 font-display text-4xl font-bold text-club-900">
            {event.title} {event.subtitle}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
              event.signups_open
                ? 'bg-club-600/15 text-club-800 ring-1 ring-inset ring-club-600/30'
                : 'bg-cup-500/10 text-cup-600 ring-1 ring-inset ring-cup-500/30'
            }`}
          >
            {event.signups_open ? 'Sign-ups open' : 'Sign-ups closed'}
          </span>
          <button
            className="btn btn-ghost"
            onClick={() =>
              run(
                'event.update',
                { signups_open: !event.signups_open },
                event.signups_open ? 'Sign-ups are now closed.' : 'Sign-ups are open again.'
              )
            }
          >
            {event.signups_open ? 'Close sign-ups' : 'Reopen sign-ups'}
          </button>
        </div>
      </div>

      <div className="rule-gold my-6" />

      <nav className="mb-8 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              tab === key
                ? 'bg-club-800 text-ivory-100'
                : 'border border-ivory-300 bg-white text-club-800 hover:border-brass-400'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {banner && (
        <div
          className={`mb-6 animate-fade-up rounded-md px-4 py-3 text-sm font-bold ${
            banner.kind === 'ok'
              ? 'border border-club-600/30 bg-club-600/10 text-club-800'
              : 'border border-cup-500/30 bg-cup-500/10 text-cup-600'
          }`}
        >
          {banner.text}
        </div>
      )}

      {tab === 'overview' && <Overview stats={stats} {...shared} />}
      {tab === 'signups' && <SignupsTab {...shared} />}
      {tab === 'sheet' && <SheetTab {...shared} />}
      {tab === 'event' && <EventTab event={event} run={run} />}
      {tab === 'reminders' && (
        <RemindersTab
          reminders={reminders}
          recipientCount={reminderMeta.recipientCount}
          missingEmail={reminderMeta.missingEmail}
          emailReady={reminderMeta.emailReady}
          today={reminderMeta.today}
          eventIso={event.event_date_iso}
        />
      )}
      {tab === 'share' && <ShareTab event={event} />}
    </main>
  );
}

type Shared = {
  categories: Category[];
  slots: Slot[];
  signups: Signup[];
  run: (action: string, data?: Record<string, unknown>, message?: string) => Promise<void>;
};

/* --------------------------------- overview --------------------------------- */

function Overview({ stats, categories, slots, signups }: Shared & { stats: Stats }) {
  // sort_order restarts at 0 inside each category, so walk the categories in
  // order rather than trusting the flat slot list to be globally sorted.
  const open = categories
    .flatMap((cat) => slots.filter((s) => s.category_id === cat.id))
    .map((slot) => {
      const claimed = signups
        .filter((s) => s.slot_id === slot.id)
        .reduce((n, s) => n + Math.max(1, s.quantity), 0);
      return { slot, open: slot.spots_needed - claimed };
    })
    .filter((r) => r.open > 0);

  const recent = [...signups].reverse().slice(0, 8);
  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? '';
  const slotById = new Map(slots.map((s) => [s.id, s]));

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Neighbors', stats.people, 'distinct names on the board'],
          ['Items claimed', stats.signups, 'individual sign-ups'],
          ['Spots filled', `${stats.spotsClaimed} / ${stats.spotsNeeded}`, 'across every category'],
          ['Still open', Math.max(0, stats.spotsNeeded - stats.spotsClaimed), 'need a volunteer'],
        ].map(([label, value, sub]) => (
          <div key={String(label)} className="card p-5">
            <p className="eyebrow text-ink-500">{label as string}</p>
            <p className="mt-2 font-display text-3xl font-bold text-club-900 tabular-nums">
              {value as string}
            </p>
            <p className="mt-1 text-xs text-ink-500">{sub as string}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-display text-xl font-bold text-club-900">Gaps to chase</h2>
          <p className="mt-1 text-sm text-ink-500">
            The list to paste into the neighborhood group chat.
          </p>
          {open.length === 0 ? (
            <p className="mt-4 rounded border border-club-600/30 bg-club-600/10 px-4 py-3 text-sm font-bold text-club-800">
              Every spot is covered. Nothing to chase.
            </p>
          ) : (
            <ul className="mt-4 max-h-96 space-y-1.5 overflow-y-auto pr-1">
              {open.map(({ slot, open: n }) => (
                <li
                  key={slot.id}
                  className="flex items-center justify-between gap-3 rounded border border-ivory-200 px-3 py-2 text-sm"
                >
                  <span>
                    <span className="font-bold text-club-900">{slot.title}</span>
                    <span className="ml-2 text-xs uppercase tracking-wide text-ink-500">
                      {catName(slot.category_id)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-brass-400/20 px-2 py-0.5 text-xs font-bold text-brass-600">
                    {n} open
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <h2 className="font-display text-xl font-bold text-club-900">Latest sign-ups</h2>
          <p className="mt-1 text-sm text-ink-500">Most recent first.</p>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm italic text-ink-500">No one has signed up yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {recent.map((s) => (
                <li key={s.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass-400" />
                  <div>
                    <p>
                      <span className="font-bold text-club-900">{s.name}</span>
                      <span className="text-ink-700"> → {slotById.get(s.slot_id)?.title}</span>
                    </p>
                    {s.item && <p className="text-ink-700">{s.item}</p>}
                    <p className="text-xs text-ink-500">{s.created_at} UTC</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/* --------------------------------- sign-ups --------------------------------- */

function SignupsTab({ categories, slots, signups, run }: Shared) {
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Signup | null>(null);
  const [adding, setAdding] = useState(false);

  const slotById = useMemo(() => new Map(slots.map((s) => [s.id, s])), [slots]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return signups.filter((s) => {
      if (!needle) return true;
      const slot = slotById.get(s.slot_id);
      const cat = slot ? catById.get(slot.category_id) : undefined;
      return [s.name, s.item, s.notes, s.email, s.phone, slot?.title, cat?.name]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [signups, q, slotById, catById]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="field max-w-sm flex-1"
          placeholder="Search names, dishes, notes, email…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn btn-brass" onClick={() => setAdding(true)}>
          Add a sign-up
        </button>
        <a className="btn btn-ghost" href="/api/admin/export">
          Export CSV
        </a>
        <span className="ml-auto text-sm font-bold text-ink-500 tabular-nums">
          {rows.length} of {signups.length}
        </span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-ivory-200 bg-ivory-100 text-left">
              {['Name', 'Item', 'Bringing', 'Notes', 'Qty', 'Contact', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-ink-500">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center italic text-ink-500">
                  Nothing here yet.
                </td>
              </tr>
            )}
            {rows.map((s) => {
              const slot = slotById.get(s.slot_id);
              const cat = slot ? catById.get(slot.category_id) : undefined;
              return (
                <tr key={s.id} className="border-b border-ivory-200 last:border-0 hover:bg-ivory-50">
                  <td className="px-4 py-3 font-bold text-club-900">{s.name}</td>
                  <td className="px-4 py-3">
                    <span className="block text-ink-900">{slot?.title ?? '—'}</span>
                    <span className="text-xs uppercase tracking-wide text-ink-500">{cat?.name}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-700">{s.item || '—'}</td>
                  <td className="max-w-[16rem] px-4 py-3 text-ink-500">{s.notes || '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{s.quantity}</td>
                  <td className="px-4 py-3 text-xs text-ink-500">
                    {s.email && <span className="block">{s.email}</span>}
                    {s.phone && <span className="block">{s.phone}</span>}
                    {!s.email && !s.phone && '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      className="mr-2 text-xs font-bold text-club-600 underline hover:text-club-800"
                      onClick={() => setEditing(s)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-xs font-bold text-cup-600 underline hover:text-cup-500"
                      onClick={() => {
                        if (confirm(`Remove ${s.name}'s sign-up?`))
                          run('signup.delete', { id: s.id }, 'Sign-up removed.');
                      }}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {(editing || adding) && (
        <SignupEditor
          signup={editing}
          categories={categories}
          slots={slots}
          onClose={() => {
            setEditing(null);
            setAdding(false);
          }}
          onSave={async (data) => {
            await run(
              editing ? 'signup.update' : 'signup.create',
              editing ? { id: editing.id, ...data } : data,
              editing ? 'Sign-up updated.' : 'Sign-up added.'
            );
            setEditing(null);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}

function SignupEditor({
  signup,
  categories,
  slots,
  onClose,
  onSave,
}: {
  signup: Signup | null;
  categories: Category[];
  slots: Slot[];
  onClose: () => void;
  onSave: (data: Record<string, unknown>) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={signup ? `Edit ${signup.name}` : 'Add a sign-up'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          await onSave({
            slot_id: Number(f.get('slot_id')),
            name: f.get('name'),
            item: f.get('item'),
            notes: f.get('notes'),
            quantity: Number(f.get('quantity') || 1),
            email: f.get('email'),
            phone: f.get('phone'),
          });
          setBusy(false);
        }}
      >
        <div>
          <label className="label">Item they are covering</label>
          <select name="slot_id" className="field" defaultValue={signup?.slot_id ?? slots[0]?.id}>
            {categories.map((cat) => (
              <optgroup key={cat.id} label={cat.name}>
                {slots
                  .filter((s) => s.category_id === cat.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label">Name</label>
            <input name="name" className="field" defaultValue={signup?.name} required />
          </div>
          <div>
            <label className="label">Spots taken</label>
            <input
              name="quantity"
              type="number"
              min={1}
              max={20}
              className="field"
              defaultValue={signup?.quantity ?? 1}
            />
          </div>
        </div>
        <div>
          <label className="label">Bringing</label>
          <input name="item" className="field" defaultValue={signup?.item} />
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea name="notes" rows={2} className="field resize-y" defaultValue={signup?.notes} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Email</label>
            <input name="email" type="email" className="field" defaultValue={signup?.email} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input name="phone" className="field" defaultValue={signup?.phone} />
          </div>
        </div>
        {signup && (
          <p className="rounded border border-ivory-300 bg-ivory-100 px-3 py-2 text-xs text-ink-500">
            Their private edit link:{' '}
            <code className="font-bold text-club-800">/manage/{signup.edit_token}</code>
          </p>
        )}
        <div className="flex gap-3 pt-1">
          <button className="btn btn-primary flex-1" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------- sign-up sheet ------------------------------- */

function SheetTab({ categories, slots, signups, run }: Shared) {
  const router = useRouter();
  const [newCat, setNewCat] = useState('');

  const claimedFor = (slotId: number) =>
    signups.filter((s) => s.slot_id === slotId).reduce((n, s) => n + Math.max(1, s.quantity), 0);

  /**
   * Swap two neighbours, then renumber the whole list. Stored sort_order values
   * drift out of sync with array positions over time, so rewriting all of them
   * is the only way a swap stays correct.
   */
  async function move(list: Array<{ id: number }>, index: number, dir: -1 | 1, action: string) {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    for (let i = 0; i < next.length; i++) {
      await act(action, { id: next[i].id, sort_order: i });
    }
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <form
        className="card flex flex-wrap items-end gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newCat.trim()) return;
          run('category.create', { name: newCat.trim() }, 'Category added.');
          setNewCat('');
        }}
      >
        <div className="min-w-[220px] flex-1">
          <label className="label">Add a category</label>
          <input
            className="field"
            placeholder="Desserts, Setup Crew, Sunscreen Patrol…"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
          />
        </div>
        <button className="btn btn-brass">Add category</button>
      </form>

      {categories.map((cat, ci) => {
        const catSlots = slots.filter((s) => s.category_id === cat.id);
        return (
          <section key={cat.id} className="card overflow-hidden">
            <CategoryHeader
              cat={cat}
              run={run}
              onUp={() => move(categories, ci, -1, 'category.update')}
              onDown={() => move(categories, ci, 1, 'category.update')}
              canUp={ci > 0}
              canDown={ci < categories.length - 1}
            />

            <div className="divide-y divide-ivory-200">
              {catSlots.map((slot, si) => (
                <SlotRow
                  key={slot.id}
                  slot={slot}
                  claimed={claimedFor(slot.id)}
                  run={run}
                  onUp={() => move(catSlots, si, -1, 'slot.update')}
                  onDown={() => move(catSlots, si, 1, 'slot.update')}
                  canUp={si > 0}
                  canDown={si < catSlots.length - 1}
                />
              ))}
              {catSlots.length === 0 && (
                <p className="px-5 py-6 text-sm italic text-ink-500">
                  No items in this category yet.
                </p>
              )}
            </div>

            <form
              className="flex flex-wrap items-end gap-3 border-t border-ivory-200 bg-ivory-50 px-5 py-4"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const title = String(f.get('title') || '').trim();
                if (!title) return;
                run(
                  'slot.create',
                  {
                    category_id: cat.id,
                    title,
                    description: f.get('description'),
                    spots_needed: Number(f.get('spots_needed') || 1),
                  },
                  'Item added.'
                );
                e.currentTarget.reset();
              }}
            >
              <div className="min-w-[180px] flex-1">
                <label className="label">New item</label>
                <input name="title" className="field" placeholder="Grilled corn" />
              </div>
              <div className="min-w-[180px] flex-[2]">
                <label className="label">Description</label>
                <input name="description" className="field" placeholder="Optional detail for neighbors" />
              </div>
              <div className="w-24">
                <label className="label">Spots</label>
                <input name="spots_needed" type="number" min={1} max={99} defaultValue={1} className="field" />
              </div>
              <button className="btn btn-ghost">Add item</button>
            </form>
          </section>
        );
      })}
    </div>
  );
}

function CategoryHeader({
  cat,
  run,
  onUp,
  onDown,
  canUp,
  canDown,
}: {
  cat: Category;
  run: Shared['run'];
  onUp: () => void;
  onDown: () => void;
  canUp: boolean;
  canDown: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <form
        className="space-y-4 border-b border-ivory-200 bg-ivory-100 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(
            'category.update',
            { id: cat.id, name: f.get('name'), blurb: f.get('blurb'), icon: f.get('icon') },
            'Category updated.'
          );
          setEditing(false);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <label className="label">Category name</label>
            <input name="name" className="field" defaultValue={cat.name} required />
          </div>
          <div>
            <label className="label">Icon</label>
            <select name="icon" className="field" defaultValue={cat.icon}>
              {ICON_CHOICES.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Blurb</label>
          <input name="blurb" className="field" defaultValue={cat.blurb} />
        </div>
        <div className="flex gap-3">
          <button className="btn btn-primary">Save category</button>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-ivory-200 bg-club-900 px-5 py-4 text-ivory-100">
      <CategoryIcon name={cat.icon} className="h-6 w-6 text-brass-300" />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl font-bold">{cat.name}</h2>
        {cat.blurb && <p className="truncate text-sm text-ivory-200">{cat.blurb}</p>}
      </div>
      <div className="flex items-center gap-1 text-xs">
        <IconBtn label="Move up" onClick={onUp} disabled={!canUp}>↑</IconBtn>
        <IconBtn label="Move down" onClick={onDown} disabled={!canDown}>↓</IconBtn>
        <button
          className="rounded px-2.5 py-1.5 font-bold text-ivory-200 hover:bg-club-800 hover:text-brass-300"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <button
          className="rounded px-2.5 py-1.5 font-bold text-cup-400 hover:bg-club-800"
          onClick={() => {
            if (
              confirm(
                `Delete "${cat.name}"? Every item and sign-up inside it will be deleted too. This cannot be undone.`
              )
            )
              run('category.delete', { id: cat.id }, 'Category deleted.');
          }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded px-2 py-1.5 font-bold disabled:opacity-30 enabled:hover:bg-black/10"
    >
      {children}
    </button>
  );
}

function SlotRow({
  slot,
  claimed,
  run,
  onUp,
  onDown,
  canUp,
  canDown,
}: {
  slot: Slot;
  claimed: number;
  run: Shared['run'];
  onUp: () => void;
  onDown: () => void;
  canUp: boolean;
  canDown: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <form
        className="flex flex-wrap items-end gap-3 bg-ivory-100 px-5 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(
            'slot.update',
            {
              id: slot.id,
              title: f.get('title'),
              description: f.get('description'),
              spots_needed: Number(f.get('spots_needed') || 1),
            },
            'Item updated.'
          );
          setEditing(false);
        }}
      >
        <div className="min-w-[180px] flex-1">
          <label className="label">Item</label>
          <input name="title" className="field" defaultValue={slot.title} required />
        </div>
        <div className="min-w-[180px] flex-[2]">
          <label className="label">Description</label>
          <input name="description" className="field" defaultValue={slot.description} />
        </div>
        <div className="w-24">
          <label className="label">Spots</label>
          <input
            name="spots_needed"
            type="number"
            min={1}
            max={99}
            className="field"
            defaultValue={slot.spots_needed}
          />
        </div>
        <button className="btn btn-primary">Save</button>
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </form>
    );
  }

  const full = claimed >= slot.spots_needed;
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-bold text-club-900">{slot.title}</p>
        {slot.description && <p className="text-sm text-ink-500">{slot.description}</p>}
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
          full ? 'bg-club-800 text-ivory-100' : 'bg-brass-400/20 text-brass-600'
        }`}
      >
        {claimed}/{slot.spots_needed}
      </span>
      <div className="flex shrink-0 items-center gap-1 text-xs text-club-800">
        <IconBtn label="Move up" onClick={onUp} disabled={!canUp}>↑</IconBtn>
        <IconBtn label="Move down" onClick={onDown} disabled={!canDown}>↓</IconBtn>
        <button
          className="rounded px-2.5 py-1.5 font-bold hover:bg-ivory-100"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <button
          className="rounded px-2.5 py-1.5 font-bold text-cup-600 hover:bg-ivory-100"
          onClick={() => {
            if (
              confirm(
                claimed > 0
                  ? `"${slot.title}" already has sign-ups. Deleting it removes them too. Continue?`
                  : `Delete "${slot.title}"?`
              )
            )
              run('slot.delete', { id: slot.id }, 'Item deleted.');
          }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

/* -------------------------------- event details -------------------------------- */

function EventTab({ event, run }: { event: EventInfo; run: Shared['run'] }) {
  return (
    <form
      className="card max-w-3xl space-y-5 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(
          'event.update',
          {
            title: f.get('title'),
            subtitle: f.get('subtitle'),
            est_year: f.get('est_year'),
            event_date: f.get('event_date'),
            event_date_iso: f.get('event_date_iso'),
            event_time: f.get('event_time'),
            location: f.get('location'),
            after_party: f.get('after_party'),
            description: f.get('description'),
            tagline: f.get('tagline'),
            host_contact: f.get('host_contact'),
          },
          'Event details updated.'
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <label className="label">Event title</label>
          <input name="title" className="field" defaultValue={event.title} required />
        </div>
        <div>
          <label className="label">Year / subtitle</label>
          <input name="subtitle" className="field" defaultValue={event.subtitle} />
        </div>
        <div>
          <label className="label">Established</label>
          <input name="est_year" className="field" defaultValue={event.est_year} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Date (as shown)</label>
          <input name="event_date" className="field" defaultValue={event.event_date} />
        </div>
        <div>
          <label className="label">Time</label>
          <input name="event_time" className="field" defaultValue={event.event_time} />
        </div>
      </div>
      <div>
        <label className="label">Actual date</label>
        <input
          name="event_date_iso"
          type="date"
          className="field"
          defaultValue={event.event_date_iso}
        />
        <p className="mt-1 text-xs text-ink-500">
          Sets the countdown and the reminder dates. Changing it reschedules any reminder that
          hasn&rsquo;t gone out yet.
        </p>
      </div>
      <div>
        <label className="label">Location</label>
        <input name="location" className="field" defaultValue={event.location} />
      </div>
      <div>
        <label className="label">After party</label>
        <input
          name="after_party"
          className="field"
          placeholder="Whose house, and where"
          defaultValue={event.after_party}
        />
      </div>
      <div>
        <label className="label">Welcome message</label>
        <textarea
          name="description"
          rows={4}
          className="field resize-y"
          defaultValue={event.description}
        />
      </div>
      <div>
        <label className="label">Tagline</label>
        <input name="tagline" className="field" defaultValue={event.tagline} />
        <p className="mt-1 text-xs text-ink-500">
          The line at the bottom of every page. Separate the beats with &ldquo;·&rdquo;.
        </p>
      </div>
      <div>
        <label className="label">Contact shown in the footer</label>
        <input
          name="host_contact"
          className="field"
          placeholder="you@email.com"
          defaultValue={event.host_contact}
        />
      </div>
      <button className="btn btn-primary">Save event details</button>
    </form>
  );
}

/* ----------------------------------- share ----------------------------------- */

function ShareTab({ event }: { event: EventInfo }) {
  const [copied, setCopied] = useState('');
  const origin = typeof window === 'undefined' ? '' : window.location.origin;

  const links: Array<[string, string, string]> = [
    ['Sign-up sheet', `${origin}/`, 'The main link. Send this one to the neighborhood.'],
    ['Who’s bringing what', `${origin}/roster`, 'A clean, printable list of every claimed item.'],
    ['Organizer sign-in', `${origin}/admin`, 'Keep this one to yourself.'],
  ];

  const invite = `${event.title} ${event.subtitle} — the Beer Olympics
${[event.event_date, event.event_time, event.location].filter(Boolean).join('\n')}${
    event.after_party ? `\nAfter party: ${event.after_party}` : ''
  }

Bring a dish to share — what you make is up to you. Bring your own drinks if you
have a preference, or enjoy the light beers we'll have on hand for the games.

Claim your spot here: ${origin}/`;

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <section className="card p-6">
        <h2 className="font-display text-xl font-bold text-club-900">Links</h2>
        <div className="mt-4 space-y-3">
          {links.map(([label, url, help]) => (
            <div key={label} className="rounded border border-ivory-200 p-4">
              <p className="font-bold text-club-900">{label}</p>
              <p className="text-xs text-ink-500">{help}</p>
              <div className="mt-2 flex gap-2">
                <input readOnly value={url} className="field font-mono text-xs" />
                <button className="btn btn-ghost shrink-0" onClick={() => copy(url, label)}>
                  {copied === label ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-xl font-bold text-club-900">Ready-to-send invitation</h2>
        <p className="mt-1 text-sm text-ink-500">Paste into a text, email, or the group chat.</p>
        <textarea readOnly value={invite} rows={8} className="field mt-4 resize-y font-mono text-xs" />
        <button className="btn btn-brass mt-3" onClick={() => copy(invite, 'invite')}>
          {copied === 'invite' ? 'Copied to clipboard' : 'Copy invitation'}
        </button>
      </section>
    </div>
  );
}

/* ----------------------------------- modal ----------------------------------- */

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-club-950/60 backdrop-blur-sm sm:items-center sm:p-6">
      <button className="absolute inset-0 cursor-default" onClick={onClose} tabIndex={-1} aria-label="Close" />
      <div className="relative max-h-[92vh] w-full max-w-xl animate-fade-up overflow-y-auto rounded-t-xl bg-ivory-50 shadow-lift sm:rounded-xl">
        <div className="flex items-center justify-between border-b border-club-800 bg-club-900 px-6 py-4 text-ivory-100">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button onClick={onClose} className="text-ivory-200 hover:text-white" aria-label="Close">
            ✕
          </button>
        </div>
        <div className="px-6 py-6">{children}</div>
      </div>
    </div>
  );
}
