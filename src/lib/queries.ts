import { makeToken, mutate, nowStamp, readData } from './store';
import type {
  Category,
  CategoryWithSlots,
  EventInfo,
  PublicSignup,
  Signup,
  Slot,
  SlotWithSignups,
} from './types';

const byOrder = <T extends { sort_order: number; id: number }>(a: T, b: T) =>
  a.sort_order - b.sort_order || a.id - b.id;

export async function getEvent(): Promise<EventInfo> {
  return (await readData()).event;
}

const EVENT_FIELDS = [
  'title',
  'subtitle',
  'event_date',
  'event_date_iso',
  'event_time',
  'location',
  'after_party',
  'description',
  'est_year',
  'tagline',
  'host_name',
  'host_contact',
  'signups_open',
] as const;

export async function updateEvent(patch: Partial<EventInfo>) {
  await mutate((d) => {
    for (const f of EVENT_FIELDS) {
      if (patch[f] !== undefined) (d.event as Record<string, unknown>)[f] = patch[f];
    }
  });
}

/** Full public board: categories -> slots -> signups (contact details stripped). */
export async function getBoard(): Promise<CategoryWithSlots[]> {
  const d = await readData();
  const categories = [...d.categories].sort(byOrder);
  const slots = [...d.slots].sort(byOrder);

  const bySlot = new Map<number, PublicSignup[]>();
  for (const s of [...d.signups].sort((a, b) => a.id - b.id)) {
    const list = bySlot.get(s.slot_id) ?? [];
    list.push({
      id: s.id,
      slot_id: s.slot_id,
      name: s.name,
      item: s.item,
      notes: s.notes,
      quantity: s.quantity,
      created_at: s.created_at,
    });
    bySlot.set(s.slot_id, list);
  }

  return categories.map((cat) => {
    const catSlots: SlotWithSignups[] = slots
      .filter((s) => s.category_id === cat.id)
      .map((slot) => {
        const list = bySlot.get(slot.id) ?? [];
        const filled = list.reduce((n, s) => n + Math.max(1, s.quantity), 0);
        return {
          ...slot,
          signups: list,
          filled,
          remaining: Math.max(0, slot.spots_needed - filled),
        };
      });
    return {
      ...cat,
      slots: catSlots,
      filled: catSlots.reduce((n, s) => n + Math.min(s.filled, s.spots_needed), 0),
      needed: catSlots.reduce((n, s) => n + s.spots_needed, 0),
    };
  });
}

export async function getSlot(id: number): Promise<Slot | undefined> {
  return (await readData()).slots.find((s) => s.id === id);
}

export type NewSignup = {
  slot_id: number;
  name: string;
  email?: string;
  phone?: string;
  item?: string;
  notes?: string;
  quantity?: number;
};

export async function createSignup(input: NewSignup): Promise<Signup> {
  return mutate((d) => {
    const stamp = nowStamp();
    const signup: Signup = {
      id: d.nextId++,
      slot_id: input.slot_id,
      name: input.name.trim(),
      email: (input.email ?? '').trim(),
      phone: (input.phone ?? '').trim(),
      item: (input.item ?? '').trim(),
      notes: (input.notes ?? '').trim(),
      quantity: Math.max(1, Math.min(20, Math.floor(input.quantity ?? 1))),
      edit_token: makeToken(),
      created_at: stamp,
      updated_at: stamp,
    };
    d.signups.push(signup);
    return signup;
  });
}

export async function getSignupById(id: number): Promise<Signup | undefined> {
  return (await readData()).signups.find((s) => s.id === id);
}

export async function getSignupByToken(token: string): Promise<Signup | undefined> {
  return (await readData()).signups.find((s) => s.edit_token === token);
}

const SIGNUP_FIELDS = ['name', 'email', 'phone', 'item', 'notes', 'quantity', 'slot_id'] as const;

export async function updateSignup(id: number, patch: Partial<Signup>) {
  await mutate((d) => {
    const s = d.signups.find((x) => x.id === id);
    if (!s) return;
    for (const f of SIGNUP_FIELDS) {
      if (patch[f] !== undefined) (s as Record<string, unknown>)[f] = patch[f];
    }
    s.updated_at = nowStamp();
  });
}

export async function deleteSignup(id: number) {
  await mutate((d) => {
    d.signups = d.signups.filter((s) => s.id !== id);
  });
}

/* ------------------------------- categories & slots ------------------------------- */

export async function listCategories(): Promise<Category[]> {
  return [...(await readData()).categories].sort(byOrder);
}

export async function createCategory(input: {
  name: string;
  blurb?: string;
  icon?: string;
}): Promise<Category> {
  return mutate((d) => {
    const cat: Category = {
      id: d.nextId++,
      name: input.name.trim(),
      blurb: (input.blurb ?? '').trim(),
      icon: input.icon ?? 'cup',
      sort_order: d.categories.reduce((m, c) => Math.max(m, c.sort_order), -1) + 1,
    };
    d.categories.push(cat);
    return cat;
  });
}

export async function updateCategory(id: number, patch: Partial<Category>) {
  await mutate((d) => {
    const c = d.categories.find((x) => x.id === id);
    if (!c) return;
    for (const f of ['name', 'blurb', 'icon', 'sort_order'] as const) {
      if (patch[f] !== undefined) (c as Record<string, unknown>)[f] = patch[f];
    }
  });
}

/** Deleting a category takes its slots and their sign-ups with it. */
export async function deleteCategory(id: number) {
  await mutate((d) => {
    const slotIds = new Set(d.slots.filter((s) => s.category_id === id).map((s) => s.id));
    d.slots = d.slots.filter((s) => s.category_id !== id);
    d.signups = d.signups.filter((s) => !slotIds.has(s.slot_id));
    d.categories = d.categories.filter((c) => c.id !== id);
  });
}

export async function createSlot(input: {
  category_id: number;
  title: string;
  description?: string;
  spots_needed?: number;
}): Promise<Slot> {
  return mutate((d) => {
    const slot: Slot = {
      id: d.nextId++,
      category_id: input.category_id,
      title: input.title.trim(),
      description: (input.description ?? '').trim(),
      spots_needed: Math.max(1, Math.min(99, Math.floor(input.spots_needed ?? 1))),
      sort_order:
        d.slots
          .filter((s) => s.category_id === input.category_id)
          .reduce((m, s) => Math.max(m, s.sort_order), -1) + 1,
    };
    d.slots.push(slot);
    return slot;
  });
}

export async function updateSlot(id: number, patch: Partial<Slot>) {
  await mutate((d) => {
    const s = d.slots.find((x) => x.id === id);
    if (!s) return;
    for (const f of [
      'title',
      'description',
      'spots_needed',
      'sort_order',
      'category_id',
    ] as const) {
      if (patch[f] !== undefined) (s as Record<string, unknown>)[f] = patch[f];
    }
  });
}

export async function deleteSlot(id: number) {
  await mutate((d) => {
    d.slots = d.slots.filter((s) => s.id !== id);
    d.signups = d.signups.filter((s) => s.slot_id !== id);
  });
}

/** Everything the admin sees, including contact details. */
export async function getAdminBoard() {
  const d = await readData();
  return {
    categories: [...d.categories].sort(byOrder),
    slots: [...d.slots].sort(byOrder),
    signups: [...d.signups].sort((a, b) => a.id - b.id),
  };
}

export async function stats() {
  const d = await readData();
  // Only count sign-ups attached to a slot that still exists, so a deleted item
  // can never leave phantom numbers behind on the scoreboard.
  const liveSlots = new Set(d.slots.map((s) => s.id));
  const live = d.signups.filter((s) => liveSlots.has(s.slot_id));
  const people = new Set(live.map((s) => s.name.trim().toLowerCase()));
  return {
    people: people.size,
    signups: live.length,
    spotsNeeded: d.slots.reduce((n, s) => n + s.spots_needed, 0),
    spotsClaimed: live.reduce((n, s) => n + Math.max(1, s.quantity), 0),
  };
}
