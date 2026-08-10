import Link from 'next/link';
import type { EventInfo } from '@/lib/types';
import { CupRack } from './Logo';

export function SiteFooter({ event }: { event: EventInfo }) {
  return (
    <footer className="mt-16 border-t border-club-800 bg-club-950 text-ivory-200">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-12 text-center">
        <span className="text-brass-400">
          <CupRack className="h-16 w-auto" />
        </span>
        <div>
          <p className="font-display text-2xl font-bold text-ivory-100">
            {event.title} {event.subtitle}
          </p>
          <div className="rule-gold mx-auto my-4 w-40" />
          <p className="text-sm">
            {[event.event_date, event.event_time, event.location].filter(Boolean).join(' · ')}
          </p>
          {event.after_party && (
            <p className="mt-1 text-sm text-ivory-200/80">After party: {event.after_party}</p>
          )}
          {event.host_contact && (
            <p className="mt-3 text-sm">
              Questions?{' '}
              <a
                href={`mailto:${event.host_contact}`}
                className="font-bold text-brass-300 hover:underline"
              >
                {event.host_contact}
              </a>
            </p>
          )}
        </div>
        {event.tagline && (
          <p className="max-w-md text-xs uppercase tracking-[0.2em] text-ivory-200/50">
            {event.tagline}
          </p>
        )}
        <Link href="/admin" className="no-print text-xs font-bold text-brass-400 hover:underline">
          Organizer sign-in
        </Link>
      </div>
    </footer>
  );
}
