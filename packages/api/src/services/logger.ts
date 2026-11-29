import type { LogCategory, LogSeverity, IncidentStatus, PrismaClient } from '@fisherytrade/db';
import type { TRPCContext } from '../trpc.js';

export interface LogActivityInput {
  category?: LogCategory;
  severity?: LogSeverity;
  action: string;
  summary: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, unknown> | string | null;
  threatScore?: number;
  isSecurityAlert?: boolean;
  incidentStatus?: IncidentStatus;
}

/**
 * Mencatat aktivitas operasional & audit sistem secara terstruktur.
 */
export async function logActivity(
  ctx: Pick<TRPCContext, 'db' | 'user' | 'clientIp' | 'userAgent'>,
  input: LogActivityInput
) {
  const isSecurity =
    input.isSecurityAlert ??
    (input.severity === 'DANGER' || input.severity === 'CRITICAL' || input.category === 'SECURITY');

  const threatScore =
    input.threatScore ??
    (input.severity === 'CRITICAL' ? 90 : input.severity === 'DANGER' ? 75 : input.severity === 'WARNING' ? 40 : 0);

  const formattedDetails =
    input.details == null
      ? null
      : typeof input.details === 'string'
      ? input.details
      : JSON.stringify(input.details);

  return ctx.db.auditLog.create({
    data: {
      actorId: ctx.user?.id ?? null,
      actorEmail: ctx.user?.email ?? null,
      actorRole: ctx.user?.role ?? (ctx.user ? 'BUYER' : 'ANONYMOUS'),
      ipAddress: ctx.clientIp ?? null,
      userAgent: ctx.userAgent ?? null,
      category: input.category ?? (isSecurity ? 'SECURITY' : 'SYSTEM_OPS'),
      severity: input.severity ?? (isSecurity ? 'DANGER' : 'INFO'),
      action: input.action,
      summary: input.summary,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      details: formattedDetails,
      isSecurityAlert: isSecurity,
      threatScore,
      incidentStatus: input.incidentStatus ?? (isSecurity ? 'UNRESOLVED' : 'RESOLVED'),
    },
  });
}

/**
 * Mencatat insiden keamanan atau aktivitas berbahaya dengan threat score terkalibrasi.
 */
export async function logSecurityAlert(
  ctx: Pick<TRPCContext, 'db' | 'user' | 'clientIp' | 'userAgent'>,
  input: Omit<LogActivityInput, 'category'> & { category?: 'SECURITY' }
) {
  return logActivity(ctx, {
    ...input,
    category: 'SECURITY',
    isSecurityAlert: true,
    severity: input.severity ?? 'DANGER',
    threatScore: input.threatScore ?? (input.severity === 'CRITICAL' ? 95 : 75),
    incidentStatus: input.incidentStatus ?? 'UNRESOLVED',
  });
}

export interface RecordAuthEventOptions {
  db: PrismaClient;
  ip: string | null;
  userAgent: string | null;
  email?: string | null;
  actorId?: string | null;
  actorRole?: string | null;
  success: boolean;
  failureReason?: string;
}

/**
 * Merekam upaya autentikasi dan secara otomatis mendeteksi pola serangan Brute-Force.
 */
export async function recordAuthEvent({
  db,
  ip,
  userAgent,
  email,
  actorId,
  actorRole,
  success,
  failureReason,
}: RecordAuthEventOptions) {
  const now = new Date();

  if (success) {
    return db.auditLog.create({
      data: {
        actorId: actorId ?? null,
        actorEmail: email ?? null,
        actorRole: actorRole ?? 'ADMIN',
        ipAddress: ip,
        userAgent,
        category: 'AUTH_ACCESS',
        severity: 'INFO',
        action: 'AUTH_LOGIN_SUCCESS',
        summary: `Login berhasil untuk akun ${email ?? 'admin'}.`,
        isSecurityAlert: false,
        threatScore: 0,
        incidentStatus: 'RESOLVED',
        details: JSON.stringify({
          loginAt: now.toISOString(),
          ip,
          userAgent,
        }),
      },
    });
  }

  // Jika gagal, periksa frekuensi kegagalan dalam 5 menit terakhir untuk deteksi Brute-Force
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

  const recentFailuresCount = await db.auditLog.count({
    where: {
      category: { in: ['AUTH_ACCESS', 'SECURITY'] },
      action: { in: ['AUTH_LOGIN_FAILED', 'AUTH_BRUTE_FORCE_DETECTED'] },
      createdAt: { gte: fiveMinutesAgo },
      OR: [
        ...(ip ? [{ ipAddress: ip }] : []),
        ...(email ? [{ actorEmail: email }] : []),
      ],
    },
  });

  const isBruteForce = recentFailuresCount >= 4; // Percobaan ke-5 atau lebih
  const severity: LogSeverity = isBruteForce ? 'CRITICAL' : 'WARNING';
  const action = isBruteForce ? 'AUTH_BRUTE_FORCE_DETECTED' : 'AUTH_LOGIN_FAILED';
  const threatScore = isBruteForce ? 95 : 35;

  const summary = isBruteForce
    ? `Terdeteksi serangan brute force login (${recentFailuresCount + 1}x gagal dalam 5 menit) dari IP ${ip ?? 'tidak dikenal'}.`
    : `Gagal login untuk akun ${email ?? 'tidak dikenal'}: ${failureReason ?? 'Kredensial tidak valid'}.`;

  return db.auditLog.create({
    data: {
      actorId: actorId ?? null,
      actorEmail: email ?? null,
      actorRole: actorRole ?? 'ANONYMOUS',
      ipAddress: ip,
      userAgent,
      category: isBruteForce ? 'SECURITY' : 'AUTH_ACCESS',
      severity,
      action,
      summary,
      isSecurityAlert: isBruteForce,
      threatScore,
      incidentStatus: isBruteForce ? 'UNRESOLVED' : 'RESOLVED',
      details: JSON.stringify({
        failureReason: failureReason ?? 'Invalid credentials',
        recentFailuresCount: recentFailuresCount + 1,
        evaluatedAt: now.toISOString(),
        ip,
        userAgent,
      }),
    },
  });
}

/**
 * Pemeriksaan pola injeksi berbahaya (SQLi, XSS, Path Traversal) pada string input.
 */
export function detectSuspiciousPayload(payload: unknown): { isSuspicious: boolean; reason?: string } {
  if (!payload) return { isSuspicious: false };

  const content = typeof payload === 'string' ? payload : JSON.stringify(payload);

  // Pola SQL Injection umum
  const sqliPattern = /(\b(union\s+select|select\s+.*\s+from|insert\s+into|drop\s+table|delete\s+from|exec(\s|\()+|xp_cmdshell)\b|--|\/\*|\*\/)/i;
  if (sqliPattern.test(content)) {
    return { isSuspicious: true, reason: 'Terdeteksi pola SQL Injection pada payload' };
  }

  // Pola XSS berbahaya
  const xssPattern = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>|javascript:|onerror\s*=|onload\s*=/i;
  if (xssPattern.test(content)) {
    return { isSuspicious: true, reason: 'Terdeteksi pola script XSS pada payload' };
  }

  // Pola Path Traversal
  const traversalPattern = /(\.\.[\/\\]){2,}/;
  if (traversalPattern.test(content)) {
    return { isSuspicious: true, reason: 'Terdeteksi pola Directory Traversal pada payload' };
  }

  return { isSuspicious: false };
}
