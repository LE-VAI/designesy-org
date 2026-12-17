import { SLOP_OFF_EXPORT } from '../../lib/data/slop-off-audit';

export const dynamic = 'force-static';

export function GET() {
  return Response.json(SLOP_OFF_EXPORT, {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
      'Content-Disposition': 'inline; filename="designesy-slop-off-audit-2026-12-06.json"',
    },
  });
}
