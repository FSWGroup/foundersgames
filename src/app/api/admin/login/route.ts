import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, checkPassword, issueSession } from '@/lib/auth';

export async function POST(req: Request) {
  const form = await req.formData();
  const password = String(form.get('password') ?? '');
  const url = new URL(req.url);

  if (!checkPassword(password)) {
    return NextResponse.redirect(new URL('/admin/login?error=1', url.origin), { status: 303 });
  }

  const res = NextResponse.redirect(new URL('/admin', url.origin), { status: 303 });
  res.cookies.set(ADMIN_COOKIE, issueSession(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    secure: url.protocol === 'https:',
  });
  return res;
}
