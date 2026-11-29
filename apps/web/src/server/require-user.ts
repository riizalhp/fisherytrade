import 'server-only';
import { redirect } from 'next/navigation';
import { getSession } from '../trpc/server';
import { href, type Locale } from '../lib/site';

/** Mengembalikan sesi, atau mengarahkan ke halaman masuk dengan ?next= ke halaman asal. */
export async function requireUser(locale: Locale, nextPath: string) {
  const session = await getSession();
  if (!session?.user) {
    redirect(`${href(locale, '/masuk')}?next=${encodeURIComponent(nextPath)}`);
  }
  return session;
}
