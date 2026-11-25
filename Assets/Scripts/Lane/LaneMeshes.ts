// Vertex data for the stand-in lane, built from LaneLayout. Plain module, no
// Lens API (node tests it); LaneBuilder.ts turns each MeshData into a
// MeshBuilder mesh. Vertex layout: position(3) normal(3) texture0(2).
// Lane-local frame as in LaneLayout.ts (foul line z = 0, pins at -z, up +y).

import {
  APPROACH_DOT_BOARDS, APPROACH_DOT_DIAM_CM, APPROACH_DOT_ROWS_CM, APPROACH_LEN_CM, ARROWS_DIST_CM,
  ARROW_BOARDS, ARROW_LEN_CM, ARROW_STAGGER_CM, ARROW_W_CM, BOARD_COUNT, BOARD_LINE_W_CM, FOUL_LINE_W_CM,
  FT, GUTTER_W_CM, HALF_W_CM, HEAD_PIN_DIST_CM, LANE_DOTS_DIST_CM, LANE_DOT_BOARDS, LANE_DOT_DIAM_CM, LANE_END_DIST_CM,
  PIN_DIAM_CM, PIN_HEIGHT_CM, boardToX, zAtDistance,
} from "./LaneLayout";

export const FLOATS_PER_VERTEX = 8;

export interface MeshData {
  verts: number[];
  indices: number[];
}

// Heights above the lane surface (cm). Flat marks are lifted a little and
// also drawn without depth test in a fixed render order (LaneBuilder).
export const Y_GUTTER = -0.6;
export const Y_WOOD = 0;
export const Y_PINE = 0.02;
export const Y_BOARD_LINES = 0.05;
export const Y_MARKS = 0.1;

// Approach extends this far behind the 15-ft dots, and is this much wider
// than the lane on each side (the approach covers the gutters' width).
export const APPROACH_EXTRA_BACK_CM = 45;

function empty(): MeshData {
  return { verts: [], indices: [] };
}

function vertexCount(m: MeshData): number {
  return m.verts.length / FLOATS_PER_VERTEX;
}

/** Flat, upward-facing rectangle x0..x1, z0..z1 at height y (CCW seen from above). */
export function addFloorQuad(m: MeshData, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const b = vertexCount(m);
  const xa = Math.min(x0, x1);
  const xb = Math.max(x0, x1);
  const za = Math.min(z0, z1);
  const zb = Math.max(z0, z1);
  m.verts.push(
    xa, y, za, 0, 1, 0, 0, 0,
    xb, y, za, 0, 1, 0, 1, 0,
    xb, y, zb, 0, 1, 0, 1, 1,
    xa, y, zb, 0, 1, 0, 0, 1,
  );
  m.indices.push(b, b + 2, b + 1, b, b + 3, b + 2);
}

/** Flat disc (n-gon) at (cx, cz), facing up. */
export function addFloorDisc(m: MeshData, cx: number, cz: number, diam: number, y: number, segments: number = 12): void {
  const b = vertexCount(m);
  const r = diam / 2;
  m.verts.push(cx, y, cz, 0, 1, 0, 0.5, 0.5);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    m.verts.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a), 0, 1, 0, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
  }
  for (let i = 0; i < segments; i++) {
    const v1 = b + 1 + i;
    const v2 = b + 1 + ((i + 1) % segments);
    // CCW seen from above (+y): centre, next, current
    m.indices.push(b, v2, v1);
  }
}

/** Arrow: flat triangle with its apex toward the pins (-z), base centred at (cx, zBase). */
export function addArrow(m: MeshData, cx: number, zBase: number, width: number, length: number, y: number): void {
  const b = vertexCount(m);
  m.verts.push(
    cx - width / 2, y, zBase, 0, 1, 0, 0, 0,
    cx + width / 2, y, zBase, 0, 1, 0, 1, 0,
    cx, y, zBase - length, 0, 1, 0, 0.5, 1,
  );
  // apex at smaller z: (left base, apex, right base) is CCW seen from above
  m.indices.push(b, b + 1, b + 2);
  // check: (b+1 - b) x (b+2 - b) = (w,0,0) x (w/2,0,-L) = (0, wL, 0) -> up
}

/** Lane surface + approach (one wood mesh). */
export function woodMesh(): MeshData {
  const m = empty();
  addFloorQuad(m, -HALF_W_CM, HALF_W_CM, 0, zAtDistance(LANE_END_DIST_CM), Y_WOOD);
  const aw = HALF_W_CM + GUTTER_W_CM;
  addFloorQuad(m, -aw, aw, 0, APPROACH_LEN_CM + APPROACH_EXTRA_BACK_CM, Y_WOOD);
  return m;
}

// Session 8 (visual pass): the two woods of a wood lane. The approach, the
// first 16 ft (the "heads", where the ball lands) and the pin deck are maple;
// the long middle is darker pine; where they meet, alternate boards end a
// little further on (the splice). The base "Wood" mesh is the maple; this is
// the pine laid over it, board by board. It is scenery: nothing in the model
// reads it, and it sits past the arrows, so no mark is drawn on it.
/** Where the pine starts: 16 ft past the foul line (the arrows are at 15 ft; the target ring ends at 477 cm). */
export const SPLICE_NEAR_CM = 16 * FT; // 487.68
/** Where the pin deck's maple starts: 2 ft before the head pin. */
export const SPLICE_FAR_CM = HEAD_PIN_DIST_CM - 2 * FT; // 1767.84
/** Alternate boards run this much further before changing wood. */
export const SPLICE_FINGER_CM = 15;

/** The pine: one strip per board from the near splice to the far one, even boards starting / ending SPLICE_FINGER_CM later. */
export function pineMesh(): MeshData {
  const m = empty();
  for (let b = 1; b <= BOARD_COUNT; b++) {
    const xa = boardToX(b - 0.5, "R"), xb = boardToX(b + 0.5, "R");
    const late = b % 2 === 0 ? SPLICE_FINGER_CM : 0;
    addFloorQuad(m, xa, xb, zAtDistance(SPLICE_NEAR_CM + late), zAtDistance(SPLICE_FAR_CM + late), Y_PINE);
  }
  return m;
}

/** Two gutter strips beside the lane, foul line to the end of the deck. */
export function gutterMesh(): MeshData {
  const m = empty();
  const zEnd = zAtDistance(LANE_END_DIST_CM);
  addFloorQuad(m, HALF_W_CM, HALF_W_CM + GUTTER_W_CM, 0, zEnd, Y_GUTTER);
  addFloorQuad(m, -HALF_W_CM - GUTTER_W_CM, -HALF_W_CM, 0, zEnd, Y_GUTTER);
  return m;
}

/** A faint line on every board edge (38 inner edges + the two lane edges), lane and approach. */
export function boardLineMesh(): MeshData {
  const m = empty();
  const zEnd = zAtDistance(LANE_END_DIST_CM);
  const zBack = APPROACH_LEN_CM + APPROACH_EXTRA_BACK_CM;
  for (let e = 0; e <= BOARD_COUNT; e++) {
    const x = boardToX(e + 0.5, "R"); // edge between board e and e+1 (e = 0, 39: lane edges)
    addFloorQuad(m, x - BOARD_LINE_W_CM / 2, x + BOARD_LINE_W_CM / 2, zBack, zEnd, Y_BOARD_LINES);
  }
  return m;
}

/** Foul line across lane + approach width, centred on z = 0. */
export function foulLineMesh(): MeshData {
  const m = empty();
  const aw = HALF_W_CM + GUTTER_W_CM;
  addFloorQuad(m, -aw, aw, -FOUL_LINE_W_CM / 2, FOUL_LINE_W_CM / 2, Y_MARKS);
  return m;
}

/** Lane dots, approach dots and the seven arrows (hand-independent: symmetric sets). */
export function marksMesh(): MeshData {
  const m = empty();
  for (const b of LANE_DOT_BOARDS) addFloorDisc(m, boardToX(b, "R"), zAtDistance(LANE_DOTS_DIST_CM), LANE_DOT_DIAM_CM, Y_MARKS);
  for (const row of APPROACH_DOT_ROWS_CM) {
    for (const b of APPROACH_DOT_BOARDS) addFloorDisc(m, boardToX(b, "R"), row, APPROACH_DOT_DIAM_CM, Y_MARKS);
  }
  for (const b of ARROW_BOARDS) {
    // the arrow's TIP sits on the arrow line (457.2 cm); stagger 0, see LaneLayout
    const zTip = zAtDistance(ARROWS_DIST_CM + ARROW_STAGGER_CM);
    addArrow(m, boardToX(b, "R"), zTip + ARROW_LEN_CM, ARROW_W_CM, ARROW_LEN_CM, Y_MARKS);
  }
  return m;
}

// Pin outline, (height cm, radius cm), regulation-like proportions scaled so
// the belly is PIN_DIAM_CM wide and the pin PIN_HEIGHT_CM tall.
const PIN_PROFILE_IN: number[][] = [
  [0, 1.0165], [0.75, 1.42], [2.25, 2.06], [4.5, 2.383], [5.875, 2.30], [7.25, 1.95],
  [8.625, 1.43], [10.0, 0.90], [10.875, 0.92], [11.75, 1.13], [13.0, 1.27], [14.0, 1.15], [14.6, 0.80], [15.0, 0.0],
];

/** Pin as a lathe around +y, base at y = 0, centred on x = z = 0. */
export function pinMesh(segments: number = 14): MeshData {
  const m = empty();
  const sy = PIN_HEIGHT_CM / 15.0;
  const sr = PIN_DIAM_CM / 2 / 2.383;
  const rings = PIN_PROFILE_IN.length;
  for (let r = 0; r < rings; r++) {
    const h = PIN_PROFILE_IN[r][0] * sy;
    const rad = PIN_PROFILE_IN[r][1] * sr;
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      m.verts.push(rad * nx, h, rad * nz, nx, 0, nz, s / segments, r / (rings - 1));
    }
  }
  const row = segments + 1;
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * row + s;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      // outward-facing: (a, c, b), (b, c, d)
      m.indices.push(a, c, b, b, c, d);
    }
  }
  // base cap
  const base = vertexCount(m);
  m.verts.push(0, 0, 0, 0, -1, 0, 0.5, 0.5);
  for (let s = 0; s < segments; s++) m.indices.push(base, s, s + 1);
  return m;
}

/** Hand-independent sanity numbers for tests. */
export function meshStats(m: MeshData): { vertices: number; triangles: number; minY: number; maxY: number } {
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 1; i < m.verts.length; i += FLOATS_PER_VERTEX) {
    minY = Math.min(minY, m.verts[i]);
    maxY = Math.max(maxY, m.verts[i]);
  }
  return { vertices: vertexCount(m), triangles: m.indices.length / 3, minY: minY, maxY: maxY };
}
