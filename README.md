# Lakeridge Founders Games 2026 — Sign-Up App

A SignUpGenius-style sign-up sheet for the neighborhood, built for one event.
Anyone with the link can see what everybody is bringing and claim an open spot.
You get a private organizer console to run the whole thing.

**The event:** Saturday, August 22, 2026 · 4:00 PM EST · 11 Founders Way (the
Welsford household). After party at Julie & Tristan Adams' house, 110 Bill of
Rights.

**The sheet:** 15 spots — 4 appetizers, 4 entrées, 3 snacks & sweets, and 4
wildcard. Each category is one open-ended slot: people write in whatever they're
actually bringing rather than claiming a dish you picked for them.

---

## Running it on this computer

Open a terminal in this folder and run:

```bash
npm run dev
```

Then open **http://localhost:3100** in your browser.

To stop it, press `Ctrl + C` in that terminal window.

> Heads up: while it's running this way, only *this* computer can open the link.
> See **Putting it online** below for how to share it with the neighborhood.

---

## The three pages

| Page | Address | Who it's for |
| --- | --- | --- |
| Sign-up sheet | `/` | Everyone. The main link you send out. |
| Who's bringing what | `/roster` | Everyone. A clean, printable list. |
| Organizer console | `/admin` | You. Password protected. |

---

## The organizer password

There is no default. If `ADMIN_PASSWORD` isn't set, the sign-in page switches
itself off and nobody can get into the console — including you. This source code
is public, so any password written into it would be a published key.

Running locally, set it in `.env.local`:

```
ADMIN_PASSWORD=whatever-you-choose
```

On Netlify, `.env.local` is never uploaded — set `ADMIN_PASSWORD` in the site's
environment variables instead (see **Deploying to Netlify**), then redeploy.

---

## What the organizer console does

- **Overview** — how many neighbors signed up, and a "gaps to chase" list of
  everything that still needs a volunteer. Made to be pasted into a group chat.
- **Sign-ups** — every sign-up in one table, including the private email and
  phone numbers people leave. Edit anyone's entry, remove one, add a sign-up on
  someone's behalf (for the neighbor who texts you instead), or export the whole
  thing to a spreadsheet.
- **Sign-up sheet** — build the list itself. Add or rename categories, add items,
  set how many people are needed for each, reorder them, delete them.
- **Event details** — the title, date, time, location, after party, and welcome
  message shown on the front page. The "actual date" field drives the countdown
  and the reminder schedule.
- **Reminders** — see below.
- **Share** — copy-ready links and a pre-written invitation to text out.
- **Close sign-ups** — the button at the top right. Closing it freezes the public
  page; the list stays visible but nobody new can add themselves. You can still
  add people yourself.

---

## How signing up works for a neighbor

1. They open the link and find an item with a brass "open" tag.
2. They enter their name, what they're bringing, and any notes ("gluten free",
   "needs an outlet"). Email and phone are optional and **only** visible to you.
3. Their name and dish appear on the public list immediately.
4. They get a private link (`/manage/…`) to change or cancel it later without
   asking you. The app also remembers them on their own device, so an
   "Edit or cancel your sign-up" link shows next to their name.

---

## Reminders

Two reminders are scheduled off the event date automatically:

| Reminder | Goes out |
| --- | --- |
| Five days out | **Monday, August 17, 2026** |
| The day before | **Friday, August 21, 2026** |

Move the event date in **Event details** and both dates move with it. Each one is
only ever sent once. Dates are counted in Eastern time, not the server's clock.

Everyone who left an email when they signed up gets a personalized note: when and
where the games are, the after party, what *they* are down to bring, and anything
still unclaimed. The Reminders tab shows you the exact message before it goes.

**Right now it runs in manual mode.** Nothing is emailed automatically, because no
mail provider is connected. On each reminder date the console hands you the
finished message to paste into an email or the group chat, and you press
*Mark as sent*.

### Making reminders send themselves

Two things have to be true: the app is hosted somewhere always-on (see below), and
a mail provider is connected.

1. Make a free account at [resend.com](https://resend.com) and verify the address
   you want the reminders to come from.
2. Put the key and address in `.env.local`:
   ```
   RESEND_API_KEY=re_your_key_here
   REMINDER_FROM=Founders Games <you@yourdomain.com>
   PUBLIC_BASE_URL=https://your-live-address
   ```
3. Have your host call this once a day — Vercel Cron, a scheduled GitHub Action,
   or Windows Task Scheduler all work:
   ```
   GET https://your-live-address/api/cron/reminders?key=<CRON_SECRET>
   ```
   `CRON_SECRET` is already set in `.env.local`. Calling it repeatedly is safe: a
   reminder only ever sends once, and if every email fails it stays queued and
   tries again the next day.

You can also hit **Send now** in the Reminders tab at any point to fire one early.

## Where the data lives

Everything — the event details, the categories, every sign-up — is one JSON
document.

- **Running locally:** the file `data/founders-games.json`. Back it up by copying
  it. Delete it and the app rebuilds a fresh sheet next time it starts.
- **Running on Netlify:** Netlify Database, a managed Postgres database that is
  provisioned automatically with the site. No separate database account is
  needed.

The code picks the right one automatically. Writes are safe either way: if two
neighbors press "Sign up" at the same instant, neither one gets lost.

The first database-backed deployment imports the existing Netlify Blobs document
automatically, preserving event settings and sign-ups from earlier deployments.

To wipe local test sign-ups but keep your categories and items:

```bash
npm run clear-signups
```

---

## Deploying to Netlify

No GitHub, no git, no dashboard clicking. You publish straight from this folder
with four commands. Everything else is already set up.

**1. Set your password first.** Open `.env.local` in Notepad and change
`ADMIN_PASSWORD` to something only you know. Save it.

**2. Sign in to Netlify** (opens your browser once, then remembers you):

```bash
npm run login
```

**3. Create the site.** It will ask you to name it — pick something like
`lake-ridge-founders-games`. That name becomes your web address:

```bash
npm run connect
```

**4. Send up your settings, then publish:**

```bash
npm run push-settings
```

```bash
npm run deploy
```

The deploy prints your live address. `npm run open` opens it in a browser.

That's it — send the address to the neighborhood.

### Whenever you change something

Only needed if you edit the code. Everything you change *inside* the admin
console (sign-ups, categories, event details) saves live and needs no deploy.

```bash
npm run deploy
```

To try changes at a temporary address first, use `npm run preview`. It publishes
to a throwaway link that nobody else has and leaves the real site untouched; once
it looks right, `npm run deploy` promotes it.

### Changing your password later

Edit `.env.local`, then:

```bash
npm run push-settings
```

### What `push-settings` sends

Your `ADMIN_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`, `EVENT_TIMEZONE`, and — if
you filled them in — the email settings. It refuses to run while the password is
still the default, so you can't accidentally publish with `founders2026`.

### About the reminders on Netlify

`netlify/functions/daily-reminders.mjs` runs once a day at 13:00 UTC (9am Eastern
in summer) and asks the app whether a reminder is due. The app decides, and makes
sure each reminder only ever sends once. If email isn't configured, this does
nothing and you keep using the console's manual mode.

### A note on the free tier

Netlify's free plan comfortably covers a neighborhood potluck. The app stores a
single small state record in Netlify Database.

---

## Built with

Next.js 15, React 19, TypeScript, Tailwind CSS 4, and Netlify Database with
Drizzle ORM (with a plain JSON file when running locally).
