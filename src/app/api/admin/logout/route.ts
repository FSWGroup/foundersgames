import { NextResponse } from 'next/server';
import { ADMIN_COOKIE } from '@/lib/auth';

export async function POST(req: Request) {
  const url = new URL(req.url);
  const res = NextResponse.redirect(new URL('/', url.origin), { status: 303 });
  res.cookies.set(ADMIN_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}
