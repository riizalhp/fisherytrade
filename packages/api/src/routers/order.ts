import { z } from 'zod';
import { router, protectedProcedure, adminProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';

export const orderRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const isBuyer = ctx.user.role === 'BUYER';
    return await ctx.db.order.findMany({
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
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                nameId: true,
                nameEn: true,
                form: true,
                packaging: true,
              },
            },
            warehouse: {
              select: {
                code: true,
                name: true,
                city: true,
              },
            },
          },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            amount: true,
            totalAmount: true,
            issuedAt: true,
            paidAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const order = await ctx.db.order.findUnique({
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
          items: {
            include: {
              product: true,
              warehouse: true,
            },
          },
          invoice: {
            include: {
              paymentProofs: true,
            },
          },
        },
      });

      if (!order) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Pesanan tidak ditemukan.',
        });
      }

      if (ctx.user.role === 'BUYER' && order.buyerId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Akses ditolak.',
        });
      }

      return order;
    }),

  updateStatus: adminProcedure
    .input(
      z.object({
        orderId: z.string(),
        status: z.enum([
          'PREPARING',
          'SHIPPED',
          'COMPLETED',
          'CANCELLED',
        ]),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: input.orderId },
          include: { items: true },
        });

        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Pesanan tidak ditemukan.' });
        }

        // Jika pesanan dibatalkan sebelum pengiriman namun sudah dipotong stoknya, kembalikan stok
        if (input.status === 'CANCELLED' && order.status === 'PAID') {
          for (const item of order.items) {
            const stock = await tx.warehouseStock.findUnique({
              where: {
                productId_warehouseId: {
                  productId: item.productId,
                  warehouseId: item.warehouseId,
                },
              },
            });

            if (stock) {
              const newBalance = stock.availableStockKg + item.quantityKg;
              await tx.warehouseStock.update({
                where: { id: stock.id },
                data: { availableStockKg: newBalance },
              });

              await tx.stockMutation.create({
                data: {
                  productId: item.productId,
                  warehouseId: item.warehouseId,
                  type: 'ORDER_RELEASED',
                  quantityKg: item.quantityKg,
                  balanceAfterKg: newBalance,
                  reason: `Pengembalian stok dari pembatalan pesanan ${order.orderNumber}`,
                  referenceId: order.id,
                  actorId: ctx.user.id,
                },
              });
            }
          }
        }

        const updated = await tx.order.update({
          where: { id: input.orderId },
          data: {
            status: input.status,
            notes: input.notes,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: ctx.user.id,
            actorEmail: ctx.user.email,
            actorRole: ctx.user.role,
            ipAddress: ctx.clientIp,
            userAgent: ctx.userAgent,
            category: 'SYSTEM_OPS',
            severity: input.status === 'CANCELLED' ? 'WARNING' : 'NOTICE',
            action: `ORDER_STATUS_${input.status}`,
            summary: `Status pesanan ${order.orderNumber} diubah dari ${order.status} menjadi ${input.status}.`,
            targetType: 'Order',
            targetId: order.id,
            details: JSON.stringify({
              orderNumber: order.orderNumber,
              previousStatus: order.status,
              newStatus: input.status,
              notes: input.notes,
            }),
          },
        });

        return updated;
      });
    }),
});
