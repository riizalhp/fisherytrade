import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    user: session
      ? {
          email: session.email,
          name: session.name,
          picture: session.picture,
        }
      : null,
  });
}
