import { NextResponse } from 'next/server';
import { prisma } from '@fisherytrade/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      service: 'admin',
      sha: process.env.GIT_SHA || 'dev',
      db: 'ok',
    });
  } catch (err) {
    console.error('Admin healthcheck failed:', err);
    return NextResponse.json(
      { ok: false, service: 'admin', db: 'error' },
      { status: 503 }
    );
  }
}
