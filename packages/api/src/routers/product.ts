import { z } from 'zod';
import { router, publicProcedure, adminProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';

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

  create: adminProcedure
    .input(
      z.object({
        sku: z.string().min(3),
        slug: z.string().min(3),
        nameId: z.string().min(3),
        nameEn: z.string().min(3),
        species: z.string(),
        scientificName: z.string().optional(),
        form: z.string(),
        grade: z.string().optional(),
        packaging: z.string(),
        minOrderKg: z.number().int().positive().default(100),
        refPriceIdr: z.number().int().positive(),
        refPriceUsd: z.number().optional(),
        images: z.array(z.string()).default([]),
        descriptionId: z.string().optional(),
        descriptionEn: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.product.create({
        data: input,
      });
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          nameId: z.string().optional(),
          nameEn: z.string().optional(),
          species: z.string().optional(),
          scientificName: z.string().optional(),
          form: z.string().optional(),
          grade: z.string().optional(),
          packaging: z.string().optional(),
          minOrderKg: z.number().int().positive().optional(),
          refPriceIdr: z.number().int().positive().optional(),
          refPriceUsd: z.number().optional(),
          images: z.array(z.string()).optional(),
          descriptionId: z.string().optional(),
          descriptionEn: z.string().optional(),
          isActive: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.product.update({
        where: { id: input.id },
        data: input.data,
      });
    }),
});
