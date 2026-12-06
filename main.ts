// rubiks-cube-solver-01 entry: a two-phase solver that searches six views of each cube.
//
// Per cube: a first two-phase solution (at most 22 moves) sets the incumbent length. Then, for each
// of three whole-cube rotation views (identity, F-axis, R-axis) and each view's inverse cube, a
// node-budgeted improvement search looks only for strictly shorter solutions, pruning any phase-1
// node whose depth plus lower bound cannot beat the incumbent. Every candidate is mapped back to
// the original cube and verified by replay before it can replace the incumbent, and adjacent
// same-face moves are merged. Budgets count search nodes, never the clock, so two executions
// write the same bytes.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, applyView, invertCube, makeView, uninvertMoves } from './views.mjs';

/** Search nodes per view (six views per cube); measured well inside the 60 s wall for ten cubes. */
const PER_VIEW_NODES = 4000000;
/** At 14 moves every par (14 to 16) already earns full length points; stop improving. */
const STOP_LENGTH = 14;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Merge adjacent turns of one face (powers add mod 4; a zero turn drops out). */
function simplify(moves) {
  const out = [];
  for (const m of moves) {
    const face = (m / 3) | 0;
    if (out.length > 0 && ((out[out.length - 1] / 3) | 0) === face) {
      const p = ((out[out.length - 1] % 3) + 1 + (m % 3) + 1) % 4;
      out.pop();
      if (p !== 0) out.push(face * 3 + (p - 1));
    } else {
      out.push(m);
    }
  }
  return out;
}

function solves(cube, moves) {
  return cube.clone().apply(moves).isSolved();
}

function solveCube(facelets) {
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) return [];
  if (cube.isSolved()) return [];
  let best = simplify(solve(cube, { maxLength: 22, first: true }).moves ?? []);
  for (const rot of ROTATIONS) {
    const view = makeView(rot);
    const viewed = Cube.fromFacelets(applyView(facelets, view));
    if (viewed === null) continue;
    for (const inv of [false, true]) {
      if (best.length <= STOP_LENGTH) break;
      const target = inv ? invertCube(viewed, Cube) : viewed;
      const r = solve(target, { maxLength: 22, nodes: PER_VIEW_NODES, bestLen0: best.length });
      if (r.moves === null) continue;
      let mv = inv ? uninvertMoves(r.moves) : r.moves;
      mv = simplify(mv.map((m) => view.moveBack[m]));
      if (mv.length < best.length && solves(cube, mv)) best = mv;
    }
  }
  return solves(cube, best) ? best : simplify(solve(cube, { maxLength: 22, first: true }).moves ?? []);
}

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
