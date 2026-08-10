import Link from 'next/link';
import { getBoard, getEvent } from '@/lib/queries';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CategoryIcon } from '@/components/CategoryIcon';

export const dynamic = 'force-dynamic';

/** A clean, printable "who's bringing what" list — the thing people screenshot and text around. */
export default async function RosterPage() {
  const [event, board] = await Promise.all([getEvent(), getBoard()]);
  const anySignups = board.some((c) => c.slots.some((s) => s.signups.length > 0));

  const byPerson = new Map<string, { name: string; items: string[] }>();
  for (const cat of board) {
    for (const slot of cat.slots) {
      for (const s of slot.signups) {
        const key = s.name.trim().toLowerCase();
        const entry = byPerson.get(key) ?? { name: s.name.trim(), items: [] };
        entry.items.push(s.item ? `${s.item} (${slot.title})` : slot.title);
        byPerson.set(key, entry);
      }
    }
  }
  const people = [...byPerson.values()].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-5 py-14">
        <div className="text-center">
          <p className="eyebrow text-brass-600">{event.title} {event.subtitle}</p>
          <h1 className="mt-3 font-display text-5xl font-bold text-club-900">
            Who&rsquo;s Bringing What
          </h1>
          <div className="rule-gold mx-auto my-6 w-56" />
          <p className="text-ink-700">
            {[event.event_date, event.location].filter(Boolean).join(' · ')}
          </p>
          <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/#categories" className="btn btn-brass">
              Add your name to the list
            </Link>
          </div>
        </div>

        {!anySignups ? (
          <p className="card mt-12 p-12 text-center text-ink-500">
            The board is still empty. Be the first neighbor on it.
          </p>
        ) : (
          <>
            {/* ---- by category ---- */}
            <div className="mt-14 space-y-10">
              {board.map((cat) => {
                const claimed = cat.slots.filter((s) => s.signups.length > 0);
                if (claimed.length === 0) return null;
                return (
                  <section key={cat.id}>
                    <h2 className="flex items-center gap-3 border-b border-ivory-300 pb-3 font-display text-2xl font-bold text-club-900">
                      <CategoryIcon name={cat.icon} className="h-5 w-5 text-brass-600" />
                      {cat.name}
                    </h2>
                    <dl className="mt-4 space-y-4">
                      {claimed.map((slot) => (
                        <div key={slot.id} className="sm:flex sm:gap-6">
                          <dt className="w-64 shrink-0 font-bold text-club-800">{slot.title}</dt>
                          <dd className="mt-1 flex-1 space-y-1 sm:mt-0">
                            {slot.signups.map((s) => (
                              <p key={s.id} className="text-sm text-ink-700">
                                <span className="font-bold text-ink-900">{s.name}</span>
                                {s.item && ` — ${s.item}`}
                                {s.quantity > 1 && (
                                  <span className="ml-1 text-xs font-bold text-ink-500">
                                    ×{s.quantity}
                                  </span>
                                )}
                                {s.notes && (
                                  <span className="block text-[13px] italic text-ink-500">
                                    “{s.notes}”
                                  </span>
                                )}
                              </p>
                            ))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                );
              })}
            </div>

            {/* ---- by neighbor ---- */}
            <section className="mt-16">
              <h2 className="border-b border-ivory-300 pb-3 font-display text-2xl font-bold text-club-900">
                By Neighbor
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {people.map((p) => (
                  <li key={p.name} className="card p-4">
                    <p className="font-bold text-club-900">{p.name}</p>
                    <ul className="mt-1 list-inside list-disc text-sm text-ink-700">
                      {p.items.map((it, i) => (
                        <li key={i}>{it}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* ---- what's still needed ---- */}
        <section className="mt-16">
          <h2 className="border-b border-ivory-300 pb-3 font-display text-2xl font-bold text-club-900">
            Still Needed
          </h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {board
              .flatMap((c) => c.slots.filter((s) => s.remaining > 0).map((s) => ({ c, s })))
              .map(({ c, s }) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded border border-ivory-200 bg-white px-4 py-2.5 text-sm"
                >
                  <span>
                    <span className="font-bold text-club-900">{s.title}</span>
                    <span className="ml-2 text-xs uppercase tracking-wide text-ink-500">{c.name}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-brass-400/20 px-2 py-0.5 text-xs font-bold text-brass-600">
                    {s.remaining} open
                  </span>
                </li>
              ))}
          </ul>
          {board.every((c) => c.slots.every((s) => s.remaining === 0)) && (
            <p className="mt-4 rounded border border-club-600/30 bg-club-600/10 px-4 py-3 font-bold text-club-800">
              Every spot is covered. Extraordinary work, Lake Ridge.
            </p>
          )}
        </section>
      </main>
      <SiteFooter event={event} />
    </>
  );
}
