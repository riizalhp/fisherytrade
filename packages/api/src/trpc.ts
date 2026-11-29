import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { ZodError } from 'zod';
import { prisma } from '@fisherytrade/db';
import type { User, Session } from '@fisherytrade/auth';
import { logSecurityAlert } from './services/logger.js';

export interface TRPCContext {
  db: typeof prisma;
  session: Session | null;
  user: User | null;
  clientIp?: string | null;
  userAgent?: string | null;
  req?: Request | null;
}

export interface CreateTRPCContextOptions {
  session: Session | null;
  user: User | null;
  clientIp?: string | null;
  userAgent?: string | null;
  req?: Request | null;
}

export const createTRPCContext = async (
  opts: CreateTRPCContextOptions
): Promise<TRPCContext> => {
  let clientIp = opts.clientIp ?? null;
  let userAgent = opts.userAgent ?? null;

  if (opts.req) {
    clientIp =
      clientIp ??
      opts.req.headers.get('cf-connecting-ip') ??
      opts.req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      opts.req.headers.get('x-real-ip') ??
      null;
    userAgent = userAgent ?? opts.req.headers.get('user-agent') ?? null;
  }

  return {
    db: prisma,
    session: opts.session,
    user: opts.user,
    clientIp,
    userAgent,
    req: opts.req ?? null,
  };
};

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;
export const router = t.router;
export const publicProcedure = t.procedure;

const enforceUserIsAuthed = t.middleware(async ({ ctx, next, path, type }) => {
  if (!ctx.user) {
    // Catat jika ada percobaan akses tanpa sesi ke endpoint administratif/sensitif
    if (path.includes('admin') || path.startsWith('warehouse.') || path.startsWith('invoice.')) {
      await logSecurityAlert(ctx, {
        severity: 'DANGER',
        action: 'UNAUTHENTICATED_PROBE_ATTEMPT',
        summary: `Percobaan akses unauthenticated ke endpoint sensitif '${path}' (${type}) dicegat.`,
        targetType: 'API_ENDPOINT',
        targetId: path,
        threatScore: 70,
        details: { path, type, ip: ctx.clientIp, userAgent: ctx.userAgent },
      }).catch(() => {});
    }

    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Anda harus masuk terlebih dahulu untuk mengakses layanan ini.',
    });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed);

const enforceUserIsAdmin = t.middleware(async ({ ctx, next, path, type }) => {
  if (!ctx.user || ctx.user.role !== 'ADMIN') {
    // Rekam percobaan eskalasi hak akses (role non-admin mencoba endpoint admin)
    await logSecurityAlert(ctx, {
      severity: 'DANGER',
      action: 'UNAUTHORIZED_ADMIN_ACCESS_ATTEMPT',
      summary: `Percobaan akses endpoint admin '${path}' (${type}) oleh user '${ctx.user?.email ?? ctx.user?.id}' ditolak.`,
      targetType: 'API_ENDPOINT',
      targetId: path,
      threatScore: 85,
      details: {
        path,
        type,
        actorId: ctx.user?.id ?? null,
        actorEmail: ctx.user?.email ?? null,
        actorRole: ctx.user?.role ?? 'ANONYMOUS',
        ip: ctx.clientIp,
        userAgent: ctx.userAgent,
      },
    }).catch(() => {});

    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Akses khusus administrator.',
    });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const adminProcedure = protectedProcedure.use(enforceUserIsAdmin);

const enforceUserIsBuyer = t.middleware(({ ctx, next }) => {
  if (!ctx.user || (ctx.user.role !== 'BUYER' && ctx.user.role !== 'ADMIN')) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Akses khusus buyer terdaftar.',
    });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const buyerProcedure = protectedProcedure.use(enforceUserIsBuyer);
