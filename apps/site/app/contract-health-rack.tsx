import { BATCH_CATEGORY_SCORES, BATCH_RUN_DATE } from './leaderboard/batch-data';
import { CATEGORY_LABELS, CATEGORY_ORDER, SELF_URL } from './lib/data/cohort';
import { CHECKS, ENGINE_VERSION } from './lib/check-definitions';

/*
  This site, by category: clean static 4px architectural bars per category
  (replacing the 220 micro-LED cells and the stalled view() scroll-timeline
  animation that depicted 100 scores as 25-50% lit bars).
*/

export type HealthDim = { key: string; label: string; v: number };

const SELF_CATEGORIES = BATCH_CATEGORY_SCORES[SELF_URL] ?? {};
const label = (k: string) => CATEGORY_LABELS[k] ?? k;
const allManual = (k: string) => {
  const checks = CHECKS.filter((c) => c.category === k);
  return checks.length > 0 && checks.every((c) => c.type === 'manual');
};

/** The categories the batch scored for designesy.org, heaviest first. */
export const SELF_CATEGORY_DIMS: HealthDim[] = CATEGORY_ORDER.filter(
  (k) => typeof SELF_CATEGORIES[k]?.score === 'number',
).map((k) => ({ key: k, label: label(k), v: SELF_CATEGORIES[k].score as number }));

/** Categories recorded with no score because every check in them needs a browser. */
export const SELF_BROWSER_ONLY = CATEGORY_ORDER.filter(
  (k) => k in SELF_CATEGORIES && SELF_CATEGORIES[k].score === null && allManual(k),
).map(label);

/** Categories the engine scores that the batch does not record per category. */
export const SELF_NOT_RECORDED = CATEGORY_ORDER.filter((k) => !(k in SELF_CATEGORIES)).map(label);

export const SELF_CATEGORY_DATE = BATCH_RUN_DATE;
export const SELF_CATEGORY_ENGINE = ENGINE_VERSION;

/** One decimal where the engine gives one, as the score pages print scores. */
export const fmtCategory = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

export function ContractHealthRack() {
  return (
    <ol className="hm" aria-label={`designesy.org by category, out of 100, batch run of ${SELF_CATEGORY_DATE}`}>
      {SELF_CATEGORY_DIMS.map((d) => {
        const points = Math.max(0, Math.min(100, d.v));
        const ratio = Math.round(points * 10) / 1000;
        return (
          <li className="hm-row" key={d.key}>
            <div className="hm-row-head">
              <span className="hm-label">{d.label}</span>
              <span className="home-code hm-value" data-tabular>
                {fmtCategory(d.v)}
              </span>
            </div>
            <span className="hm-track" aria-hidden="true">
              <i className="hm-bar" style={{ transform: `scaleX(${ratio})` }} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
