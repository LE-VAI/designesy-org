import { buildVerifySkillMarkdown, VERIFY_SKILL_VERSION } from '../../../lib/agent-plugin';

export const dynamic = 'force-static';

export function GET() {
  return new Response(buildVerifySkillMarkdown(), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
      'Content-Disposition': `inline; filename="designesy-verify-v${VERIFY_SKILL_VERSION}.skill.md"`,
    },
  });
}
