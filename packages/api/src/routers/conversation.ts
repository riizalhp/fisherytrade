import { z } from 'zod';
import { router, protectedProcedure, adminProcedure, buyerProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';

export const conversationRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const isBuyer = ctx.user.role === 'BUYER';
    return await ctx.db.conversation.findMany({
      where: isBuyer ? { buyerId: ctx.user.id } : undefined,
      include: {
        buyer: {
          select: {
            id: true,
            name: true,
            email: true,
            company: true,
          },
        },
        product: {
          select: {
            id: true,
            nameId: true,
            nameEn: true,
            sku: true,
          },
        },
        warehouse: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const conv = await ctx.db.conversation.findUnique({
        where: { id: input.id },
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              email: true,
              company: true,
            },
          },
          product: true,
          warehouse: true,
          messages: {
            orderBy: { createdAt: 'asc' },
            include: {
              sender: {
                select: {
                  id: true,
                  name: true,
                  role: true,
                },
              },
            },
          },
        },
      });

      if (!conv) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Percakapan tidak ditemukan.',
        });
      }

      // Otorisasi baris data ketat
      if (ctx.user.role === 'BUYER' && conv.buyerId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Anda tidak memiliki akses ke percakapan ini.',
        });
      }

      return conv;
    }),

  createOrGet: buyerProcedure
    .input(
      z.object({
        productId: z.string().optional(),
        warehouseId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Cek apakah sudah ada percakapan aktif untuk produk & gudang ini
      let conv = await ctx.db.conversation.findFirst({
        where: {
          buyerId: ctx.user.id,
          productId: input.productId ?? null,
          warehouseId: input.warehouseId ?? null,
          status: 'OPEN',
        },
      });

      if (!conv) {
        conv = await ctx.db.conversation.create({
          data: {
            buyerId: ctx.user.id,
            productId: input.productId,
            warehouseId: input.warehouseId,
            status: 'OPEN',
          },
        });
      }

      return conv;
    }),

  sendTextMessage: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        content: z.string().min(1, 'Pesan tidak boleh kosong'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const conv = await ctx.db.conversation.findUnique({
        where: { id: input.conversationId },
      });

      if (!conv) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Percakapan tidak ditemukan.' });
      }

      if (ctx.user.role === 'BUYER' && conv.buyerId !== ctx.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Akses ditolak.' });
      }

      const message = await ctx.db.message.create({
        data: {
          conversationId: input.conversationId,
          senderId: ctx.user.id,
          type: 'TEXT',
          content: input.content,
        },
      });

      await ctx.db.conversation.update({
        where: { id: input.conversationId },
        data: { lastMessageAt: new Date() },
      });

      return message;
    }),

  createOfferCard: adminProcedure
    .input(
      z.object({
        conversationId: z.string(),
        productId: z.string(),
        warehouseId: z.string(),
        quantityKg: z.number().int().positive(),
        pricePerKg: z.number().int().positive(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const totalPrice = input.quantityKg * input.pricePerKg;

      const message = await ctx.db.message.create({
        data: {
          conversationId: input.conversationId,
          senderId: ctx.user.id,
          type: 'OFFER_CARD',
          content: input.notes ?? 'Penawaran harga resmi dari FisheryTrade.',
          offerProductId: input.productId,
          offerWarehouseId: input.warehouseId,
          offerQuantityKg: input.quantityKg,
          offerPricePerKg: input.pricePerKg,
          offerTotalPrice: totalPrice,
          offerStatus: 'PENDING',
        },
      });

      await ctx.db.conversation.update({
        where: { id: input.conversationId },
        data: { lastMessageAt: new Date() },
      });

      return message;
    }),

  acceptOfferCard: buyerProcedure
    .input(
      z.object({
        messageId: z.string(),
        shippingAddress: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const msg = await tx.message.findUnique({
          where: { id: input.messageId },
          include: { conversation: true },
        });

        if (!msg || msg.type !== 'OFFER_CARD' || !msg.offerProductId || !msg.offerWarehouseId) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Kartu penawaran tidak valid.',
          });
        }

        if (msg.conversation.buyerId !== ctx.user.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Hanya pembeli di percakapan ini yang dapat menerima penawaran.',
          });
        }

        if (msg.offerStatus !== 'PENDING') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Penawaran ini sudah diproses atau kedaluwarsa.',
          });
        }

        // 1. Kunci status penawaran
        await tx.message.update({
          where: { id: msg.id },
          data: {
            offerStatus: 'ACCEPTED',
            offerAcceptedAt: new Date(),
          },
        });

        // 2. Kunci harga hasil negosiasi ke dalam Order resmi
        const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomSuffix = Math.floor(1000 + Math.random() * 9000);
        const orderNumber = `ORD-${datePrefix}-${randomSuffix}`;

        const order = await tx.order.create({
          data: {
            orderNumber,
            buyerId: ctx.user.id,
            conversationId: msg.conversationId,
            status: 'DRAFT',
            totalAmount: msg.offerTotalPrice!,
            shippingAddress: input.shippingAddress,
            lockedAt: new Date(),
            items: {
              create: {
                productId: msg.offerProductId,
                warehouseId: msg.offerWarehouseId,
                quantityKg: msg.offerQuantityKg!,
                pricePerKg: msg.offerPricePerKg!,
                subtotal: msg.offerTotalPrice!,
              },
            },
          },
        });

        // 3. Tambahkan pesan sistem konfirmasi di percakapan
        await tx.message.create({
          data: {
            conversationId: msg.conversationId,
            senderId: ctx.user.id,
            type: 'SYSTEM',
            content: `Penawaran harga telah disetujui. Pesanan resmi telah dibuat (${order.orderNumber}). Menunggu invoice dari tim admin.`,
          },
        });

        return order;
      });
    }),
});
