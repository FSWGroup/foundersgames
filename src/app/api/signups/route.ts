import { NextResponse } from 'next/server';
import { createSignup, getEvent, getSlot } from '@/lib/queries';
import { isAdmin } from '@/lib/auth';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const slotId = Number(body.slot_id);
  const name = String(body.name ?? '').trim();

  if (!Number.isInteger(slotId) || !(await getSlot(slotId))) {
    return NextResponse.json({ error: 'That item is no longer on the list.' }, { status: 404 });
  }
  if (!name) {
    return NextResponse.json({ error: 'Please tell us your name.' }, { status: 400 });
  }
  if (name.length > 80) {
    return NextResponse.json({ error: 'That name is too long.' }, { status: 400 });
  }

  // Organizers can still add people after sign-ups are closed.
  if (!(await getEvent()).signups_open && !(await isAdmin())) {
    return NextResponse.json({ error: 'Sign-ups are closed for this event.' }, { status: 403 });
  }

  const signup = await createSignup({
    slot_id: slotId,
    name,
    email: String(body.email ?? '').slice(0, 160),
    phone: String(body.phone ?? '').slice(0, 40),
    item: String(body.item ?? '').slice(0, 300),
    notes: String(body.notes ?? '').slice(0, 800),
    quantity: Number(body.quantity ?? 1) || 1,
  });

  return NextResponse.json({
    id: signup.id,
    token: signup.edit_token,
    name: signup.name,
    manageUrl: `/manage/${signup.edit_token}`,
  });
}
