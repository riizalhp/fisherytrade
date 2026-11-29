import { z } from 'zod';
import { router, protectedProcedure, adminProcedure, buyerProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';

export const invoiceRouter = router({
  issue: adminProcedure
    .input(
      z.object({
        orderId: z.string(),
        paymentMethod: z.enum(['QRIS_STATIC', 'BANK_TRANSFER']).default('BANK_TRANSFER'),
        dueDays: z.number().int().default(3),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: input.orderId },
          include: { invoice: true },
        });

        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Pesanan tidak ditemukan.' });
        }

        if (order.invoice) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invoice untuk pesanan ini sudah pernah diterbitkan.',
          });
        }

        const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomSuffix = Math.floor(1000 + Math.random() * 9000);
        const invoiceNumber = `INV-${datePrefix}-${randomSuffix}`;

        // Kode unik 3 digit untuk mempermudah pencocokan mutasi rekening transfer
        const uniqueCode = Math.floor(100 + Math.random() * 900);
        const totalAmount = order.totalAmount + uniqueCode;

        const dueAt = new Date();
        dueAt.setDate(dueAt.getDate() + input.dueDays);

        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber,
            orderId: order.id,
            amount: order.totalAmount,
            uniqueCode,
            totalAmount,
            paymentMethod: input.paymentMethod,
            status: 'UNPAID',
            dueAt,
            notes: input.notes,
          },
        });

        await tx.order.update({
          where: { id: order.id },
          data: { status: 'AWAITING_PAYMENT' },
        });

        await tx.auditLog.create({
          data: {
            actorId: ctx.user.id,
            actorEmail: ctx.user.email,
            actorRole: ctx.user.role,
            ipAddress: ctx.clientIp,
            userAgent: ctx.userAgent,
            category: 'FINANCIAL',
            severity: 'NOTICE',
            action: 'INVOICE_ISSUED',
            summary: `Penerbitan invoice manual ${invoice.invoiceNumber} senilai Rp ${totalAmount.toLocaleString('id-ID')} untuk pesanan ${order.orderNumber}.`,
            targetType: 'Invoice',
            targetId: invoice.id,
            details: JSON.stringify({
              invoiceNumber: invoice.invoiceNumber,
              orderId: order.id,
              orderNumber: order.orderNumber,
              totalAmount,
              uniqueCode,
              paymentMethod: input.paymentMethod,
            }),
          },
        });

        return invoice;
      });
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findUnique({
        where: { id: input.id },
        include: {
          order: {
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
            },
          },
          paymentProofs: {
            orderBy: { createdAt: 'desc' },
            include: {
              verifiedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      if (!invoice) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice tidak ditemukan.' });
      }

      if (ctx.user.role === 'BUYER' && invoice.order.buyerId !== ctx.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Akses ditolak.' });
      }

      return invoice;
    }),

  submitProof: buyerProcedure
    .input(
      z.object({
        invoiceId: z.string(),
        fileUrl: z.string().url('URL bukti transfer harus valid'),
        fileType: z.string(),
        fileSize: z.number().int().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findUnique({
        where: { id: input.invoiceId },
        include: { order: true },
      });

      if (!invoice) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice tidak ditemukan.' });
      }

      if (invoice.order.buyerId !== ctx.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Akses ditolak.' });
      }

      if (invoice.status === 'PAID') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invoice ini sudah lunas.' });
      }

      return await ctx.db.paymentProof.create({
        data: {
          invoiceId: invoice.id,
          fileUrl: input.fileUrl,
          fileType: input.fileType,
          fileSize: input.fileSize,
          status: 'PENDING',
        },
      });
    }),

  verifyProof: adminProcedure
    .input(
      z.object({
        proofId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const proof = await tx.paymentProof.findUnique({
          where: { id: input.proofId },
          include: {
            invoice: {
              include: {
                order: {
                  include: { items: true },
                },
              },
            },
          },
        });

        if (!proof) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Bukti pembayaran tidak ditemukan.' });
        }

        if (proof.status === 'VERIFIED') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Bukti bayar ini sudah diverifikasi.' });
        }

        const now = new Date();

        // 1. Verifikasi bukti bayar
        await tx.paymentProof.update({
          where: { id: proof.id },
          data: {
            status: 'VERIFIED',
            verifiedById: ctx.user.id,
            verifiedAt: now,
          },
        });

        // 2. Tandai Invoice sebagai PAID
        await tx.invoice.update({
          where: { id: proof.invoiceId },
          data: {
            status: 'PAID',
            paidAt: now,
          },
        });

        // 3. Ubah Order menjadi PAID
        await tx.order.update({
          where: { id: proof.invoice.orderId },
          data: { status: 'PAID' },
        });

        // 4. TITIK KUNCI ARSITEKTUR: Pengurangan stok gudang fisik otomatis saat status PAID
        for (const item of proof.invoice.order.items) {
          let stock = await tx.warehouseStock.findUnique({
            where: {
              productId_warehouseId: {
                productId: item.productId,
                warehouseId: item.warehouseId,
              },
            },
          });

          if (!stock) {
            stock = await tx.warehouseStock.create({
              data: {
                productId: item.productId,
                warehouseId: item.warehouseId,
                availableStockKg: 0,
                reservedStockKg: 0,
              },
            });
          }

          const newBalance = stock.availableStockKg - item.quantityKg;
          await tx.warehouseStock.update({
            where: { id: stock.id },
            data: { availableStockKg: newBalance },
          });

          // Catat mutasi stok
          await tx.stockMutation.create({
            data: {
              productId: item.productId,
              warehouseId: item.warehouseId,
              type: 'ORDER_DEDUCTED',
              quantityKg: -item.quantityKg,
              balanceAfterKg: newBalance,
              reason: `Pengurangan stok dari pembayaran pesanan ${proof.invoice.order.orderNumber}`,
              referenceId: proof.invoice.orderId,
              actorId: ctx.user.id,
            },
          });
        }

        // 5. Catat ke Audit Log
        await tx.auditLog.create({
          data: {
            actorId: ctx.user.id,
            actorEmail: ctx.user.email,
            actorRole: ctx.user.role,
            ipAddress: ctx.clientIp,
            userAgent: ctx.userAgent,
            category: 'FINANCIAL',
            severity: 'NOTICE',
            action: 'PAYMENT_VERIFIED',
            summary: `Pembayaran invoice ${proof.invoice.invoiceNumber} senilai Rp ${proof.invoice.totalAmount.toLocaleString('id-ID')} telah diverifikasi lunas.`,
            targetType: 'Invoice',
            targetId: proof.invoiceId,
            details: JSON.stringify({
              invoiceNumber: proof.invoice.invoiceNumber,
              orderNumber: proof.invoice.order.orderNumber,
              totalAmount: proof.invoice.totalAmount,
              proofId: proof.id,
              verifiedAt: now,
            }),
          },
        });

        return { success: true };
      });
    }),

  rejectProof: adminProcedure
    .input(
      z.object({
        proofId: z.string(),
        reason: z.string().min(5, 'Alasan penolakan bukti bayar wajib diisi'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const proof = await ctx.db.paymentProof.findUnique({
        where: { id: input.proofId },
        include: { invoice: true },
      });

      if (!proof) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Bukti pembayaran tidak ditemukan.' });
      }

      const updated = await ctx.db.paymentProof.update({
        where: { id: input.proofId },
        data: {
          status: 'REJECTED',
          rejectionReason: input.reason,
          verifiedById: ctx.user.id,
          verifiedAt: new Date(),
        },
      });

      await ctx.db.auditLog.create({
        data: {
          actorId: ctx.user.id,
          actorEmail: ctx.user.email,
          actorRole: ctx.user.role,
          ipAddress: ctx.clientIp,
          userAgent: ctx.userAgent,
          category: 'FINANCIAL',
          severity: 'WARNING',
          action: 'PAYMENT_REJECTED',
          summary: `Penolakan bukti bayar untuk invoice #${proof.invoiceId}: ${input.reason}`,
          targetType: 'PaymentProof',
          targetId: proof.id,
          details: JSON.stringify({
            invoiceId: proof.invoiceId,
            reason: input.reason,
          }),
        },
      });

      return updated;
    }),
});
