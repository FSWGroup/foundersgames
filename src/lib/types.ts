export type EventInfo = {
  id: number;
  title: string;
  subtitle: string;
  event_date: string;
  /** YYYY-MM-DD. Drives the reminder schedule; the display date is free text. */
  event_date_iso: string;
  event_time: string;
  location: string;
  after_party: string;
  description: string;
  est_year: string;
  /** The line in the footer. */
  tagline: string;
  host_name: string;
  host_contact: string;
  signups_open: number;
  updated_at: string;
};

export type Reminder = {
  id: number;
  kind: string;
  label: string;
  offset_days: number;
  /** YYYY-MM-DD */
  send_on: string;
  sent_at: string | null;
  sent_count: number;
  last_error: string;
};

export type Category = {
  id: number;
  name: string;
  blurb: string;
  icon: string;
  sort_order: number;
};

export type Slot = {
  id: number;
  category_id: number;
  title: string;
  description: string;
  spots_needed: number;
  sort_order: number;
};

export type Signup = {
  id: number;
  slot_id: number;
  name: string;
  email: string;
  phone: string;
  item: string;
  notes: string;
  quantity: number;
  edit_token: string;
  created_at: string;
  updated_at: string;
};

/** A signup as shown to the public — no contact details leak out. */
export type PublicSignup = Pick<
  Signup,
  'id' | 'slot_id' | 'name' | 'item' | 'notes' | 'quantity' | 'created_at'
>;

export type SlotWithSignups = Slot & {
  signups: PublicSignup[];
  filled: number;
  remaining: number;
};

export type CategoryWithSlots = Category & {
  slots: SlotWithSignups[];
  filled: number;
  needed: number;
};
