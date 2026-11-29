import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, adminProcedure } from '../trpc.js';
import { logActivity } from '../services/logger.js';
import type { Prisma } from '@fisherytrade/db';

export const logRouter = router({
  /**
   * Mengambil daftar log audit & sistem terpaginasi dengan filter mendalam.
   */
  getFeed: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(25),
        category: z
          .enum(['SECURITY', 'FINANCIAL', 'STOCK_OPS', 'AUTH_ACCESS', 'SYSTEM_OPS'])
          .optional(),
        severity: z
          .enum(['INFO', 'NOTICE', 'WARNING', 'DANGER', 'CRITICAL'])
          .optional(),
        isSecurityAlert: z.boolean().optional(),
        incidentStatus: z
          .enum(['UNRESOLVED', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'])
          .optional(),
        search: z.string().optional(),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, category, severity, isSecurityAlert, incidentStatus, search, startDate, endDate } = input;

      const where: Prisma.AuditLogWhereInput = {};

      if (category) {
        where.category = category;
      }

      if (severity) {
        where.severity = severity;
      }

      if (typeof isSecurityAlert === 'boolean') {
        where.isSecurityAlert = isSecurityAlert;
      }

      if (incidentStatus) {
        where.incidentStatus = incidentStatus;
      }

      if (startDate || endDate) {
        where.createdAt = {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(endDate) } : {}),
        };
      }

      if (search && search.trim() !== '') {
        const query = search.trim();
        where.OR = [
          { summary: { contains: query, mode: 'insensitive' } },
          { action: { contains: query, mode: 'insensitive' } },
          { actorEmail: { contains: query, mode: 'insensitive' } },
          { ipAddress: { contains: query, mode: 'insensitive' } },
          { targetId: { contains: query, mode: 'insensitive' } },
          { targetType: { contains: query, mode: 'insensitive' } },
        ];
      }

      const [total, items] = await Promise.all([
        ctx.db.auditLog.count({ where }),
        ctx.db.auditLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            actor: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
              },
            },
            resolvedBy: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        }),
      ]);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  /**
   * Menghitung statistik KPI keamanan & integritas sistem secara real-time.
   */
  getSecurityStats: adminProcedure.query(async ({ ctx }) => {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [total24h, activeThreats, forbiddenProbes24h, criticalAnomalies24h, activeAlerts] =
      await Promise.all([
        // Total volume log dalam 24 jam terakhir
        ctx.db.auditLog.count({
          where: {
            createdAt: { gte: twentyFourHoursAgo },
          },
        }),

        // Jumlah insiden keamanan aktif yang belum diselesaikan
        ctx.db.auditLog.count({
          where: {
            isSecurityAlert: true,
            incidentStatus: { in: ['UNRESOLVED', 'INVESTIGATING'] },
          },
        }),

        // Percobaan akses 401/403 ke endpoint sensitif dalam 24 jam
        ctx.db.auditLog.count({
          where: {
            createdAt: { gte: twentyFourHoursAgo },
            action: { in: ['UNAUTHORIZED_ADMIN_ACCESS_ATTEMPT', 'UNAUTHENTICATED_PROBE_ATTEMPT'] },
          },
        }),

        // Anomali berkategori CRITICAL dalam 24 jam
        ctx.db.auditLog.count({
          where: {
            createdAt: { gte: twentyFourHoursAgo },
            severity: 'CRITICAL',
          },
        }),

        // 5 insiden keamanan aktif paling mendesak untuk Alert Banner
        ctx.db.auditLog.findMany({
          where: {
            isSecurityAlert: true,
            incidentStatus: { in: ['UNRESOLVED', 'INVESTIGATING'] },
          },
          orderBy: [{ threatScore: 'desc' }, { createdAt: 'desc' }],
          take: 5,
          include: {
            actor: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        }),
      ]);

    return {
      total24h,
      activeThreats,
      forbiddenProbes24h,
      criticalAnomalies24h,
      activeAlerts,
    };
  }),

  /**
   * Mengambil detail satu entri log beserta rekaman forensik lengkap.
   */
  getDetail: adminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const log = await ctx.db.auditLog.findUnique({
        where: { id: input.id },
        include: {
          actor: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          resolvedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      if (!log) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Entri log audit tidak ditemukan.',
        });
      }

      return log;
    }),

  /**
   * Memperbarui status penanganan insiden keamanan oleh supervisor/admin.
   */
  resolveAlert: adminProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(['RESOLVED', 'FALSE_POSITIVE', 'INVESTIGATING']),
        resolutionNotes: z.string().min(3, 'Catatan investigasi minimal 3 karakter.'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.auditLog.findUnique({
        where: { id: input.id },
      });

      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Entri insiden log tidak ditemukan.',
        });
      }

      const updated = await ctx.db.auditLog.update({
        where: { id: input.id },
        data: {
          incidentStatus: input.status,
          resolvedById: ctx.user.id,
          resolvedAt: new Date(),
          resolutionNotes: input.resolutionNotes,
        },
        include: {
          resolvedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Rekam jejak audit bahwa seorang admin telah menyelesaikan/mengubah status insiden
      await logActivity(ctx, {
        category: 'SECURITY',
        severity: 'NOTICE',
        action: 'SECURITY_ALERT_STATUS_UPDATED',
        summary: `Insiden #${existing.id} (${existing.action}) diperbarui statusnya menjadi '${input.status}' oleh ${ctx.user.email ?? ctx.user.id}.`,
        targetType: 'AuditLog',
        targetId: existing.id,
        details: {
          previousStatus: existing.incidentStatus,
          newStatus: input.status,
          notes: input.resolutionNotes,
          resolvedBy: ctx.user.email,
        },
      }).catch(() => {});

      return updated;
    }),
});
