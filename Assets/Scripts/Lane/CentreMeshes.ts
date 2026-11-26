// The stand-in CENTRE around the stand-in lane (session 11; judge round 2:
// "no furnished world", the lane stood in the preview's grey grid room).
// Scenery only: a neighbour lane on each side with its pins, the division
// caps between the lanes, a ball return beside the approach, a masking unit
// above the pins with the dark pit under it, a strip of carpet behind the
// approach and a settee on it. Plain boxes and flat quads in a handful of
// flat colours, made here (no imported model, no texture, no lettering, no
// brand mark). Plain module, no Lens API: node tests it
// (tests/centre_meshes.test.mjs); LaneBuilder.ts turns each part into one
// mesh with one material.
//
// Nothing in the model reads any of this. The lane itself (LaneLayout /
// LaneMeshes) is not touched: the centre only stands beside, behind and
// above it. The numbers here are round figures of ours for a believable
// house, NOT measurements of a real centre, except the neighbour lanes,
// which repeat this lane's own width, gutters and length.
//
// Lane-local frame as in LaneLayout.ts (foul line z = 0, pins at -z, up +y,
// +x the bowler's right). Vertex layout as LaneMeshes: position3 normal3 uv2.

import {
  APPROACH_LEN_CM, GUTTER_W_CM, HALF_W_CM, HEAD_PIN_DIST_CM, LANE_END_DIST_CM, BALL_DIAM_CM, pinPos,
} from "./LaneLayout";
import { APPROACH_EXTRA_BACK_CM, SPLICE_FAR_CM, SPLICE_NEAR_CM, Y_GUTTER, pinMesh } from "./LaneMeshes";
import type { MeshData } from "./LaneMeshes";

/** Centre line to centre line of two lanes side by side: 67 in (a pair of lanes is about 11 ft 2 in wide). Ours. */
export const LANE_PITCH_CM = 67 * 2.54; // 170.18
/** Half of one lane's own strip: the lane and its two gutters (the approach is this wide too). */
export const STRIP_HALF_CM = HALF_W_CM + GUTTER_W_CM; // 76.2
/** The division between two lanes' gutters. */
export const CAP_W_CM = LANE_PITCH_CM - 2 * STRIP_HALF_CM; // 17.78
export const CAP_H_CM = 4;
/** The centre's half width: this lane, one neighbour each side and the outer caps. */
export const CENTRE_HALF_W_CM = LANE_PITCH_CM + STRIP_HALF_CM + CAP_W_CM; // 264.16
/** Where the approach ends behind the bowler (the lane's own wood ends here). */
export const APPROACH_BACK_CM = APPROACH_LEN_CM + APPROACH_EXTRA_BACK_CM; // 502.2

/** The foul line's drawn half width along the lane, as LaneLayout's FOUL_LINE_W_CM / 2. */
const FOUL_HALF_CM = 0.5;

// Masking unit: a dark panel across the three lanes, above the pins. Its bottom edge is above every sight line
// from a standing eye on the approach to the top of any pin (tests/centre_meshes.test.mjs).
export const MASK_FRONT_DIST_CM = HEAD_PIN_DIST_CM - 40; // 1788.8 past the foul line
export const MASK_DEPTH_CM = 10;
export const MASK_BOTTOM_CM = 60;
export const MASK_TOP_CM = 230;
/** A lighter strip along its bottom edge, so the panel reads as an object on an additive display. */
export const MASK_TRIM_H_CM = 6;
/** The pit: a dark wall behind the pin deck, floor to the masking unit's bottom. */
export const PIT_DIST_CM = LANE_END_DIST_CM + 35;

// Ball return: between this lane and the right-hand neighbour, on the approach, beside the bowler's right.
export const RETURN_X_CM = LANE_PITCH_CM / 2; // its centre line: mid-way between the two lanes
export const RETURN_HOOD = { halfW: 23, h: 62, z0: 30, z1: 120 }; // the hood, nearest the foul line
export const RETURN_RACK = { halfW: 19, h: 40, z0: 120, z1: 300 }; // the rack the balls sit on
/** Three house balls on the rack: cm behind the foul line, and which of the two colours. */
export const RETURN_BALLS = [{ z: 160, tint: 0 }, { z: 205, tint: 1 }, { z: 262, tint: 0 }];
/** No part of the centre comes nearer the lane's centre line than this, below the masking unit (cm). */
export const CLEAR_HALF_W_CM = RETURN_X_CM - RETURN_HOOD.halfW; // 62.09: 9.4 cm outside the lane's edge

// Behind the approach: carpet, and a settee on it facing the lanes.
export const CARPET_BACK_CM = 780;
// It stands to the LEFT of the lane's line (the first take had it 240 cm wide straight behind the approach: seen
// from behind, it hid the whole approach).
export const SETTEE = { x0: -230, x1: -70, z0: 610, z1: 665, seatH: 42, backH: 86, backD: 12 };

/** Flat colours (linear RGBA). Mid to dark tones: on an additive display the dark ones fall away, the light ones stay. */
export const CENTRE_RGBA: { [hue: string]: number[] } = {
  // neighbour lanes: this lane's woods and gutter, a little darker, so the lane in play stands out
  "Maple": [0.4, 0.29, 0.18, 1],
  "Pine": [0.33, 0.235, 0.14, 1],
  "Gutter": [0.17, 0.17, 0.19, 1],
  "Foul": [0.7, 0.7, 0.68, 1],
  "Pins": [0.8, 0.8, 0.78, 1],
  "Grey": [0.3, 0.32, 0.36, 1], // division caps, ball return
  // the masking unit is a mid tone, not a dark one: the preview shows the Lens the way the additive display
  // does, so the first take's dark panel (0.10, 0.115, 0.17) was all but invisible against the room
  "Mask": [0.18, 0.21, 0.31, 1],
  "Trim": [0.45, 0.52, 0.64, 1],
  "Pit": [0.07, 0.07, 0.09, 1],
  "Carpet": [0.16, 0.19, 0.3, 1],
  "Settee": [0.38, 0.23, 0.25, 1],
  "Ball A": [0.5, 0.2, 0.3, 1],
  "Ball B": [0.16, 0.42, 0.46, 1],
};
/** A box has no lighting (the material is unlit): its faces are told apart by these factors on the hue. */
export const SHADE: { [face: string]: number } = { top: 1, front: 0.8, side: 0.62 };

/**
 * Furniture that can stand between the eye and the lane's flat marks (the ball return, the caps, the settee,
 * the neighbours' pins). The lane's marks and the reveal's are flat overlays that skip the depth test, so a
 * solid drawn BEFORE them is drawn over by them (the first take: the approach's board lines and dots showed
 * through the settee). These parts are drawn after every flat mark, in the order the lane's own pins use.
 * The rest (floors, the masking unit, the pit) never stands in front of a mark and is drawn first.
 */
export const STANDING_HUES = ["Pins", "Grey", "Ball A", "Ball B", "Settee"];

export interface CentrePart {
  /** the SceneObject's name under "Centre": "<hue>" for flat parts, "<hue> <face>" for boxes */
  name: string;
  /** true: drawn with the lane's pins, after the flat marks (STANDING_HUES); false: drawn first, with the gutters */
  standing: boolean;
  rgba: number[];
  mesh: MeshData;
}

class Parts {
  private map: { [name: string]: CentrePart } = {};
  private order: string[] = [];

  get(hue: string, face: string = ""): MeshData {
    const name = face === "" ? hue : `${hue} ${face}`;
    if (!this.map[name]) {
      const c = CENTRE_RGBA[hue];
      const k = face === "" ? 1 : SHADE[face];
      this.map[name] = { name: name, standing: STANDING_HUES.indexOf(hue) >= 0, rgba: [c[0] * k, c[1] * k, c[2] * k, c[3]], mesh: { verts: [], indices: [] } };
      this.order.push(name);
    }
    return this.map[name].mesh;
  }

  list(): CentrePart[] {
    return this.order.map((n) => this.map[n]);
  }
}

/** One flat four-cornered face; the corners in order round it, the normal as given. */
function quad(m: MeshData, p: number[][], n: number[]): void {
  const b = m.verts.length / 8;
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < 4; i++) m.verts.push(p[i][0], p[i][1], p[i][2], n[0], n[1], n[2], uv[i][0], uv[i][1]);
  m.indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
}

/** A floor rectangle facing up. */
function floor(m: MeshData, x0: number, x1: number, z0: number, z1: number, y: number = 0): void {
  quad(m, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0]);
}

/** An axis-aligned box; its faces go to the hue's top / front / side parts. `open` lists faces to leave out. */
function box(parts: Parts, hue: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, open: string = ""): void {
  const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1), za = Math.min(z0, z1), zb = Math.max(z0, z1);
  const has = (f: string): boolean => open.indexOf(f) < 0;
  if (has("top")) quad(parts.get(hue, "top"), [[xa, yb, zb], [xb, yb, zb], [xb, yb, za], [xa, yb, za]], [0, 1, 0]);
  if (has("bottom")) quad(parts.get(hue, "side"), [[xa, ya, za], [xb, ya, za], [xb, ya, zb], [xa, ya, zb]], [0, -1, 0]);
  // +z faces the bowler (who stands at larger z and looks toward -z); -z faces the pins
  if (has("near")) quad(parts.get(hue, "front"), [[xa, ya, zb], [xb, ya, zb], [xb, yb, zb], [xa, yb, zb]], [0, 0, 1]);
  if (has("far")) quad(parts.get(hue, "front"), [[xb, ya, za], [xa, ya, za], [xa, yb, za], [xb, yb, za]], [0, 0, -1]);
  if (has("right")) quad(parts.get(hue, "side"), [[xb, ya, zb], [xb, ya, za], [xb, yb, za], [xb, yb, zb]], [1, 0, 0]);
  if (has("left")) quad(parts.get(hue, "side"), [[xa, ya, za], [xa, ya, zb], [xa, yb, zb], [xa, yb, za]], [-1, 0, 0]);
}

/** A copy of mesh `src` moved by (dx, dy, dz), appended to `m`. */
function append(m: MeshData, src: MeshData, dx: number, dy: number, dz: number): void {
  const b = m.verts.length / 8;
  for (let i = 0; i < src.verts.length; i += 8) {
    m.verts.push(src.verts[i] + dx, src.verts[i + 1] + dy, src.verts[i + 2] + dz, src.verts[i + 3], src.verts[i + 4], src.verts[i + 5], src.verts[i + 6], src.verts[i + 7]);
  }
  for (const k of src.indices) m.indices.push(b + k);
}

/** A sphere, radius r, centred on the origin (lat / long bands). */
function ball(r: number, bands: number = 8, segs: number = 12): MeshData {
  const m: MeshData = { verts: [], indices: [] };
  for (let i = 0; i <= bands; i++) {
    const t = (i / bands) * Math.PI;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const nx = Math.sin(t) * Math.cos(a), ny = Math.cos(t), nz = Math.sin(t) * Math.sin(a);
      m.verts.push(r * nx, r * ny, r * nz, nx, ny, nz, s / segs, i / bands);
    }
  }
  const row = segs + 1;
  for (let i = 0; i < bands; i++) {
    for (let s = 0; s < segs; s++) {
      const a = i * row + s, b = a + 1, c = a + row, d = c + 1;
      m.indices.push(a, b, c, b, d, c);
    }
  }
  return m;
}

/** Every part of the stand-in centre, in a fixed order. One mesh and one flat colour each. */
export function centreParts(): CentrePart[] {
  const P = new Parts();
  const zEnd = -LANE_END_DIST_CM;
  const pin = pinMesh(8);
  for (const side of [1, -1]) {
    const c = side * LANE_PITCH_CM; // the neighbour's centre line
    // the neighbour's approach, with the strip between the two approaches (one floor from this lane's approach outward)
    const inner = side * STRIP_HALF_CM, outer = side * CENTRE_HALF_W_CM;
    floor(P.get("Maple"), inner, outer, FOUL_HALF_CM, APPROACH_BACK_CM);
    floor(P.get("Foul"), inner, outer, -FOUL_HALF_CM, FOUL_HALF_CM);
    // the neighbour lane: maple heads, pine middle, maple deck (no splice fingers, no marks: scenery)
    floor(P.get("Maple"), c - HALF_W_CM, c + HALF_W_CM, -SPLICE_NEAR_CM, -FOUL_HALF_CM);
    floor(P.get("Pine"), c - HALF_W_CM, c + HALF_W_CM, -SPLICE_FAR_CM, -SPLICE_NEAR_CM);
    floor(P.get("Maple"), c - HALF_W_CM, c + HALF_W_CM, zEnd, -SPLICE_FAR_CM);
    floor(P.get("Gutter"), c - STRIP_HALF_CM, c - HALF_W_CM, zEnd, -FOUL_HALF_CM, Y_GUTTER);
    floor(P.get("Gutter"), c + HALF_W_CM, c + STRIP_HALF_CM, zEnd, -FOUL_HALF_CM, Y_GUTTER);
    // a full rack on the neighbour's deck
    for (let p = 1; p <= 10; p++) {
      const q = pinPos(p);
      append(P.get("Pins"), pin, c + q.x, 0, q.z);
    }
    // division caps: between this lane and the neighbour, and outside the neighbour
    box(P, "Grey", inner, inner + side * CAP_W_CM, 0, CAP_H_CM, zEnd, -FOUL_HALF_CM, "bottom");
    box(P, "Grey", outer - side * CAP_W_CM, outer, 0, CAP_H_CM, zEnd, -FOUL_HALF_CM, "bottom");
  }
  // ball return (right of this lane's approach)
  const rx = RETURN_X_CM;
  box(P, "Grey", rx - RETURN_HOOD.halfW, rx + RETURN_HOOD.halfW, 0, RETURN_HOOD.h, RETURN_HOOD.z0, RETURN_HOOD.z1, "bottom");
  box(P, "Grey", rx - RETURN_RACK.halfW, rx + RETURN_RACK.halfW, 0, RETURN_RACK.h, RETURN_RACK.z0, RETURN_RACK.z1, "bottom far");
  const sphere = ball(BALL_DIAM_CM / 2);
  for (const b of RETURN_BALLS) append(P.get(b.tint === 0 ? "Ball A" : "Ball B"), sphere, rx, RETURN_RACK.h + BALL_DIAM_CM / 2, b.z);
  // masking unit and the pit under it
  const mz = -MASK_FRONT_DIST_CM;
  box(P, "Mask", -CENTRE_HALF_W_CM, CENTRE_HALF_W_CM, MASK_BOTTOM_CM + MASK_TRIM_H_CM, MASK_TOP_CM, mz - MASK_DEPTH_CM, mz, "far bottom");
  box(P, "Trim", -CENTRE_HALF_W_CM, CENTRE_HALF_W_CM, MASK_BOTTOM_CM, MASK_BOTTOM_CM + MASK_TRIM_H_CM, mz - MASK_DEPTH_CM, mz, "far top");
  const pz = -PIT_DIST_CM;
  quad(P.get("Pit"), [[-CENTRE_HALF_W_CM, 0, pz], [CENTRE_HALF_W_CM, 0, pz], [CENTRE_HALF_W_CM, MASK_BOTTOM_CM, pz], [-CENTRE_HALF_W_CM, MASK_BOTTOM_CM, pz]], [0, 0, 1]);
  // carpet behind the approach, and the settee on it (seat, then the back rest at its far side from the lanes)
  floor(P.get("Carpet"), -CENTRE_HALF_W_CM, CENTRE_HALF_W_CM, APPROACH_BACK_CM, CARPET_BACK_CM);
  box(P, "Settee", SETTEE.x0, SETTEE.x1, 0, SETTEE.seatH, SETTEE.z0, SETTEE.z1, "bottom");
  box(P, "Settee", SETTEE.x0, SETTEE.x1, SETTEE.seatH, SETTEE.backH, SETTEE.z1 - SETTEE.backD, SETTEE.z1, "bottom");
  return P.list();
}

/** The parts' names, in order (the scene's "Lane/Centre/<name>" objects). */
export function centrePartNames(): string[] {
  return centreParts().map((p) => p.name);
}
