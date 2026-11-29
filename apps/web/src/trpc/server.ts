import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { appRouter, createTRPCContext } from '@fisherytrade/api';
import { auth } from '@fisherytrade/auth';

/** Caller tanpa sesi untuk data publik (katalog, gudang). */
export const api = appRouter.createCaller(
  await createTRPCContext({
    session: null,
    user: null,
  })
);

/** Sesi Better Auth untuk request ini. Di-cache per request. */
export const getSession = cache(async () => {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch (error) {
    console.error('Gagal membaca sesi:', error);
    return null;
  }
});

/** Caller dengan sesi pengguna yang sedang masuk, untuk area /akun. */
export async function getAuthedApi() {
  const session = await getSession();
  return appRouter.createCaller(
    await createTRPCContext({
      session,
      user: session?.user ?? null,
    })
  );
}
