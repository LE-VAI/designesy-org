// The fourteen fidelity checks, in order (contract-mode spec §6.1).

import type { Ctx, CheckResultV2 } from './common.js';
import { f01 } from './f01.js';
import { f02 } from './f02.js';
import { f03 } from './f03.js';
import { f04 } from './f04.js';
import { f05 } from './f05.js';
import { f06 } from './f06.js';
import { f07 } from './f07.js';
import { f08 } from './f08.js';
import { f09 } from './f09.js';
import { f10 } from './f10.js';
import { f11 } from './f11.js';
import { f12 } from './f12.js';
import { f13 } from './f13.js';
import { f14 } from './f14.js';

export const FIDELITY_CHECKS: Array<(ctx: Ctx) => CheckResultV2> = [f01, f02, f03, f04, f05, f06, f07, f08, f09, f10, f11, f12, f13, f14];

export { paletteLine } from './f02.js';
export type { Ctx, CheckResultV2 } from './common.js';
