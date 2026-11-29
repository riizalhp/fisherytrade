import { NextRequest } from 'next/server';
import { readMediaResponse } from '@fisherytrade/api';
import { auth } from '@fisherytrade/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return readMediaResponse(path, {
    isAuthorizedForProofs: async () => {
      const session = await auth.api.getSession({ headers: req.headers });
      return Boolean(session?.user);
    },
  });
}
