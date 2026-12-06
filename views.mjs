// Whole-cube rotation views of a cube, by conjugation, plus the inverse-cube view.
//
// A rotation R of the physical cube sends a cube C to R C R^-1, which is again a cube with the same
// optimal solution length; a solution of the rotated cube maps back move by move (face f becomes
// R^-1(f), power unchanged). The two-phase subgroup depends on which axis is U/D, so the rotations
// about the F axis (U/D axis becomes R/L) and about the R axis (U/D axis becomes F/B) give the
// solver genuinely different phase-1 searches. The inverse cube C^-1 is solved by the reversed,
// inverted solution of C, and its phase-1 search differs again. All views are exact: the entry
// verifies every mapped-back solution against the original cube before writing it.
//
// Facelet geometry: x right (R), y up (U), z out (F). Facelet index = face*9 + row*3 + col in
// Kociemba's order U, R, F, D, L, B, each face read as seen from outside (F at the bottom of U's
// picture, F at the top of D's).

const FACES = 'URFDLB';
const DIRS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

const POS = [];
const NOR = [];
for (let f = 0; f < 6; f++) {
  const L = FACES[f];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let p;
      if (L === 'U') p = [c - 1, 1, r - 1];
      else if (L === 'R') p = [1, 1 - r, 1 - c];
      else if (L === 'F') p = [c - 1, 1 - r, 1];
      else if (L === 'D') p = [c - 1, -1, 1 - r];
      else if (L === 'L') p = [-1, 1 - r, c - 1];
      else p = [1 - c, 1 - r, -1];
      POS.push(p);
      NOR.push(DIRS[f]);
    }
  }
}
const keyOf = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX = new Map(POS.map((p, i) => [keyOf(p, NOR[i]), i]));
const dirFace = (d) => DIRS.findIndex((x) => x[0] === d[0] && x[1] === d[1] && x[2] === d[2]);

// Rotation matrices, row-major, v' = M v. Rz: (x,y,z)->(-y,x,z). Rx: (x,y,z)->(x,-z,y).
export const ROTATIONS = [
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
];

/** A view for rotation matrix M: facelet permutation, colour relabel, and move map back. */
export function makeView(M) {
  const Mt = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
  const apply = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
  const perm = new Int32Array(54);
  for (let t = 0; t < 54; t++) perm[t] = INDEX.get(keyOf(apply(Mt, POS[t]), apply(Mt, NOR[t])));
  const relabel = DIRS.map((d) => dirFace(apply(M, d)));
  const moveBack = new Int32Array(18);
  for (let m = 0; m < 18; m++) moveBack[m] = dirFace(apply(Mt, DIRS[(m / 3) | 0])) * 3 + (m % 3);
  return { perm, relabel, moveBack };
}

/** The facelet string of cube s seen through view v. */
export function applyView(s, v) {
  let out = '';
  for (let t = 0; t < 54; t++) out += FACES[v.relabel[FACES.indexOf(s[v.perm[t]])]];
  return out;
}

/** The inverse cube (cubie form), for the inverse view. */
export function invertCube(cube, Cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

/** A solution of C^-1 as a solution of C: reverse order, invert each move. */
export function uninvertMoves(moves) {
  return moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (2 - (m % 3)));
}
