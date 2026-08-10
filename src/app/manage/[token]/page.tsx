import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getEvent, getSignupByToken, getSlot, listCategories } from '@/lib/queries';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ManageForm } from '@/components/ManageForm';

export const dynamic = 'force-dynamic';

export default async function ManagePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const signup = await getSignupByToken(token);
  if (!signup) notFound();

  const slot = await getSlot(signup.slot_id);
  const category = (await listCategories()).find((c) => c.id === slot?.category_id);
  const event = await getEvent();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-14">
        <p className="eyebrow text-brass-600">Your sign-up</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-club-900">
          {slot?.title ?? 'Your item'}
        </h1>
        <p className="mt-2 text-ink-700">
          {category?.name}
          {slot?.description ? ` · ${slot.description}` : ''}
        </p>
        <div className="rule-gold my-7" />

        <div className="mb-7 rounded-md border border-brass-400/40 bg-brass-400/10 px-4 py-3 text-sm text-ink-700">
          <strong className="font-bold text-club-900">Bookmark this page.</strong> This private link
          is the only way to change or cancel your sign-up without asking an organizer.
        </div>

        <ManageForm signup={signup} token={token} />

        <p className="mt-8 text-center">
          <Link href="/" className="text-sm font-bold text-club-600 underline hover:text-club-800">
            ← Back to the {event.title} sign-up sheet
          </Link>
        </p>
      </main>
      <SiteFooter event={event} />
    </>
  );
}
