import { isAdmin } from '@/lib/auth';
import { getAdminBoard, getEvent } from '@/lib/queries';

function csvCell(value: unknown): string {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  if (!(await isAdmin())) {
    return new Response('Not signed in.', { status: 401 });
  }

  const { categories, slots, signups } = await getAdminBoard();
  const catById = new Map(categories.map((c) => [c.id, c]));
  const slotById = new Map(slots.map((s) => [s.id, s]));

  const header = [
    'Category',
    'Item',
    'Name',
    'Bringing',
    'Notes',
    'Spots taken',
    'Email',
    'Phone',
    'Signed up',
  ];

  const rows = signups.map((s) => {
    const slot = slotById.get(s.slot_id);
    const cat = slot ? catById.get(slot.category_id) : undefined;
    return [
      cat?.name ?? '',
      slot?.title ?? '',
      s.name,
      s.item,
      s.notes,
      s.quantity,
      s.email,
      s.phone,
      s.created_at,
    ];
  });

  // Unclaimed spots are the actionable half of the report, so they belong in the
  // file too — walked in category order, since slot sort_order restarts per category.
  const orderedSlots = categories.flatMap((c) => slots.filter((s) => s.category_id === c.id));
  for (const slot of orderedSlots) {
    const claimed = signups
      .filter((s) => s.slot_id === slot.id)
      .reduce((n, s) => n + Math.max(1, s.quantity), 0);
    const open = slot.spots_needed - claimed;
    if (open > 0) {
      rows.push([
        catById.get(slot.category_id)?.name ?? '',
        slot.title,
        `*** ${open} SPOT${open > 1 ? 'S' : ''} STILL OPEN ***`,
        '',
        '',
        open,
        '',
        '',
        '',
      ]);
    }
  }

  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  const event = await getEvent();
  const slug = `${event.title} ${event.subtitle}`.trim().replace(/\s+/g, '-').toLowerCase();

  return new Response('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug || 'signups'}.csv"`,
    },
  });
}
