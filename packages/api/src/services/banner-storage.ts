import { prisma } from '@fisherytrade/db';
import { deleteFromSeaweed } from './storage.js';

export interface Banner {
  id: string;
  titleId: string;
  titleEn: string;
  subtitleId?: string;
  subtitleEn?: string;
  badge?: string;
  badgeEn?: string;
  imageUrl: string;
  targetUrl: string;
  isActive: boolean;
  order: number;
  openNewTab?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CreateBannerInput = Omit<Banner, 'id' | 'createdAt' | 'updatedAt' | 'order'> & {
  order?: number;
};
export type UpdateBannerInput = Partial<CreateBannerInput>;

type BannerRow = {
  id: string;
  titleId: string;
  titleEn: string;
  subtitleId: string | null;
  subtitleEn: string | null;
  badge: string | null;
  badgeEn: string | null;
  imageUrl: string;
  targetUrl: string;
  isActive: boolean;
  order: number;
  openNewTab: boolean;
  createdAt: Date;
  updatedAt: Date;
};

/** Tanggal database diubah ke string ISO agar bentuknya sama seperti tipe Banner di UI. */
function toBanner(row: BannerRow): Banner {
  return {
    id: row.id,
    titleId: row.titleId,
    titleEn: row.titleEn,
    subtitleId: row.subtitleId ?? undefined,
    subtitleEn: row.subtitleEn ?? undefined,
    badge: row.badge ?? undefined,
    badgeEn: row.badgeEn ?? undefined,
    imageUrl: row.imageUrl,
    targetUrl: row.targetUrl,
    isActive: row.isActive,
    order: row.order,
    openNewTab: row.openNewTab,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function readBanners(): Promise<Banner[]> {
  const rows = await prisma.banner.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  return rows.map(toBanner);
}

export async function createBannerStorage(input: CreateBannerInput): Promise<Banner> {
  let order = input.order;
  if (order === undefined) {
    const aggregate = await prisma.banner.aggregate({ _max: { order: true } });
    order = (aggregate._max.order ?? 0) + 1;
  }

  const row = await prisma.banner.create({
    data: {
      titleId: input.titleId,
      titleEn: input.titleEn,
      subtitleId: input.subtitleId ?? null,
      subtitleEn: input.subtitleEn ?? null,
      badge: input.badge ?? null,
      badgeEn: input.badgeEn ?? null,
      imageUrl: input.imageUrl,
      targetUrl: input.targetUrl ?? '',
      isActive: input.isActive ?? true,
      order,
      openNewTab: input.openNewTab ?? false,
    },
  });
  return toBanner(row);
}

export async function updateBannerStorage(id: string, input: UpdateBannerInput): Promise<Banner> {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw new Error(`Banner with ID ${id} not found`);
  }

  const row = await prisma.banner.update({
    where: { id },
    data: {
      titleId: input.titleId,
      titleEn: input.titleEn,
      subtitleId: input.subtitleId,
      subtitleEn: input.subtitleEn,
      badge: input.badge,
      badgeEn: input.badgeEn,
      imageUrl: input.imageUrl,
      targetUrl: input.targetUrl,
      isActive: input.isActive,
      order: input.order,
      openNewTab: input.openNewTab,
    },
  });
  return toBanner(row);
}

export async function deleteBannerStorage(id: string): Promise<boolean> {
  const existing = await prisma.banner.findUnique({
    where: { id },
    select: { id: true, imageUrl: true },
  });
  if (!existing) return false;

  await prisma.banner.delete({ where: { id } });

  // Rapikan urutan sisanya supaya tidak berlubang.
  const rest = await prisma.banner.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
  await prisma.$transaction(
    rest.map((banner, index) =>
      prisma.banner.update({ where: { id: banner.id }, data: { order: index + 1 } })
    )
  );

  // Hapus file di SeaweedFS bila tidak lagi dipakai oleh banner lain.
  if (
    existing.imageUrl.startsWith('/api/media/') &&
    !rest.some((banner) => banner.imageUrl === existing.imageUrl)
  ) {
    const key = existing.imageUrl.replace(/^\/api\/media\//, '');
    await deleteFromSeaweed(key);
  }
  return true;
}

export async function reorderBannersStorage(orderedIds: string[]): Promise<Banner[]> {
  const banners = await prisma.banner.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  const bannerMap = new Map(banners.map((b) => [b.id, b]));
  const reordered: string[] = [];

  orderedIds.forEach((id) => {
    if (bannerMap.has(id)) {
      reordered.push(id);
      bannerMap.delete(id);
    }
  });
  bannerMap.forEach((_, id) => reordered.push(id));

  await prisma.$transaction(
    reordered.map((id, index) =>
      prisma.banner.update({ where: { id }, data: { order: index + 1 } })
    )
  );

  return readBanners();
}

export async function toggleBannerActiveStorage(id: string): Promise<Banner> {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw new Error(`Banner with ID ${id} not found`);
  }

  const row = await prisma.banner.update({
    where: { id },
    data: { isActive: !existing.isActive },
  });
  return toBanner(row);
}
