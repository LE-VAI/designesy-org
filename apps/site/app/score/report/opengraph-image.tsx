import { ENGINE_SCORED_CHECK_COUNT } from '../../lib/check-definitions';
import { renderOgCard } from '../../lib/og-card';
import { scoreUrl, normalizeInputUrl, isValidUrl } from '../../api/score/route';
import { isSelfHost } from '../../lib/own-contract/no-contract';
import { fmtScore } from '../verdict';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Designesy Score Report: Full verification report';

export default async function OpenGraphImage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const rawUrl = typeof params?.url === 'string' ? params.url : '';

  // Default card when no URL — mirrors the static card
  if (!rawUrl) {
    return renderOgCard({
      eyebrow: 'Score Report',
      title: 'Full verification report',
      lede: 'Read a page against your own design contract, or see the baseline findings it meets on its own.',
      path: 'designesy.org/score/report',
    });
  }

  const url = normalizeInputUrl(rawUrl);
  if (!url || !isValidUrl(url)) {
    return renderOgCard({
      eyebrow: 'Score Report',
      title: 'Invalid URL',
      lede: 'Enter a valid domain like designesy.org or nike.com.',
      path: 'designesy.org/score/report',
    });
  }

  // Engine 2.0.0: no grade for a site other than designesy.org that sent no contract.
  if (!isSelfHost(url)) {
    return renderOgCard({
      eyebrow: 'Score Report',
      title: 'No contract, so no grade',
      lede: 'Designesy grades a site against its own contract. This site sent none: its baseline findings await at designesy.org/score/contract.',
      path: 'designesy.org/score/report',
    });
  }

  try {
    const result = await scoreUrl(url);
    return renderOgCard({
      eyebrow: 'Score Report',
      title: result.score === null ? 'Not scored' : `Grade ${result.grade} · ${fmtScore(result.score)} /100`,
      lede:
        result.score === null
          ? 'The target could not be read, so no score is reported.'
          : `${result.pass} passed · ${result.fail} failed · ${result.warn} warnings in the full verification report`,
      path: 'designesy.org/score/report',
      // null (unreachable) becomes undefined so the card omits the badge rather
      // than rendering a letter for a site we never read.
      badge: result.grade ?? undefined,
    });
  } catch {
    return renderOgCard({
      eyebrow: 'Score Report',
      title: 'Score pending',
      lede: `Could not reach ${url.replace(/^https?:\/\//, '').replace(/^www\./, '').slice(0, 40)}. Try again at designesy.org/score.`,
      path: 'designesy.org/score/report',
    });
  }
}