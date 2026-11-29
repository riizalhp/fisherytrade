import { buildCatalogMd } from '../../server/machine-readable';

export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(await buildCatalogMd(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}
