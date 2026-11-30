export function getRevalidateSecret(): string {
  return (
    process.env.REVALIDATE_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    ''
  );
}

function getWebBaseCandidates(): string[] {
  const raw = [
    process.env.WEB_INTERNAL_URL,
    process.env.NEXT_PUBLIC_WEB_URL,
    'http://web:4001',
    'http://127.0.0.1:4001',
  ];

  const unique = new Set<string>();
  for (const item of raw) {
    const clean = item?.trim().replace(/\/+$/, '');
    if (clean && /^https?:\/\//i.test(clean)) {
      unique.add(clean);
    }
  }
  return Array.from(unique);
}

/**
 * Mengirim permintaan purge cache on-demand ke apps/web secara non-blocking.
 */
export async function triggerWebRevalidation(
  tags: string[] = ['landing-page'],
  paths: string[] = ['/id/perusahaan', '/en/perusahaan']
): Promise<boolean> {
  const secret = getRevalidateSecret();
  if (!secret) return false;

  for (const baseUrl of getWebBaseCandidates()) {
    try {
      const res = await fetch(`${baseUrl}/api/revalidate`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-revalidate-secret': secret,
        },
        body: JSON.stringify({ tags, paths }),
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) return true;
    } catch {
      // Coba kandidat URL berikutnya tanpa memblokir transaksi publish
    }
  }

  return false;
}
