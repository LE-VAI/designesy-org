# @vai/icons

Eight hand-authored, motion-bearing icons for the VAI command surface. **Each icon carries its motion contract**: the principle it belongs to, the reduce tier it occupies, and the rationale that justifies both.

Not yet published to npm. Install it from a clone of this repo, together with `@vai/motion`, its peer dependency:

```bash
git clone https://github.com/LE-VAI/designesy-org.git
npm install ./designesy-org/packages/vai-motion ./designesy-org/packages/vai-icons
```

To see all eight icons, run `npm run demo` in `packages/vai-icons` and open http://localhost:4273. `npm test` verifies the manifest, the eight `motion.json` sidecars, and the `pulse-presence` tier-3 keystone CSS rule (Node's built-in test runner, zero dependencies).

## Why this exists

Most animated icon libraries ship copy-paste tweens (spin-on-hover, pulse-once, generic fade) without per-icon motion rationale in their public metadata.

VAI Icons ship every icon with a `motion.json` contract sidecar: the principle, the tier, and the reduce strategy, readable without running the code. **The motion carries meaning, and so does the reduction.**

## The five principles

Built on `@vai/motion`. Each icon belongs to one principle family:

| Principle | Family |
|---|---|
| `waveform-trace` | data line that plots itself: signal arrives, then rests |
| `field-breath` | ambient atmosphere breathes: slow opacity swell and release |
| `mark-settle` | object resolves: blur-to-sharp iris settle, then stillness |
| `block-settle` | items settle left-to-right: staggered weighted drop |
| `grain-shift` | ambient material drift: tactile surface grain |

## The three tiers

Every icon declares its reduce tier. The tier declares how the icon behaves under `prefers-reduced-motion: reduce`:

| Tier | Strategy | Example |
|---|---|---|
| `tier1` | **REMOVE**: decoration | `cursor-trace`, `scan-line`, `grain-ambient` |
| `tier2` | **SOFTEN**: ≤200ms | `signal-bell`, `brand-mark`, `tab-row`, `menu-to-x` |
| `tier3` | **KEEP**: motion carries the meaning | `pulse-presence` (the keystone) |

The keystone test: if `pulse-presence` is silently collapsed under reduce, the tier system is broken and every other tier contract in the library becomes negotiable. Keeping tier 3 intact proves the tier contract distinguishes essential motion from decoration.

## The eight icons

| Icon | Principle | Tier | Reduce |
|---|---|---|---|
| `cursor-trace` | waveform-trace | tier1 | remove |
| `signal-bell` | field-breath | tier2 | soften-to-200ms-once |
| `brand-mark` | mark-settle | tier2 | remove-entrance |
| `tab-row` | block-settle | tier2 | single-frame-render |
| `grain-ambient` | grain-shift | tier1 | remove |
| `scan-line` | waveform-trace | tier1 | remove |
| `pulse-presence` | field-breath | **tier3** | **keep** |
| `menu-to-x` | mark-settle | tier2 | collapse-to-120ms-opacity |

## Usage

```js
import { mountIcon, manifest, iconContract, resolveTier } from '@vai/icons';

// Mount an icon into a host element
await mountIcon('pulse-presence', document.getElementById('here'));

// Read the icon's contract
const c = iconContract('pulse-presence');
console.log(c);  // { name: 'pulse-presence', principle: 'field-breath', tier: 'tier3', reduce: 'keep', keystone: true }

// Resolve the tier under the user's current motion preference
console.log(resolveTier('pulse-presence'));
// { class: 'vai-icon-tier3-keep', reducedMotion: false | true, raw: {...} }

// Browse the manifest
console.log(manifest.icons.length);  // 8
```

## CSS-only path

```html
<link rel="stylesheet" href="node_modules/@vai/icons/styles/vai-icons.css" />

<svg class="vai-icon"
     data-vai-icon="pulse-presence"
     data-vai-tier="tier3"
     viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5">
  <!-- icon body -->
</svg>
```

The CSS handles all keyframes and the tiered `prefers-reduced-motion` block.

## License

MIT · Designesy. Part of the [designesy-org](https://github.com/LE-VAI/designesy-org) monorepo.
