import Link from 'next/link';
import { Wordmark } from './Logo';

export function SiteHeader({ admin = false }: { admin?: boolean }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-club-800/40 bg-club-900/95 backdrop-blur">
      {/* Fixed height so the sticky filter bar below can line up against it. */}
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="shrink-0">
          <Wordmark dark />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {admin ? (
            <>
              <Link
                href="/"
                className="rounded px-3 py-2 font-semibold text-ivory-200 transition hover:bg-club-800 hover:text-brass-300"
              >
                View public page
              </Link>
              <form action="/api/admin/logout" method="post">
                <button
                  type="submit"
                  className="rounded px-3 py-2 font-semibold text-ivory-200 transition hover:bg-club-800 hover:text-brass-300"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <a
                href="#categories"
                className="hidden rounded px-3 py-2 font-semibold text-ivory-200 transition hover:bg-club-800 hover:text-brass-300 sm:inline-block"
              >
                Sign-up sheet
              </a>
              <Link
                href="/roster"
                className="hidden rounded px-3 py-2 font-semibold text-ivory-200 transition hover:bg-club-800 hover:text-brass-300 sm:inline-block"
              >
                Who&rsquo;s bringing what
              </Link>
              <Link
                href="/admin"
                className="rounded border border-club-700 px-3 py-2 font-semibold text-brass-300 transition hover:border-brass-400 hover:bg-club-800"
              >
                Admin
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
