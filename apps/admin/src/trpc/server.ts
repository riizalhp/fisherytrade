import 'server-only';
import { headers } from 'next/headers';
import { appRouter, createTRPCContext } from '@fisherytrade/api';
import { getAdminSession } from '@/lib/admin-auth';

export const api = appRouter.createCaller(async () => {
  const session = await getAdminSession();
  const reqHeaders = await headers().catch(() => null);
  const clientIp =
    reqHeaders?.get('cf-connecting-ip') ??
    reqHeaders?.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    reqHeaders?.get('x-real-ip') ??
    null;
  const userAgent = reqHeaders?.get('user-agent') ?? null;

  return createTRPCContext({
    session: null,
    clientIp,
    userAgent,
    user: session
      ? {
          id: session.userId,
          email: session.email,
          name: session.name,
          role: 'ADMIN',
          emailVerified: true,
          image: session.picture,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      : null,
  });
});
