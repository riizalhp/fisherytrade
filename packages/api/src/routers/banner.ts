import { z } from 'zod';
import { router, publicProcedure } from '../trpc.js';
import {
  readBanners,
  createBannerStorage,
  updateBannerStorage,
  deleteBannerStorage,
  reorderBannersStorage,
  toggleBannerActiveStorage,
} from '../services/banner-storage.js';

export const bannerRouter = router({
  list: publicProcedure
    .input(
      z
        .object({
          onlyActive: z.boolean().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const banners = await readBanners();
      if (input?.onlyActive) {
        return banners.filter((b) => b.isActive);
      }
      return banners;
    }),

  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const banners = await readBanners();
      const banner = banners.find((b) => b.id === input.id);
      if (!banner) {
        throw new Error(`Banner with id ${input.id} not found`);
      }
      return banner;
    }),

  create: publicProcedure
    .input(
      z.object({
        titleId: z.string().min(1, 'Judul Bahasa Indonesia wajib diisi'),
        titleEn: z.string().min(1, 'Judul Bahasa Inggris wajib diisi'),
        subtitleId: z.string().optional(),
        subtitleEn: z.string().optional(),
        badge: z.string().optional(),
        badgeEn: z.string().optional(),
        imageUrl: z.string().min(1, 'URL Gambar banner wajib diisi'),
        targetUrl: z.string().default(''),
        isActive: z.boolean().default(true),
        order: z.number().int().optional(),
        openNewTab: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await createBannerStorage(input);
    }),

  update: publicProcedure
    .input(
      z.object({
        id: z.string(),
        titleId: z.string().optional(),
        titleEn: z.string().optional(),
        subtitleId: z.string().optional(),
        subtitleEn: z.string().optional(),
        badge: z.string().optional(),
        badgeEn: z.string().optional(),
        imageUrl: z.string().optional(),
        targetUrl: z.string().optional(),
        isActive: z.boolean().optional(),
        order: z.number().int().optional(),
        openNewTab: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      return await updateBannerStorage(id, data);
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return await deleteBannerStorage(input.id);
    }),

  reorder: publicProcedure
    .input(z.object({ orderedIds: z.array(z.string()) }))
    .mutation(async ({ input }) => {
      return await reorderBannersStorage(input.orderedIds);
    }),

  toggleActive: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return await toggleBannerActiveStorage(input.id);
    }),

  presetImages: publicProcedure.query(() => {
    return [
      {
        label: 'Hero Promo 16:9 (Default)',
        url: '/images/banner-hero-16-9.webp',
        category: 'Hero Banners',
      },
      {
        label: 'Processing Room Cold Storage',
        url: '/images/hero-processing-room.webp',
        category: 'Facilities',
      },
      {
        label: 'Sunrise Catch Fishing Deck',
        url: '/images/auth/sunrise-catch-fishing-deck.webp',
        category: 'Harvest',
      },
      {
        label: 'Busy Fish Market Silver Catch',
        url: '/images/auth/busy-fish-market-silver-catch.webp',
        category: 'Market',
      },
      {
        label: 'Seafood Processing In Action',
        url: '/images/auth/seafood-processing-in-action.webp',
        category: 'Processing',
      },
      {
        label: 'Cold Storage Muara Baru (Jakarta)',
        url: '/images/warehouses/cold-storage-muara-baru.webp',
        category: 'Warehouses',
      },
      {
        label: 'Cold Storage Bitung (Sulut)',
        url: '/images/warehouses/cold-storage-bitung.webp',
        category: 'Warehouses',
      },
      {
        label: 'Cold Storage Benoa (Bali)',
        url: '/images/warehouses/cold-storage-benoa.webp',
        category: 'Warehouses',
      },
      {
        label: 'Cold Storage Lamongan (Jatim)',
        url: '/images/warehouses/cold-storage-lamongan.webp',
        category: 'Warehouses',
      },
      {
        label: 'Cakalang Utuh Beku',
        url: '/images/products/02-cakalang-utuh-beku.webp',
        category: 'Commodities',
      },
      {
        label: 'Yellowfin Tuna Loin Beku',
        url: '/images/products/08-yellowfin-tuna-loin-beku.webp',
        category: 'Commodities',
      },
      {
        label: 'Udang Vaname Beku Fresh',
        url: '/images/products/06-udang-vaname-beku-fresh.webp',
        category: 'Commodities',
      },
    ];
  }),
});
