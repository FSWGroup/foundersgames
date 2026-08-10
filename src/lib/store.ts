import fs from 'node:fs/promises';
import path from 'node:path';
import type { Category, EventInfo, Reminder, Signup, Slot } from './types';

/**
 * The whole event lives in one JSON document.
 *
 * Netlify runs on an ephemeral filesystem, so a local SQLite file would be wiped
 * on every deploy. In production this document lives in Netlify Blobs — which is
 * built into the platform, so there is no second database account to set up.
 * Locally it is a plain file under data/.
 *
 * Writes go through mutate(), which does a compare-and-swap against the stored
 * etag and retries on conflict. Two neighbors hitting "Sign up" at the same
 * instant can't clobber each other.
 */
export type Data = {
  version: number;
  event: EventInfo;
  categories: Category[];
  slots: Slot[];
  signups: Signup[];
  reminders: Reminder[];
  /** One counter for every entity — ids are unique across the whole document. */
  nextId: number;
};

const BLOB_STORE = 'founders-games';
const BLOB_KEY = 'event-data';
const LOCAL_PATH = path.join(process.cwd(), 'data', 'founders-games.json');

/** 'YYYY-MM-DD HH:MM:SS' in UTC — the format the app has always displayed. */
export function nowStamp(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

export function makeToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/* --------------------------------- seed --------------------------------- */

export function seedData(): Data {
  let id = 0;
  const next = () => ++id;

  const event: EventInfo = {
    id: 1,
    title: 'Lakeridge Founders Games',
    subtitle: '2026',
    event_date: 'Saturday, August 22, 2026',
    event_date_iso: '2026-08-22',
    event_time: '4:00 PM EST',
    // Same shape for both households: family name, then street address.
    location: 'The Welsford household · 11 Founders Way',
    after_party: 'The Adams household · 110 Bill of Rights',
    est_year: '2014',
    tagline: 'Neighbors by deed · Rivals in drinking games · Legends born by chugging',
    description:
      'The Beer Olympics: a neighborhood tradition of friendly warfare over beer and good times. ' +
      'Bring a dish to share — what you make is entirely up to you. ' +
      'Feel free to bring your own drinks, or help yourself to the light beers we will have on hand for the games.',
    host_name: '',
    host_contact: 'jason.welsford102@gmail.com',
    signups_open: 1,
    updated_at: nowStamp(),
  };

  /**
   * Fifteen spots. One open-ended slot per category rather than a prescribed
   * menu — people write in whatever they are actually bringing.
   */
  const plan: Array<{
    name: string;
    blurb: string;
    icon: string;
    title: string;
    description: string;
    spots: number;
  }> = [
    {
      name: 'Appetizers',
      blurb: 'The opening ceremony. Something to graze on before the first event.',
      icon: 'olive',
      title: 'Bring an appetizer',
      description:
        'Dip, board, wings, whatever you are known for. Tell us what you are bringing so we do not end up with four of the same thing.',
      spots: 4,
    },
    {
      name: 'Entrées',
      blurb: 'The main event. Something hearty enough to feed a hungry crowd.',
      icon: 'grill',
      title: 'Bring an entrée',
      description:
        'Off the grill, out of a slow cooker, or straight from the oven — your call. Note it below if you need an outlet or fridge space.',
      spots: 4,
    },
    {
      name: 'Snacks & Sweets',
      blurb: 'Halftime provisions and the closing ceremony dessert table.',
      icon: 'cookie',
      title: 'Bring a snack or dessert',
      description: 'Chips, cookies, a cake, a cooler of popsicles for the kids. Anything goes.',
      spots: 3,
    },
    {
      name: 'The Wildcard',
      blurb: 'Open spots for whatever does not fit anywhere else.',
      icon: 'trophy',
      title: 'Bring whatever you want',
      description:
        'A family recipe, a side, a specialty, a surprise. Claim a spot and tell the neighborhood what to expect.',
      spots: 4,
    },
  ];

  const categories: Category[] = [];
  const slots: Slot[] = [];
  plan.forEach((p, i) => {
    const catId = next();
    categories.push({ id: catId, name: p.name, blurb: p.blurb, icon: p.icon, sort_order: i });
    slots.push({
      id: next(),
      category_id: catId,
      title: p.title,
      description: p.description,
      spots_needed: p.spots,
      sort_order: 0,
    });
  });

  return {
    version: 1,
    event,
    categories,
    slots,
    signups: [],
    reminders: [],
    nextId: id + 1,
  };
}

/* -------------------------------- drivers -------------------------------- */

type Loaded = { data: Data; etag?: string };
type BlobStore = Awaited<ReturnType<typeof openBlobStore>>;

async function openBlobStore() {
  const { getStore } = await import('@netlify/blobs');
  // Strong consistency: a neighbor must see their own sign-up on the next page load.
  return getStore({ name: BLOB_STORE, consistency: 'strong' });
}

let driverCache: { blobs: BlobStore | null } | null = null;

/**
 * Actually probes Netlify Blobs rather than sniffing environment variables.
 * Guessing wrong in production would mean writing to a container disk that gets
 * thrown away on the next deploy, losing every sign-up silently — so if we look
 * like we're on Netlify and Blobs isn't reachable, fail loudly instead.
 */
async function blobStore(): Promise<BlobStore | null> {
  if (driverCache) return driverCache.blobs;
  try {
    const store = await openBlobStore();
    await store.getMetadata(BLOB_KEY); // throws if the environment isn't wired up
    driverCache = { blobs: store };
  } catch (err) {
    if (process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT) {
      throw new Error(
        `Netlify Blobs is not available, so sign-ups could not be stored safely: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
    driverCache = { blobs: null };
  }
  return driverCache.blobs;
}

async function loadBlob(store: BlobStore): Promise<Loaded> {
  const found = await store.getWithMetadata(BLOB_KEY, { type: 'json' });
  if (found) return { data: found.data as Data, etag: found.etag };

  const fresh = seedData();
  await store.setJSON(BLOB_KEY, fresh, { onlyIfNew: true });
  const reread = await store.getWithMetadata(BLOB_KEY, { type: 'json' });
  return reread ? { data: reread.data as Data, etag: reread.etag } : { data: fresh };
}

async function loadLocal(): Promise<Loaded> {
  try {
    const raw = await fs.readFile(LOCAL_PATH, 'utf8');
    return { data: JSON.parse(raw) as Data };
  } catch {
    const fresh = seedData();
    await saveLocal(fresh);
    return { data: fresh };
  }
}

async function saveLocal(data: Data): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  await fs.writeFile(LOCAL_PATH, JSON.stringify(data, null, 2), 'utf8');
}

/* --------------------------------- api --------------------------------- */

export async function readData(): Promise<Data> {
  const store = await blobStore();
  const { data } = store ? await loadBlob(store) : await loadLocal();
  return data;
}

/** Serializes local writes; dev runs a single process, so a promise chain is enough. */
let localQueue: Promise<unknown> = Promise.resolve();

/**
 * Reads the document, applies `fn`, and writes it back. On Netlify the write is
 * conditional on the etag we read, so a concurrent write makes us re-read and
 * re-apply rather than overwrite.
 */
export async function mutate<T>(fn: (data: Data) => T): Promise<T> {
  const store = await blobStore();

  if (!store) {
    const run = async (): Promise<T> => {
      const { data } = await loadLocal();
      const result = fn(data);
      data.event.updated_at = nowStamp();
      await saveLocal(data);
      return result;
    };
    const chained = localQueue.then(run, run);
    localQueue = chained.catch(() => undefined);
    return chained;
  }

  let lastError: unknown;

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, etag } = await loadBlob(store);
    const result = fn(data);
    data.event.updated_at = nowStamp();
    try {
      const write = etag
        ? await store.setJSON(BLOB_KEY, data, { onlyIfMatch: etag })
        : await store.setJSON(BLOB_KEY, data);
      // `modified: false` means someone else wrote first — reload and reapply.
      if (write.modified !== false) return result;
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
  }

  throw new Error(
    `Could not save — too many people writing at once. ${
      lastError instanceof Error ? lastError.message : ''
    }`.trim()
  );
}

/** Replaces the whole document. Used by the reset script and by imports. */
export async function overwrite(data: Data): Promise<void> {
  const store = await blobStore();
  if (store) {
    await store.setJSON(BLOB_KEY, data);
    return;
  }
  await saveLocal(data);
}
