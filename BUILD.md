# rubiks-cube-solver-01-run-20261206 — BUILD.md

Entry: Mahgal/rubiks-cube-solver-01-run-20261206.
Competition: rubiks-cube-solver-01-run-20261206 "Build the best Rubik's Cube solver,
6 December 2026", $150, opened 2026-12-06T00:00:00Z, deadline 2026-12-08T00:00:00Z.
Kit downloaded 2026-12-06 from https://make.fun/c/rubiks-cube-solver-01-run-20261206/kit;
RULES.txt, competition.yaml, rules/instance.yaml, starter/main.ts,
program/scorer/score.ts, program/scorer/checker/check.mjs + cube.mjs,
program/generator/draw.ts + subject/generate.mjs + subject/cube.mjs, and
baselines/two-phase/ (main.ts, twophase.mjs, cube.mjs, NOTICE, LICENSE) were read
before building. The scorer, checker, starter and baseline code are byte-identical
to the 2026-11-29 run's kit; the instance rounds, dates and prize total differ.

## Kit facts used

- Program: `main.ts` at the repository root, run as `node /bot/main.ts` on Node 22;
  plain JavaScript in a `.ts` file is accepted (erasable syntax only).
- Input/output: 10 instances `i001`..`i010`; read `/input/<id>/cube.txt`, write
  `/output/<id>/solution.txt` (UTF-8, at most 1,024 bytes), creating the output
  directory. Locally the starter's `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`
  stand-ins are used.
- Cube: 54-letter facelet string in Kociemba order U, R, F, D, L, B. Moves are the
  18 half-turn-metric turns (U, U2, U', ...). Every scored cube is a 16-18 move
  scramble with no cancelling neighbours; par is the scramble length minus 2
  (14-16).
- Scoring: a solved cube earns `200 + 800 * min(1, par/moves)^2` points; score is
  `1000 * mean(points)` over 10 instances (0..1,000,000). Every instance must be
  answered in format (`passed=1`) and the score must be strictly above the house
  baseline two-phase 1.0.0 (first solution of at most 22 moves, one view).
- Limits: repository at most 1 MiB; 60 s wall for the whole set, 1 CPU, 512 MB,
  no network; two executions must write byte-identical outputs, so budgets count
  search nodes, never the clock. The kit advises keeping local runtime near a
  third of the wall.

## Design

- `cube.mjs`: the kit's cubie model, vendored byte for byte (MIT, see NOTICE).
- `twophase.mjs`: the kit baseline's two-phase solver with these changes:
  (1) a flip+twist pruning table (2048 x 2187) joins the phase-1 lower bound;
  (2) `solve()` accepts an incumbent length `bestLen0` and searches only for
  strictly shorter solutions; (3) phase 1 starts at its lower bound and prunes
  nodes whose depth plus bound cannot beat the incumbent; (4) pruning tables are
  built by BFS queue, a precomputed slice-transition table replaces a division in
  the phase-1 inner loop, and table references are hoisted into locals.
- `views.mjs`: whole-cube rotation views by conjugation, built from facelet
  geometry (identity, F-axis, R-axis), plus the inverse-cube view. The two-phase
  subgroup depends on which axis is U/D, so the three rotations give genuinely
  different phase-1 searches; the inverse cube gives a fourth kind of search per
  rotation.
- `main.ts`: per cube, a first solution (<=22) sets the incumbent; six views
  (3 rotations x normal/inverse) each get a 4,000,000-node improvement search.
  Candidates are mapped back, simplified (adjacent same-face turns merged) and
  replay-verified on the original cube before replacing the incumbent. Search
  stops improving at 14 moves (full length points at every par). Budgets count
  nodes only; no clock, randomness or network. An unparseable cube.txt still gets
  a format-valid empty answer instead of crashing the run.

## SEEN (configurations tried on the practice set)

| Configuration | Practice score | Lengths | Local time (10 cubes) |
|---|---:|---|---:|
| House baseline (first solution <=22, 1 view) | 585,405 | 22,22,22,22,20,22,22,22,22,21 | 1.97 s |
| Six views x 1,000,000 nodes | 700,906 | 19,20,20,19,19,19,20,19,20,16 | 7.2 s |
| Six views x 2,000,000 nodes | 700,906 | 19,20,20,19,19,19,20,19,20,16 | 13.2 s |
| Six views x 3,000,000 nodes | 705,768 | 19,20,19,19,19,19,20,19,20,16 | 16.0 s |
| **Six views x 4,000,000 nodes (submitted)** | **711,462** | **19,20,19,19,19,19,20,18,20,16** | **19.0-20.2 s** |
| Six views x 6,000,000 nodes | 716,323 | 19,20,19,19,19,19,20,18,19,16 | 27.6 s (rejected: wall margin) |
| Six views x 8,000,000 nodes | 716,323 | 19,20,19,19,19,19,20,18,19,16 | 40.6 s (rejected: wall margin) |
| + full corner/UD-edge phase-2 tables + phase-2 failure cache, 6 x 1e6 | 700,906 | same as 6 x 1e6 | 10.4 s (rejected: phase 2 is only 3.6% of nodes; slower, no gain) |
| 48 rotation views (24 rotations x inverse) x 500,000 | 700,906 | same as 6 x 1e6 | 15.0 s (rejected: rotations about the U/D axis add nothing) |
| 48 reflection views x 500,000 | 700,906 | same as 6 x 1e6 | 15.5 s (rejected: valid views, no gain) |
| Phase-1 move ordering by child lower bound, 6 x 1e6 | 710,629 | 19,20,19,19,19,19,20,19,19,16 | 45.7 s (rejected: too slow; 2e6/4e6 timed out at 90 s) |
| Phase-1 dead-state transposition table, 6 x 1e6 | 692,437 | 19,20,20,20,19,20,20,19,20,16 | 9.4 s (rejected: worse score) |

Diagnostics behind the rejections: with the submitted search shape, phase 1 is
96.4% of all search nodes and phase 2 only 3.6% (58,872 phase-1 leaves), so
phase-2 strengthening cannot move the score. An exact phase-1 triple-coordinate
BFS reaches 13,209,134 states by depth 7 and the pair-table bound already equals
the exact distance for most states up to depth 6, so a near-goal exact table was
not adopted. The 4,000,000-node budget was chosen over 6,000,000 because the
total improvement work is node-capped (240M nodes worst case) and 4e6 keeps the
local wall near the kit's one-third guidance while keeping most of the gain.

Generalization check (kit generator, two arbitrary seeds, same scorer):
seed 111...1: baseline 586,299, this entry 763,611 (lengths 17,19,20,19,16,19,18,19,19,16; 20.2 s);
seed 222...2: baseline 594,856, this entry 736,092 (lengths 19,17,20,19,20,18,20,20,17,18; 20.7 s).

## Evidence

- Practice set (kit scorer): score 711,462 vs house baseline 585,405 on the same
  set; lengths 19,20,19,19,19,19,20,18,20,16 against pars 16,14,15,14,16,14,16,15,15,15;
  passed=1, answered=10.
- Two full runs byte-identical (`diff -r` clean); runtimes 20.212 s and 18.953 s
  locally (Node 24; the grader runs Node 22).
- Repository size at the code commit below: 40,450 bytes by the kit check's
  file+path count, far under the 1 MiB cap.

## Repository

- URL: https://github.com/Mahgal/rubiks-cube-solver-01-run-20261206
- Code commit: 42a4954f1bac7ec158c00994b913428c2bb8fa4e (pushed and read back
  from GitHub; repository created 2026-12-06T01:41:10Z, after the opening).
- Kit check at that commit: 5 passed, 0 failed, 15 skipped, 5 checked at
  submission; `transcripts_present` is skipped because this competition does
  not require transcripts.
- Final commit: the HEAD commit containing this file at submission; the exact
  SHA is read back from GitHub after the final push and reported to the parent
  agent (a file cannot contain its own commit hash).
