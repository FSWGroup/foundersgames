'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Signup } from '@/lib/types';

export function ManageForm({ signup, token }: { signup: Signup; token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saved' | 'cancelled'>('idle');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    const res = await fetch(`/api/signups/${token}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: f.get('name'),
        item: f.get('item'),
        notes: f.get('notes'),
        quantity: Number(f.get('quantity') || 1),
        email: f.get('email'),
        phone: f.get('phone'),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json()).error ?? 'Could not save.');
      return;
    }
    setStatus('saved');
    router.refresh();
  }

  async function cancelSignup() {
    setBusy(true);
    const res = await fetch(`/api/signups/${token}`, { method: 'DELETE' });
    setBusy(false);
    if (res.ok) setStatus('cancelled');
  }

  if (status === 'cancelled') {
    return (
      <div className="card p-8 text-center">
        <h2 className="font-display text-2xl font-bold text-club-900">Sign-up cancelled</h2>
        <p className="mt-2 text-ink-700">
          Your spot is back on the board for another neighbor to claim. No hard feelings.
        </p>
        <a href="/" className="btn btn-primary mt-6">
          Back to the sign-up sheet
        </a>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={save} className="card space-y-4 p-6">
        <div>
          <label className="label" htmlFor="m-name">
            Your name
          </label>
          <input id="m-name" name="name" className="field" defaultValue={signup.name} required />
        </div>
        <div>
          <label className="label" htmlFor="m-item">
            What you&rsquo;re bringing
          </label>
          <input id="m-item" name="item" className="field" defaultValue={signup.item} />
        </div>
        <div>
          <label className="label" htmlFor="m-notes">
            Notes for the group
          </label>
          <textarea
            id="m-notes"
            name="notes"
            rows={3}
            className="field resize-y"
            defaultValue={signup.notes}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="m-qty">
              Spots taken
            </label>
            <input
              id="m-qty"
              name="quantity"
              type="number"
              min={1}
              max={20}
              className="field"
              defaultValue={signup.quantity}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="m-email">
              Email (private — for reminders)
            </label>
            <input id="m-email" name="email" type="email" className="field" defaultValue={signup.email} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="m-phone">
            Phone (private)
          </label>
          <input id="m-phone" name="phone" className="field" defaultValue={signup.phone} />
        </div>

        {error && (
          <p className="rounded-md border border-cup-500/30 bg-cup-500/10 px-3 py-2 text-sm font-semibold text-cup-600">
            {error}
          </p>
        )}
        {status === 'saved' && (
          <p className="rounded-md border border-club-600/30 bg-club-600/10 px-3 py-2 text-sm font-semibold text-club-800">
            Saved. The public list has been updated.
          </p>
        )}

        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </form>

      <div className="mt-6 rounded-md border border-ivory-300 bg-white p-5">
        <h3 className="font-display text-lg font-bold text-club-900">Can&rsquo;t make it?</h3>
        <p className="mt-1 text-sm text-ink-700">
          Cancelling releases your spot so someone else can pick it up.
        </p>
        {confirming ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn btn-danger" onClick={cancelSignup} disabled={busy}>
              Yes, cancel my sign-up
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={busy}>
              Never mind
            </button>
          </div>
        ) : (
          <button className="btn btn-danger mt-4" onClick={() => setConfirming(true)}>
            Cancel my sign-up
          </button>
        )}
      </div>
    </>
  );
}
