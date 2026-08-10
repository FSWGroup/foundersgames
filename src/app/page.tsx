import Link from 'next/link';
import { getBoard, getEvent, stats } from '@/lib/queries';
import { SiteHeader } from '@/components/SiteHeader';
import { SignupBoard } from '@/components/SignupBoard';
import { Crest } from '@/components/Logo';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [event, board, s] = await Promise.all([getEvent(), getBoard(), stats()]);

  return (
    <>
      <SiteHeader />

      {/* ---------------- hero ---------------- */}
      <section className="relative overflow-hidden bg-club-900 text-ivory-100">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, #fff 0 2px, transparent 2px 14px)',
          }}
        />
        <div className="pointer-events-none absolute -left-24 top-1/2 h-[26rem] w-[26rem] -translate-y-1/2 rounded-full bg-club-700/40 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-24">
          <div>
            <p className="eyebrow text-brass-300">
              The Beer Olympics &nbsp;·&nbsp; A neighborhood tradition since {event.est_year}
            </p>
            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.05] md:text-7xl">
              {event.title}
              {event.subtitle && (
                <span className="mt-2 block text-brass-300">{event.subtitle}</span>
              )}
            </h1>

            <div className="rule-gold my-7 max-w-md" />

            <dl className="flex flex-wrap gap-x-10 gap-y-4">
              {[
                ['Date', event.event_date],
                ['Time', event.event_time],
                ['Where', event.location],
                ['After party', event.after_party],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="eyebrow text-brass-300">{k}</dt>
                    <dd className="mt-1 font-display text-lg font-semibold">{v}</dd>
                  </div>
                ))}
            </dl>

            {event.description && (
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-ivory-200">
                {event.description}
              </p>
            )}

            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#categories" className="btn btn-brass px-6 py-3 text-base">
                Sign up to bring something
              </a>
              <Link
                href="/roster"
                className="btn px-6 py-3 text-base"
                style={{
                  background: 'transparent',
                  color: 'var(--color-ivory-100)',
                  border: '1px solid rgba(233,220,190,0.35)',
                }}
              >
                See who&rsquo;s bringing what
              </Link>
            </div>

            {!event.signups_open && (
              <p className="mt-6 inline-block rounded border border-brass-400/50 bg-club-950/50 px-4 py-2 text-sm font-bold text-brass-300">
                Sign-ups are closed. The list below is final.
              </p>
            )}
          </div>

          <div className="flex justify-center">
            <Crest est={event.est_year} className="w-64 drop-shadow-2xl md:w-80" />
          </div>
        </div>

        {/* scoreboard strip */}
        <div className="relative border-t border-club-800 bg-club-950/60">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-club-800 px-5 md:grid-cols-4">
            {[
              ['Neighbors signed up', s.people],
              ['Dishes claimed', s.signups],
              ['Spots still open', Math.max(0, s.spotsNeeded - s.spotsClaimed)],
              ['Years running', Math.max(0, Number(event.subtitle) - Number(event.est_year) || 0)],
            ].map(([label, value]) => (
              <div key={String(label)} className="px-4 py-5 text-center">
                <p className="font-display text-3xl font-bold text-brass-300 tabular-nums">
                  {value as number}
                </p>
                <p className="eyebrow mt-1 text-ivory-200/70">{label as string}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- how it works ---------------- */}
      <section className="border-b border-ivory-200 bg-ivory-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3">
          {[
            ['I.', 'Find an open spot', 'Browse the categories below. Anything with a brass tag still needs a volunteer.'],
            ['II.', 'Put your name down', 'Tell us what you are bringing and add a note if it needs a fridge, an outlet, or a warning label.'],
            ['III.', 'Show up and play', 'The list is public, so everyone can see the table filling in. Change your mind any time.'],
          ].map(([n, title, body]) => (
            <div key={n} className="flex gap-4">
              <span className="font-display text-3xl font-bold text-brass-400">{n}</span>
              <div>
                <h3 className="font-display text-lg font-bold text-club-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- the sheet ---------------- */}
      <main className="mx-auto max-w-6xl px-5 py-12">
        <SignupBoard board={board} open={Boolean(event.signups_open)} />
      </main>

      <SiteFooter event={event} />
    </>
  );
}
