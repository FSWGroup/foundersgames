import { NextResponse } from 'next/server';
import { deleteSignup, getSignupByToken, updateSignup } from '@/lib/queries';

/** Self-service edit/cancel via the private token issued at sign-up time. */

export async function PATCH(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const existing = await getSignupByToken(token);
  if (!existing) return NextResponse.json({ error: 'Link not found.' }, { status: 404 });

  const body = (await req.json()) as Record<string, unknown>;
  const name = String(body.name ?? existing.name).trim();
  if (!name) return NextResponse.json({ error: 'Please keep a name on the sign-up.' }, { status: 400 });

  await updateSignup(existing.id, {
    name: name.slice(0, 80),
    email: String(body.email ?? existing.email).slice(0, 160),
    phone: String(body.phone ?? existing.phone).slice(0, 40),
    item: String(body.item ?? existing.item).slice(0, 300),
    notes: String(body.notes ?? existing.notes).slice(0, 800),
    quantity: Math.max(1, Math.min(20, Number(body.quantity ?? existing.quantity) || 1)),
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const existing = await getSignupByToken(token);
  if (!existing) return NextResponse.json({ error: 'Link not found.' }, { status: 404 });
  await deleteSignup(existing.id);
  return NextResponse.json({ ok: true });
}
