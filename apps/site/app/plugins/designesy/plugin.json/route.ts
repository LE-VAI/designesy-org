import { buildAgentPluginManifest } from '../../../lib/agent-plugin';

export const dynamic = 'force-static';

export function GET() {
  return Response.json(buildAgentPluginManifest(), {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
      'Content-Disposition': 'inline; filename="plugin.json"',
    },
  });
}
