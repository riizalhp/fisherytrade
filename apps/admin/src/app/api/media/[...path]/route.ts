import { NextRequest } from 'next/server';
import { readMediaResponse } from '@fisherytrade/api';
import { hasAdminSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return readMediaResponse(path, {
    isAuthorizedForProofs: () => hasAdminSession(),
  });
}
