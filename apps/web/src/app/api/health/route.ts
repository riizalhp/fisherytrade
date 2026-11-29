import { NextResponse } from 'next/server';
import { prisma } from '@fisherytrade/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      service: 'web',
      sha: process.env.GIT_SHA || 'dev',
      db: 'ok',
    });
  } catch (err) {
    console.error('Web healthcheck failed:', err);
    return NextResponse.json(
      { ok: false, service: 'web', db: 'error' },
      { status: 503 }
    );
  }
}
