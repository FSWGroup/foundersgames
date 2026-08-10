import Link from 'next/link';
import { redirect } from 'next/navigation';
import { adminConfigured, isAdmin } from '@/lib/auth';
import { Crest } from '@/components/Logo';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect('/admin');
  const { error } = await searchParams;
  const configured = adminConfigured();

  return (
    <main className="flex min-h-screen items-center justify-center bg-club-900 px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Crest className="w-32" />
        </div>
        <h1 className="mt-6 text-center font-display text-3xl font-bold text-ivory-100">
          Organizer Sign-In
        </h1>
        <p className="mt-2 text-center text-sm text-ivory-200">
          The committee entrance. Members only.
        </p>

        <form
          action="/api/admin/login"
          method="post"
          className="mt-8 rounded-lg border border-ivory-200 bg-ivory-50 p-6 shadow-lift"
        >
          <label className="label" htmlFor="password">
            Admin password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="field"
            autoFocus
            required
            autoComplete="current-password"
            disabled={!configured}
          />
          {!configured && (
            <p className="mt-3 rounded-md border border-brass-400/50 bg-brass-400/10 px-3 py-2 text-sm text-ink-700">
              <strong className="font-bold text-club-900">Sign-in is switched off.</strong> No admin
              password has been set for this site, so nobody can get in — including you. Set
              <code className="mx-1 font-bold">ADMIN_PASSWORD</code>
              in the site&rsquo;s environment variables and redeploy.
            </p>
          )}
          {error && configured && (
            <p className="mt-3 rounded-md border border-cup-500/30 bg-cup-500/10 px-3 py-2 text-sm font-semibold text-cup-600">
              That password didn&rsquo;t match. Try again.
            </p>
          )}
          <button type="submit" className="btn btn-primary mt-5 w-full" disabled={!configured}>
            Enter the clubhouse
          </button>
        </form>

        <p className="mt-6 text-center">
          <Link href="/" className="text-sm font-bold text-brass-300 hover:underline">
            ← Back to the public sign-up sheet
          </Link>
        </p>
      </div>
    </main>
  );
}
