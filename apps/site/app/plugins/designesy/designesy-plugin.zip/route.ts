import fs from 'node:fs';
import path from 'node:path';
import {
  buildAgentPluginManifest,
  buildAgentPluginMcpConfig,
  buildVerifySkillMarkdown,
  buildZipArchive,
  type ZipEntry,
} from '../../../lib/agent-plugin';

export const dynamic = 'force-static';

export function GET() {
  const enc = new TextEncoder();
  const entries: ZipEntry[] = [
    {
      name: 'plugin.json',
      data: enc.encode(JSON.stringify(buildAgentPluginManifest(), null, 2) + '\n'),
    },
    {
      name: 'mcp.json',
      data: enc.encode(JSON.stringify(buildAgentPluginMcpConfig(), null, 2) + '\n'),
    },
    {
      name: 'skills/designesy-verify/SKILL.md',
      data: enc.encode(buildVerifySkillMarkdown()),
    },
  ];

  const brandDir = path.join(process.cwd(), 'public', 'brand');
  const iconPath = path.join(brandDir, 'designesy-icon-192.png');
  const logoPath = path.join(brandDir, 'designesy-icon-512.png');
  if (fs.existsSync(iconPath)) {
    entries.push({ name: 'assets/icon.png', data: fs.readFileSync(iconPath) });
  }
  if (fs.existsSync(logoPath)) {
    entries.push({ name: 'assets/logo.png', data: fs.readFileSync(logoPath) });
  }

  const archive = buildZipArchive(entries);
  const body = archive.buffer.slice(
    archive.byteOffset,
    archive.byteOffset + archive.byteLength,
  ) as ArrayBuffer;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Length': String(archive.byteLength),
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
      'Content-Disposition': 'attachment; filename="designesy-plugin.zip"',
    },
  });
}
