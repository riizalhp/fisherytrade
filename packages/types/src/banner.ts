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

export type CreateBannerInput = Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateBannerInput = Partial<CreateBannerInput>;
