import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, publicProcedure, adminProcedure } from '../trpc.js';

const optionKind = z.enum([
  'form',
  'grade',
  'packaging_inner',
  'packaging_master',
  'packaging_method',
  'storage_type',
]);

export const productOptionRouter = router({
  list: publicProcedure
    .input(z.object({ kind: optionKind.optional() }).optional())
    .query(async ({ ctx, input }) => {
      return await ctx.db.productOption.findMany({
        where: input?.kind ? { kind: input.kind } : undefined,
        orderBy: [{ kind: 'asc' }, { order: 'asc' }, { value: 'asc' }],
      });
    }),

  create: adminProcedure
    .input(
      z.object({
        kind: optionKind,
        value: z.string().trim().min(2).max(80),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.productOption.findFirst({
        where: {
          kind: input.kind,
          value: { equals: input.value, mode: 'insensitive' },
        },
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Pilihan dengan nama ini sudah ada.',
        });
      }

      const last = await ctx.db.productOption.findFirst({
        where: { kind: input.kind },
        orderBy: { order: 'desc' },
        select: { order: true },
      });

      return await ctx.db.productOption.create({
        data: {
          kind: input.kind,
          value: input.value,
          order: (last?.order ?? 0) + 1,
        },
      });
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        value: z.string().trim().min(2).max(80),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.productOption.findUnique({
        where: { id: input.id },
      });

      if (!target) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Pilihan tidak ditemukan.',
        });
      }

      const duplicate = await ctx.db.productOption.findFirst({
        where: {
          kind: target.kind,
          value: { equals: input.value, mode: 'insensitive' },
          id: { not: input.id },
        },
      });

      if (duplicate) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Pilihan dengan nama ini sudah ada.',
        });
      }

      return await ctx.db.productOption.update({
        where: { id: input.id },
        data: { value: input.value },
      });
    }),

  delete: adminProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
    await ctx.db.productOption.delete({ where: { id: input.id } });
    return { success: true };
  }),
});
