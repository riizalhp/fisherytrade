import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { api } from '../trpc/server';
import type { Banner } from '@fisherytrade/api';

export const getBannersCached = unstable_cache(
  async () => {
    return await api.banner.list();
  },
  ['home-banners-list'],
  {
    revalidate: 60,
    tags: ['home-banners'],
  }
);

export const getBanners = cache(async (options?: { onlyActive?: boolean }): Promise<Banner[]> => {
  try {
    const list = await getBannersCached();
    if (options?.onlyActive) {
      return list.filter((b) => b.isActive);
    }
    return list;
  } catch (err) {
    console.error('Gagal memuat banner promo:', err);
    return [];
  }
});
