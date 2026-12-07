import { z } from 'zod';
import { router, publicProcedure, adminProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';

async function resolveActorId(
  tx: any,
  user?: { id?: string | null; email?: string | null } | null
): Promise<string | null> {
  if (!user?.id && !user?.email) return null;
  const userInDb = await tx.user.findFirst({
    where: {
      OR: [
        ...(user.id ? [{ id: user.id }] : []),
        ...(user.email ? [{ email: user.email }] : []),
        { role: 'ADMIN' },
      ],
    },
    select: { id: true },
  });
  return userInDb?.id ?? null;
}

export const productRouter = router({
  list: publicProcedure
    .input(
      z
        .object({
          warehouseId: z.string().optional(),
          form: z.string().optional(),
          search: z.string().optional(),
          isActive: z.boolean().default(true),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {
        isActive: input?.isActive ?? true,
      };

      if (input?.form) {
        where.form = { contains: input.form, mode: 'insensitive' };
      }

      if (input?.search) {
        where.OR = [
          { nameId: { contains: input.search, mode: 'insensitive' } },
          { nameEn: { contains: input.search, mode: 'insensitive' } },
          { species: { contains: input.search, mode: 'insensitive' } },
          { sku: { contains: input.search, mode: 'insensitive' } },
        ];
      }

      if (input?.warehouseId) {
        where.stocks = {
          some: {
            warehouseId: input.warehouseId,
            availableStockKg: { gt: 0 },
          },
        };
      }

      const products = await ctx.db.product.findMany({
        where,
        include: {
          stocks: {
            include: {
              warehouse: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  city: true,
                  province: true,
                  storageTypes: true,
                  storageCondition: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return products.map((p) => ({
        ...p,
        refPriceUsd: p.refPriceUsd ? Number(p.refPriceUsd) : null,
      }));
    }),

  bySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const product = await ctx.db.product.findUnique({
        where: { slug: input.slug },
        include: {
          stocks: {
            include: {
              warehouse: true,
            },
          },
        },
      });

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Produk tidak ditemukan di katalog.',
        });
      }

      return {
        ...product,
        refPriceUsd: product.refPriceUsd ? Number(product.refPriceUsd) : null,
      };
    }),

  listAll: adminProcedure
    .input(
      z
        .object({
          search: z.string().optional(),
          isActive: z.boolean().optional(),
          species: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};

      if (input?.isActive !== undefined) {
        where.isActive = input.isActive;
      }

      if (input?.species?.trim()) {
        where.species = input.species.trim();
      }

      if (input?.search?.trim()) {
        const q = input.search.trim();
        where.OR = [
          { nameId: { contains: q, mode: 'insensitive' } },
          { nameEn: { contains: q, mode: 'insensitive' } },
          { species: { contains: q, mode: 'insensitive' } },
          { sku: { contains: q, mode: 'insensitive' } },
        ];
      }

      const products = await ctx.db.product.findMany({
        where,
        include: {
          stocks: {
            select: {
              id: true,
              warehouseId: true,
              availableStockKg: true,
              reservedStockKg: true,
              warehouse: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  city: true,
                },
              },
            },
          },
          _count: {
            select: {
              orderItems: true,
              stockMutations: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      });

      return products.map((p) => ({
        ...p,
        refPriceUsd: p.refPriceUsd ? Number(p.refPriceUsd) : null,
      }));
    }),

  byId: adminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const product = await ctx.db.product.findUnique({
        where: { id: input.id },
        include: {
          stocks: {
            include: {
              warehouse: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  city: true,
                },
              },
            },
          },
          _count: {
            select: {
              orderItems: true,
              stockMutations: true,
            },
          },
        },
      });

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Data produk tidak ditemukan.',
        });
      }

      return {
        ...product,
        refPriceUsd: product.refPriceUsd ? Number(product.refPriceUsd) : null,
      };
    }),

  create: adminProcedure
    .input(
      z.object({
        sku: z.string().trim().min(3, 'SKU minimal 3 karakter').max(50),
        slug: z.string().trim().min(3),
        nameId: z.string().trim().min(3, 'Nama produk (ID) minimal 3 karakter'),
        nameEn: z.string().trim().min(3, 'Nama produk (EN) minimal 3 karakter'),
        species: z.string().trim().min(2, 'Spesies wajib diisi'),
        scientificName: z.string().trim().optional(),
        form: z.string().trim().min(1, 'Bentuk olahan wajib diisi'),
        grade: z.string().trim().optional(),
        packaging: z.string().trim().min(1, 'Kemasan wajib diisi'),
        minOrderKg: z.number().int().positive().default(100),
        refPriceIdr: z.number().int().positive(),
        refPriceUsd: z.number().positive().optional(),
        images: z.array(z.string()).default([]),
        descriptionId: z.string().trim().optional(),
        descriptionEn: z.string().trim().optional(),
        storageType: z.string().trim().min(2).max(60).default('Cold Storage'),
        storageRequirement: z.string().trim().max(120).optional(),
        isActive: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const normalizedSku = input.sku.toUpperCase();
        const existingSku = await tx.product.findUnique({
          where: { sku: normalizedSku },
          select: { id: true },
        });
        if (existingSku) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `SKU "${normalizedSku}" sudah terdaftar. Gunakan kode SKU lain.`,
          });
        }

        const created = await tx.product.create({
          data: {
            ...input,
            sku: normalizedSku,
          },
          include: {
            stocks: {
              select: {
                id: true,
                warehouseId: true,
                availableStockKg: true,
                reservedStockKg: true,
              },
            },
            _count: {
              select: {
                orderItems: true,
                stockMutations: true,
              },
            },
          },
        });

        const actorId = await resolveActorId(tx, ctx.user);
        if (actorId) {
          await tx.auditLog.create({
            data: {
              actorId,
              actorEmail: ctx.user?.email ?? null,
              actorRole: ctx.user?.role ?? 'ADMIN',
              ipAddress: ctx.clientIp,
              userAgent: ctx.userAgent,
              category: 'SYSTEM_OPS',
              severity: 'INFO',
              action: 'PRODUCT_CREATED',
              summary: `Produk baru "${created.nameId}" (${created.sku}) ditambahkan ke katalog.`,
              targetType: 'Product',
              targetId: created.id,
              details: JSON.stringify({
                sku: created.sku,
                nameId: created.nameId,
                species: created.species,
                form: created.form,
                refPriceIdr: created.refPriceIdr,
              }),
            },
          });
        }

        return {
          ...created,
          refPriceUsd: created.refPriceUsd ? Number(created.refPriceUsd) : null,
        };
      });
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          sku: z.string().trim().min(3, 'SKU minimal 3 karakter').max(50).optional(),
          nameId: z.string().trim().min(3, 'Nama produk (ID) minimal 3 karakter').optional(),
          nameEn: z.string().trim().min(3, 'Nama produk (EN) minimal 3 karakter').optional(),
          species: z.string().trim().min(2, 'Spesies wajib diisi').optional(),
          scientificName: z.string().trim().nullable().optional(),
          form: z.string().trim().min(1, 'Bentuk olahan wajib diisi').optional(),
          grade: z.string().trim().nullable().optional(),
          packaging: z.string().trim().min(1, 'Kemasan wajib diisi').optional(),
          minOrderKg: z.number().int().positive().optional(),
          refPriceIdr: z.number().int().positive().optional(),
          refPriceUsd: z.number().positive().nullable().optional(),
          images: z.array(z.string()).optional(),
          descriptionId: z.string().trim().nullable().optional(),
          descriptionEn: z.string().trim().nullable().optional(),
          storageType: z.string().trim().min(2).max(60).optional(),
          storageRequirement: z.string().trim().max(120).nullable().optional(),
          isActive: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const existing = await tx.product.findUnique({
          where: { id: input.id },
        });

        if (!existing) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Data produk tidak ditemukan.',
          });
        }

        const nextSku = input.data.sku ? input.data.sku.toUpperCase() : undefined;
        if (nextSku && nextSku !== existing.sku) {
          const conflict = await tx.product.findUnique({
            where: { sku: nextSku },
            select: { id: true },
          });
          if (conflict) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: `SKU "${nextSku}" sudah digunakan oleh produk lain.`,
            });
          }
        }

        const updated = await tx.product.update({
          where: { id: input.id },
          data: {
            ...(nextSku !== undefined ? { sku: nextSku } : {}),
            ...(input.data.nameId !== undefined ? { nameId: input.data.nameId } : {}),
            ...(input.data.nameEn !== undefined ? { nameEn: input.data.nameEn } : {}),
            ...(input.data.species !== undefined ? { species: input.data.species } : {}),
            ...(input.data.scientificName !== undefined
              ? { scientificName: input.data.scientificName || null }
              : {}),
            ...(input.data.form !== undefined ? { form: input.data.form } : {}),
            ...(input.data.grade !== undefined ? { grade: input.data.grade || null } : {}),
            ...(input.data.packaging !== undefined ? { packaging: input.data.packaging } : {}),
            ...(input.data.minOrderKg !== undefined ? { minOrderKg: input.data.minOrderKg } : {}),
            ...(input.data.refPriceIdr !== undefined ? { refPriceIdr: input.data.refPriceIdr } : {}),
            ...(input.data.refPriceUsd !== undefined ? { refPriceUsd: input.data.refPriceUsd } : {}),
            ...(input.data.images !== undefined ? { images: input.data.images } : {}),
            ...(input.data.descriptionId !== undefined
              ? { descriptionId: input.data.descriptionId || null }
              : {}),
            ...(input.data.descriptionEn !== undefined
              ? { descriptionEn: input.data.descriptionEn || null }
              : {}),
            ...(input.data.storageType !== undefined
              ? { storageType: input.data.storageType.trim() }
              : {}),
            ...(input.data.storageRequirement !== undefined
              ? { storageRequirement: input.data.storageRequirement || null }
              : {}),
            ...(input.data.isActive !== undefined ? { isActive: input.data.isActive } : {}),
          },
          include: {
            stocks: {
              select: {
                id: true,
                warehouseId: true,
                availableStockKg: true,
                reservedStockKg: true,
                warehouse: {
                  select: {
                    id: true,
                    code: true,
                    name: true,
                    city: true,
                  },
                },
              },
            },
            _count: {
              select: {
                orderItems: true,
                stockMutations: true,
              },
            },
          },
        });

        const actorId = await resolveActorId(tx, ctx.user);
        if (actorId) {
          await tx.auditLog.create({
            data: {
              actorId,
              actorEmail: ctx.user?.email ?? null,
              actorRole: ctx.user?.role ?? 'ADMIN',
              ipAddress: ctx.clientIp,
              userAgent: ctx.userAgent,
              category: 'SYSTEM_OPS',
              severity: 'NOTICE',
              action: 'PRODUCT_UPDATED',
              summary: `Data produk "${updated.nameId}" (${updated.sku}) diperbarui.`,
              targetType: 'Product',
              targetId: updated.id,
              details: JSON.stringify({
                before: {
                  sku: existing.sku,
                  nameId: existing.nameId,
                  refPriceIdr: existing.refPriceIdr,
                  isActive: existing.isActive,
                },
                after: {
                  sku: updated.sku,
                  nameId: updated.nameId,
                  refPriceIdr: updated.refPriceIdr,
                  isActive: updated.isActive,
                },
              }),
            },
          });
        }

        return {
          ...updated,
          refPriceUsd: updated.refPriceUsd ? Number(updated.refPriceUsd) : null,
        };
      });
    }),

  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const product = await tx.product.findUnique({
          where: { id: input.id },
          include: {
            stocks: {
              select: {
                availableStockKg: true,
                reservedStockKg: true,
              },
            },
            _count: {
              select: {
                orderItems: true,
                stockMutations: true,
              },
            },
          },
        });

        if (!product) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Data produk tidak ditemukan.',
          });
        }

        const totalActiveStock = product.stocks.reduce(
          (sum, s) => sum + s.availableStockKg + s.reservedStockKg,
          0
        );

        if (totalActiveStock > 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Produk "${product.nameId}" masih memiliki ${totalActiveStock.toLocaleString('id-ID')} kg stok di gudang. Kosongkan stok atau nonaktifkan produk.`,
          });
        }

        if (product._count.orderItems > 0 || product._count.stockMutations > 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Produk "${product.nameId}" memiliki riwayat pesanan atau mutasi stok. Gunakan status Nonaktif agar jejak audit tetap aman.`,
          });
        }

        await tx.product.delete({
          where: { id: input.id },
        });

        const actorId = await resolveActorId(tx, ctx.user);
        if (actorId) {
          await tx.auditLog.create({
            data: {
              actorId,
              actorEmail: ctx.user?.email ?? null,
              actorRole: ctx.user?.role ?? 'ADMIN',
              ipAddress: ctx.clientIp,
              userAgent: ctx.userAgent,
              category: 'SYSTEM_OPS',
              severity: 'WARNING',
              action: 'PRODUCT_DELETED',
              summary: `Produk "${product.nameId}" (${product.sku}) dihapus permanen.`,
              targetType: 'Product',
              targetId: product.id,
              details: JSON.stringify({
                sku: product.sku,
                nameId: product.nameId,
                species: product.species,
              }),
            },
          });
        }

        return { success: true, id: input.id };
      });
    }),
});
