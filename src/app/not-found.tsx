import Link from 'next/link';
import { CupRack } from '@/components/Logo';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-club-900 px-5 text-center text-ivory-100">
      <span className="text-brass-400">
        <CupRack className="h-32 w-auto" />
      </span>
      <h1 className="mt-8 font-display text-4xl font-bold">Off the table</h1>
      <p className="mt-3 max-w-md text-ivory-200">
        That link doesn&rsquo;t lead anywhere. The sign-up may have been cancelled, or the link was
        mistyped.
      </p>
      <Link href="/" className="btn btn-brass mt-8">
        Back to the sign-up sheet
      </Link>
    </main>
  );
}
