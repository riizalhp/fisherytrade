import { z } from 'zod';
import { router, publicProcedure, adminProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';
import { deleteFromSeaweed } from '../services/storage.js';
import {
  assertInboundStorageCompatibility,
  prepareWarehouseStorageData,
} from '../services/storage-types.js';

const warehouseCodeSchema = z
  .string()
  .trim()
  .min(2, 'Kode gudang minimal 2 karakter')
  .max(20, 'Kode gudang maksimal 20 karakter')
  .regex(/^[A-Za-z0-9-]+$/, 'Kode gudang hanya boleh berisi huruf, angka, dan tanda hubung (-)')
  .transform((val) => val.toUpperCase());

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

export const warehouseRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    return await ctx.db.warehouse.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });
  }),

  listAll: adminProcedure
    .input(
      z
        .object({
          search: z.string().optional(),
          isActive: z.boolean().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};

      if (input?.isActive !== undefined) {
        where.isActive = input.isActive;
      }

      if (input?.search?.trim()) {
        const q = input.search.trim();
        where.OR = [
          { code: { contains: q, mode: 'insensitive' } },
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { province: { contains: q, mode: 'insensitive' } },
          { address: { contains: q, mode: 'insensitive' } },
        ];
      }

      return await ctx.db.warehouse.findMany({
        where,
        include: {
          stocks: {
            select: {
              id: true,
              productId: true,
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
        orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      });
    }),

  byId: adminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const warehouse = await ctx.db.warehouse.findUnique({
        where: { id: input.id },
        include: {
          stocks: {
            include: {
              product: {
                select: {
                  id: true,
                  sku: true,
                  nameId: true,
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

      if (!warehouse) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Data gudang tidak ditemukan.',
        });
      }

      return warehouse;
    }),

  create: adminProcedure
    .input(
      z.object({
        code: warehouseCodeSchema,
        name: z.string().trim().min(3, 'Nama fasilitas gudang minimal 3 karakter').max(120),
        city: z.string().trim().min(2, 'Kota / kabupaten wajib diisi').max(80),
        province: z.string().trim().min(2, 'Provinsi wajib diisi').max(80),
        address: z.string().trim().max(500).optional(),
        imageUrl: z.string().trim().max(500).nullable().optional(),
        images: z.array(z.string().trim().max(500)).max(12).optional(),
        storageTypes: z.array(z.string().trim().min(2).max(60)).min(1).max(10).optional(),
        storageCondition: z.string().trim().max(120).nullable().optional(),
        capacityKg: z.number().int().positive().nullable().optional(),
        isActive: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const existing = await tx.warehouse.findUnique({
          where: { code: input.code },
          select: { id: true },
        });

        if (existing) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Kode gudang "${input.code}" sudah terdaftar. Gunakan kode unik lain.`,
          });
        }

        const rawImages = (input.images ?? []).map((u) => u.trim()).filter(Boolean);
        const singleImage = input.imageUrl?.trim() || null;
        const finalImages =
          rawImages.length > 0 ? Array.from(new Set(rawImages)) : singleImage ? [singleImage] : [];
        const finalPrimary = finalImages[0] ?? null;
        const storageData = prepareWarehouseStorageData({
          storageTypes: input.storageTypes,
          storageCondition: input.storageCondition,
          capacityKg: input.capacityKg,
        });

        const created = await tx.warehouse.create({
          data: {
            code: input.code,
            name: input.name,
            city: input.city,
            province: input.province,
            address: input.address?.trim() || null,
            imageUrl: finalPrimary,
            images: finalImages,
            storageTypes: storageData.storageTypes,
            storageCondition: storageData.storageCondition,
            capacityKg: storageData.capacityKg,
            isActive: input.isActive,
          },
          include: {
            stocks: {
              select: {
                id: true,
                productId: true,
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
              severity: 'NOTICE',
              action: 'WAREHOUSE_CREATED',
              summary: `Gudang baru "${created.name}" (${created.code}) di ${created.city}, ${created.province} berhasil ditambahkan.`,
              targetType: 'Warehouse',
              targetId: created.id,
              details: JSON.stringify({
                code: created.code,
                name: created.name,
                city: created.city,
                province: created.province,
                imageUrl: created.imageUrl,
                images: created.images,
                isActive: created.isActive,
              }),
            },
          });
        }

        return created;
      });
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          code: warehouseCodeSchema.optional(),
          name: z.string().trim().min(3, 'Nama fasilitas gudang minimal 3 karakter').max(120).optional(),
          city: z.string().trim().min(2, 'Kota / kabupaten wajib diisi').max(80).optional(),
          province: z.string().trim().min(2, 'Provinsi wajib diisi').max(80).optional(),
          address: z.string().trim().max(500).nullable().optional(),
          imageUrl: z.string().trim().max(500).nullable().optional(),
          images: z.array(z.string().trim().max(500)).max(12).optional(),
          storageTypes: z.array(z.string().trim().min(2).max(60)).min(1).max(10).optional(),
          storageCondition: z.string().trim().max(120).nullable().optional(),
          capacityKg: z.number().int().positive().nullable().optional(),
          isActive: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.$transaction(async (tx) => {
        const existing = await tx.warehouse.findUnique({
          where: { id: input.id },
        });

        if (!existing) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Data gudang tidak ditemukan.',
          });
        }

        if (input.data.code && input.data.code !== existing.code) {
          const duplicate = await tx.warehouse.findUnique({
            where: { code: input.data.code },
            select: { id: true },
          });
          if (duplicate) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: `Kode gudang "${input.data.code}" sudah digunakan oleh fasilitas lain.`,
            });
          }
        }

        let nextImages: string[] | undefined;
        let nextPrimary: string | null | undefined;
        if (input.data.images !== undefined) {
          const cleaned = Array.from(
            new Set(input.data.images.map((u) => u.trim()).filter(Boolean))
          );
          nextImages = cleaned;
          nextPrimary = cleaned[0] ?? null;
        } else if (input.data.imageUrl !== undefined) {
          const single = input.data.imageUrl?.trim() || null;
          nextPrimary = single;
          nextImages = single ? [single] : [];
        }

        const nextStorageData =
          input.data.storageTypes !== undefined ||
          input.data.storageCondition !== undefined ||
          input.data.capacityKg !== undefined
            ? prepareWarehouseStorageData({
                storageTypes: input.data.storageTypes ?? existing.storageTypes,
                storageCondition:
                  input.data.storageCondition !== undefined
                    ? input.data.storageCondition
                    : existing.storageCondition,
                capacityKg:
                  input.data.capacityKg !== undefined
                    ? input.data.capacityKg
                    : existing.capacityKg,
              })
            : null;

        const updated = await tx.warehouse.update({
          where: { id: input.id },
          data: {
            code: input.data.code,
            name: input.data.name,
            city: input.data.city,
            province: input.data.province,
            address:
              input.data.address !== undefined
                ? input.data.address?.trim() || null
                : undefined,
            imageUrl: nextPrimary,
            images: nextImages,
            ...(nextStorageData
              ? {
                  storageTypes: nextStorageData.storageTypes,
                  storageCondition: nextStorageData.storageCondition,
                  capacityKg: nextStorageData.capacityKg,
                }
              : {}),
            isActive: input.data.isActive,
          },
          include: {
            stocks: {
              select: {
                id: true,
                productId: true,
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
              severity: 'NOTICE',
              action: 'WAREHOUSE_UPDATED',
              summary: `Data gudang "${updated.name}" (${updated.code}) diperbarui.`,
              targetType: 'Warehouse',
              targetId: updated.id,
              details: JSON.stringify({
                before: {
                  code: existing.code,
                  name: existing.name,
                  city: existing.city,
                  province: existing.province,
                  imageUrl: existing.imageUrl,
                  images: existing.images,
                  isActive: existing.isActive,
                },
                after: {
                  code: updated.code,
                  name: updated.name,
                  city: updated.city,
                  province: updated.province,
                  imageUrl: updated.imageUrl,
                  images: updated.images,
                  isActive: updated.isActive,
                },
              }),
            },
          });
        }

        const prevAll = Array.from(
          new Set([
            ...(existing.images ?? []),
            ...(existing.imageUrl ? [existing.imageUrl] : []),
          ])
        );
        const nextAll = new Set([
          ...(updated.images ?? []),
          ...(updated.imageUrl ? [updated.imageUrl] : []),
        ]);
        const removedMedia = prevAll.filter(
          (url) => url.startsWith('/api/media/warehouses/') && !nextAll.has(url)
        );

        return { updated, removedMedia };
      });

      for (const removedUrl of result.removedMedia) {
        await deleteFromSeaweed(removedUrl.replace(/^\/api\/media\//, ''));
      }

      return result.updated;
    }),

  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const deleted = await ctx.db.$transaction(async (tx) => {
        const warehouse = await tx.warehouse.findUnique({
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

        if (!warehouse) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Data gudang tidak ditemukan.',
          });
        }

        const totalActiveStock = warehouse.stocks.reduce(
          (sum, s) => sum + s.availableStockKg + s.reservedStockKg,
          0
        );

        if (totalActiveStock > 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Gudang "${warehouse.name}" masih menyimpan ${totalActiveStock.toLocaleString('id-ID')} kg stok. Kosongkan stok atau nonaktifkan gudang.`,
          });
        }

        if (warehouse._count.orderItems > 0 || warehouse._count.stockMutations > 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Gudang "${warehouse.name}" memiliki riwayat pesanan atau mutasi stok. Gunakan status Nonaktif agar jejak audit tetap aman.`,
          });
        }

        await tx.warehouse.delete({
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
              action: 'WAREHOUSE_DELETED',
              summary: `Gudang "${warehouse.name}" (${warehouse.code}) dihapus permanen.`,
              targetType: 'Warehouse',
              targetId: warehouse.id,
              details: JSON.stringify({
                code: warehouse.code,
                name: warehouse.name,
                city: warehouse.city,
                province: warehouse.province,
              }),
            },
          });
        }

        const deletedMediaUrls = Array.from(
          new Set([
            ...(warehouse.images ?? []),
            ...(warehouse.imageUrl ? [warehouse.imageUrl] : []),
          ])
        ).filter((u) => u.startsWith('/api/media/warehouses/'));

        return { success: true, id: input.id, deletedMediaUrls };
      });

      for (const mediaUrl of deleted.deletedMediaUrls) {
        await deleteFromSeaweed(mediaUrl.replace(/^\/api\/media\//, ''));
      }

      return { success: deleted.success, id: deleted.id };
    }),

  stocks: adminProcedure
    .input(
      z
        .object({
          warehouseId: z.string().optional(),
          productId: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};
      if (input?.warehouseId) where.warehouseId = input.warehouseId;
      if (input?.productId) where.productId = input.productId;

      return await ctx.db.warehouseStock.findMany({
        where,
        include: {
          product: {
            select: {
              sku: true,
              nameId: true,
              nameEn: true,
              form: true,
              grade: true,
              storageType: true,
              storageRequirement: true,
            },
          },
          warehouse: {
            select: {
              id: true,
              code: true,
              name: true,
              city: true,
              province: true,
              storageTypes: true,
              storageCondition: true,
              capacityKg: true,
            },
          },
        },
      });
    }),

  adjustStock: adminProcedure
    .input(
      z.object({
        productId: z.string(),
        warehouseId: z.string(),
        adjustmentKg: z.number().int(), // Bisa positif (tambah) atau negatif (kurang)
        reason: z.string().min(5, 'Alasan penyesuaian wajib diisi'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        // Ambil atau buat saldo stok gudang
        let stock = await tx.warehouseStock.findUnique({
          where: {
            productId_warehouseId: {
              productId: input.productId,
              warehouseId: input.warehouseId,
            },
          },
        });

        if (!stock) {
          stock = await tx.warehouseStock.create({
            data: {
              productId: input.productId,
              warehouseId: input.warehouseId,
              availableStockKg: 0,
              reservedStockKg: 0,
            },
          });
        }

        const newBalance = stock.availableStockKg + input.adjustmentKg;
        if (newBalance < 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Penyesuaian menyebabkan stok bernilai negatif.',
          });
        }

        const updated = await tx.warehouseStock.update({
          where: { id: stock.id },
          data: { availableStockKg: newBalance },
        });

        const actorId = await resolveActorId(tx, ctx.user);

        await tx.stockMutation.create({
          data: {
            productId: input.productId,
            warehouseId: input.warehouseId,
            type: 'ADJUSTMENT',
            quantityKg: input.adjustmentKg,
            balanceAfterKg: newBalance,
            reason: input.reason,
            actorId: actorId,
          },
        });

        if (actorId) {
          const isLargeAdjustment = Math.abs(input.adjustmentKg) >= 500;
          const isExtremeAdjustment = Math.abs(input.adjustmentKg) >= 1000;
          const severity = isExtremeAdjustment ? 'DANGER' : isLargeAdjustment ? 'WARNING' : 'NOTICE';

          await tx.auditLog.create({
            data: {
              actorId: actorId,
              actorEmail: ctx.user?.email ?? null,
              actorRole: ctx.user?.role ?? 'ADMIN',
              ipAddress: ctx.clientIp,
              userAgent: ctx.userAgent,
              category: 'STOCK_OPS',
              severity,
              action: 'STOCK_ADJUSTED',
              summary: `Penyesuaian stok produk #${input.productId} di gudang #${input.warehouseId}: ${input.adjustmentKg > 0 ? '+' : ''}${input.adjustmentKg} kg (Saldo: ${newBalance} kg). Alasan: ${input.reason}`,
              targetType: 'WarehouseStock',
              targetId: stock.id,
              isSecurityAlert: isExtremeAdjustment,
              threatScore: isExtremeAdjustment ? 70 : isLargeAdjustment ? 40 : 0,
              details: JSON.stringify({
                productId: input.productId,
                warehouseId: input.warehouseId,
                adjustmentKg: input.adjustmentKg,
                previousBalance: stock.availableStockKg,
                newBalance,
                reason: input.reason,
              }),
            },
          });
        }

        return updated;
      });
    }),

  inbound: adminProcedure
    .input(
      z.object({
        productId: z.string(),
        warehouseId: z.string(),
        quantityKg: z.number().int().positive('Kuantitas masuk harus lebih dari 0 kg'),
        referenceNumber: z.string().optional(),
        batchNumber: z.string().optional(),
        storageTemp: z.string().optional(),
        allowMismatch: z.boolean().optional(),
        notes: z.string().min(3, 'Catatan penerimaan barang wajib diisi'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const [productInfo, warehouseInfo] = await Promise.all([
          tx.product.findUnique({
            where: { id: input.productId },
            select: { nameId: true, storageType: true },
          }),
          tx.warehouse.findUnique({
            where: { id: input.warehouseId },
            select: { name: true, storageTypes: true },
          }),
        ]);

        if (!productInfo) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Produk tidak ditemukan.',
          });
        }
        if (!warehouseInfo) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Gudang tidak ditemukan.',
          });
        }

        try {
          assertInboundStorageCompatibility({
            warehouseName: warehouseInfo.name,
            warehouseStorageTypes: warehouseInfo.storageTypes,
            productName: productInfo.nameId,
            productStorageType: productInfo.storageType,
            allowMismatch: input.allowMismatch,
          });
        } catch (err) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: err instanceof Error ? err.message : 'Jenis penyimpanan tidak sesuai.',
          });
        }

        let stock = await tx.warehouseStock.findUnique({
          where: {
            productId_warehouseId: {
              productId: input.productId,
              warehouseId: input.warehouseId,
            },
          },
        });

        if (!stock) {
          stock = await tx.warehouseStock.create({
            data: {
              productId: input.productId,
              warehouseId: input.warehouseId,
              availableStockKg: 0,
              reservedStockKg: 0,
            },
          });
        }

        const newBalance = stock.availableStockKg + input.quantityKg;

        const updated = await tx.warehouseStock.update({
          where: { id: stock.id },
          data: { availableStockKg: newBalance },
        });

        const reasonDetails = [
          input.notes,
          input.batchNumber ? `Batch: ${input.batchNumber}` : '',
          input.storageTemp ? `Suhu: ${input.storageTemp}` : '',
        ]
          .filter(Boolean)
          .join(' | ');

        const actorId = await resolveActorId(tx, ctx.user);

        await tx.stockMutation.create({
          data: {
            productId: input.productId,
            warehouseId: input.warehouseId,
            type: 'INBOUND',
            quantityKg: input.quantityKg,
            balanceAfterKg: newBalance,
            reason: reasonDetails,
            referenceId: input.referenceNumber || null,
            actorId: actorId,
          },
        });

        if (actorId) {
          await tx.auditLog.create({
            data: {
              actorId: actorId,
              actorEmail: ctx.user?.email ?? null,
              actorRole: ctx.user?.role ?? 'ADMIN',
              ipAddress: ctx.clientIp,
              userAgent: ctx.userAgent,
              category: 'STOCK_OPS',
              severity: 'NOTICE',
              action: 'STOCK_INBOUND',
              summary: `Penerimaan stok inbound +${input.quantityKg} kg produk #${input.productId} di gudang #${input.warehouseId} (Ref: ${input.referenceNumber || '-'}).`,
              targetType: 'WarehouseStock',
              targetId: stock.id,
              details: JSON.stringify({
                productId: input.productId,
                warehouseId: input.warehouseId,
                quantityKg: input.quantityKg,
                previousBalance: stock.availableStockKg,
                newBalance,
                referenceNumber: input.referenceNumber,
                batchNumber: input.batchNumber,
                storageTemp: input.storageTemp,
                allowMismatch: Boolean(input.allowMismatch),
                reason: reasonDetails,
              }),
            },
          });
        }

        return updated;
      });
    }),
});
