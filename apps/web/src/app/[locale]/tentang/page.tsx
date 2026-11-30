import { redirect } from 'next/navigation';
import { asLocale, href } from '../../../lib/site';

export default async function AboutRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(href(asLocale(locale), '/perusahaan'));
}
