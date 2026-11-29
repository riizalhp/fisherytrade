import { redirect } from 'next/navigation';
import { asLocale, href } from '../../../../lib/site';

export default async function NegotiationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  redirect(href(loc, '/akun'));
}
