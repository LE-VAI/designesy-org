// /api/admin/purge — manually clears the 'score' and 'guardrails' Data Cache
// tags so the next request re-fetches and re-computes instead of serving a
// stale entry.
//
// Why: the score response is wrapped in unstable_cache with a 24h TTL and the
// 'score' tag (see apps/site/app/api/score/route.ts). When the scoring logic
// changes (new checks, new dimensions like the originality lift), every URL
// scored in the prior 24h keeps serving the OLD shape until the tag is
// purged. The designesy.org Guardrails emission has the same 24h TTL under
// the 'guardrails' tag (see apps/site/app/api/guardrails/route.ts), so a
// token or contract change deploys and /api/guardrails keeps serving the
// prior extraction until the tag is purged. Vercel
// has no dashboard button for this; the only programmatic path is
// revalidateTag(). This route is that manual trigger.
//
// Security: a CRON_SECRET bearer check, as on the other /api/admin routes. The secret is a
// server-only env var; without it the endpoint returns 401 and never touches
// the cache. Purging is safe and idempotent — the cache simply rebuilds on the
// next request.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { revalidateTag } from 'next/cache';

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  // Next 16 requires a second argument. `{ expire: 0 }` is the documented
  // equivalent of the one-argument form this route used on 15.x: the entry is
  // expired now and the next request blocks on a fresh compute, which is what a
  // manual purge is for. `'max'` would serve the stale entry while it
  // revalidated, and a purge after a scoring change must not.
  revalidateTag('score', { expire: 0 });
  revalidateTag('guardrails', { expire: 0 });

  return Response.json({
    ok: true,
    message: "Purged the 'score' and 'guardrails' cache tags. Next request re-computes fresh.",
    timestamp: new Date().toISOString(),
  });
}

// Allow GET for convenience (curl in a browser/terminal), same auth.
export async function GET(request: Request) {
  return POST(request);
}
