import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/auth';
import { getAdminBoard, getEvent, stats } from '@/lib/queries';
import {
  bodyFor,
  emailConfigured,
  listReminders,
  recipients,
  signupsMissingEmail,
  subjectFor,
  todayIso,
} from '@/lib/reminders';
import { SiteHeader } from '@/components/SiteHeader';
import { AdminConsole } from '@/components/AdminConsole';
import type { ReminderView } from '@/components/RemindersTab';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!(await isAdmin())) redirect('/admin/login');

  const event = await getEvent();
  const { categories, slots, signups } = await getAdminBoard();
  const s = await stats();

  const today = todayIso();
  const reminders: ReminderView[] = await Promise.all(
    (await listReminders()).map(async (r) => ({
      ...r,
      subject: await subjectFor(r),
      body: await bodyFor(r),
      isDue: !r.sent_at && Boolean(r.send_on) && r.send_on <= today,
    }))
  );

  return (
    <>
      <SiteHeader admin />
      <AdminConsole
        event={event}
        categories={categories}
        slots={slots}
        signups={signups}
        stats={s}
        reminders={reminders}
        reminderMeta={{
          recipientCount: (await recipients()).length,
          missingEmail: await signupsMissingEmail(),
          emailReady: emailConfigured(),
          today,
        }}
      />
    </>
  );
}
