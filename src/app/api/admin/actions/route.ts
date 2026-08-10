import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import {
  createCategory,
  createSignup,
  createSlot,
  deleteCategory,
  deleteSignup,
  deleteSlot,
  getSlot,
  updateCategory,
  updateEvent,
  updateSignup,
  updateSlot,
} from '@/lib/queries';
import { syncSchedule } from '@/lib/reminders';

type Payload = { action: string; data: Record<string, unknown> };

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  }

  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const d = body.data ?? {};
  const id = Number(d.id);
  const str = (k: string) => (d[k] === undefined ? undefined : String(d[k]));
  const num = (k: string) => (d[k] === undefined ? undefined : Number(d[k]));

  try {
    switch (body.action) {
      case 'event.update':
        await updateEvent({
          title: str('title'),
          subtitle: str('subtitle'),
          est_year: str('est_year'),
          event_date: str('event_date'),
          event_date_iso: str('event_date_iso'),
          event_time: str('event_time'),
          location: str('location'),
          after_party: str('after_party'),
          description: str('description'),
          tagline: str('tagline'),
          host_name: str('host_name'),
          host_contact: str('host_contact'),
          signups_open: d.signups_open === undefined ? undefined : d.signups_open ? 1 : 0,
        });
        // Moving the date moves any reminder that hasn't gone out yet.
        await syncSchedule();
        break;

      case 'category.create':
        return NextResponse.json({
          ok: true,
          category: await createCategory({
            name: str('name') || 'New category',
            blurb: str('blurb'),
            icon: str('icon'),
          }),
        });

      case 'category.update':
        await updateCategory(id, {
          name: str('name'),
          blurb: str('blurb'),
          icon: str('icon'),
          sort_order: num('sort_order'),
        });
        break;

      case 'category.delete':
        await deleteCategory(id);
        break;

      case 'slot.create':
        return NextResponse.json({
          ok: true,
          slot: await createSlot({
            category_id: Number(d.category_id),
            title: str('title') || 'New item',
            description: str('description'),
            spots_needed: num('spots_needed') ?? 1,
          }),
        });

      case 'slot.update':
        await updateSlot(id, {
          title: str('title'),
          description: str('description'),
          spots_needed: num('spots_needed'),
          sort_order: num('sort_order'),
          category_id: num('category_id'),
        });
        break;

      case 'slot.delete':
        await deleteSlot(id);
        break;

      case 'signup.create': {
        // Without this an admin could strand a sign-up on a slot that no longer
        // exists: invisible on the board, but still counted in the totals.
        const slotId = Number(d.slot_id);
        if (!(await getSlot(slotId))) {
          return NextResponse.json({ error: 'Pick an item that still exists.' }, { status: 400 });
        }
        return NextResponse.json({
          ok: true,
          signup: await createSignup({
            slot_id: slotId,
            name: str('name') || 'Neighbor',
            email: str('email'),
            phone: str('phone'),
            item: str('item'),
            notes: str('notes'),
            quantity: num('quantity') ?? 1,
          }),
        });
      }

      case 'signup.update':
        if (d.slot_id !== undefined && !(await getSlot(Number(d.slot_id)))) {
          return NextResponse.json({ error: 'Pick an item that still exists.' }, { status: 400 });
        }
        await updateSignup(id, {
          name: str('name'),
          email: str('email'),
          phone: str('phone'),
          item: str('item'),
          notes: str('notes'),
          quantity: num('quantity'),
          slot_id: num('slot_id'),
        });
        break;

      case 'signup.delete':
        await deleteSignup(id);
        break;

      default:
        return NextResponse.json({ error: `Unknown action: ${body.action}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Action failed.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
