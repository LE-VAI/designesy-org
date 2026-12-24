import { renderOgCard } from '../lib/og-card';
import { scoreUrl, normalizeInputUrl, isValidUrl } from '../api/score/route';
import { isSelfHost } from '../lib/own-contract/no-contract';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Designesy Report: One URL, three engines';

export default async function OpenGraphImage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const rawUrl = typeof params?.url === 'string' ? params.url : '';

  if (!rawUrl) {
    return renderOgCard({
      eyebrow: 'Report',
      title: 'One URL, three engines',
      lede: 'Contract score, drift and readiness in one report, with one combined score.',
      path: 'designesy.org/report',
    });
  }

  const url = normalizeInputUrl(rawUrl);
  if (!url || !isValidUrl(url)) {
    return renderOgCard({
      eyebrow: 'Report',
      title: 'Invalid URL',
      lede: 'Enter a valid domain like designesy.org or nike.com.',
      path: 'designesy.org/report',
    });
  }

  // Engine 2.0.0: no share image on the site draws a grade for a site with no contract.
  if (!isSelfHost(url)) {
    return renderOgCard({
      eyebrow: 'Report',
      title: 'No contract, so no grade',
      lede: 'Designesy grades a site against its own contract. This site sent none: its baseline findings await at designesy.org/score/contract.',
      path: 'designesy.org/report',
    });
  }

  try {
    const result = await scoreUrl(url);
    return renderOgCard({
      eyebrow: 'Designesy Report',
      title: result.score === null ? 'Not scored' : `Grade ${result.grade} · ${result.score}%`,
      lede:
        result.score === null
          ? 'The target could not be read, so no score is reported.'
          : `${result.pass} passed · ${result.fail} failed · combined score report`,
      path: 'designesy.org/report',
      badge: result.grade ?? undefined, // null when unreachable — the card omits the badge rather than showing a letter
    });
  } catch {
    return renderOgCard({
      eyebrow: 'Report',
      title: 'Report pending',
      lede: `Could not reach ${url.replace(/^https?:\/\//, '').replace(/^www\./, '').slice(0, 40)}. Try again at designesy.org/report.`,
      path: 'designesy.org/report',
    });
  }
}