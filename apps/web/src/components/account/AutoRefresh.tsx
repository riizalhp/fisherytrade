'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Memuat ulang data server secara berkala selama tab terlihat.
 * Pengganti sementara sampai chat WebSocket (arsitektur v1.1) tersedia.
 */
export function AutoRefresh({ intervalMs = 20000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
