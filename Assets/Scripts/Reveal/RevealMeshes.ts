// Vertex data for the reveal's marks and the rack's check, centred on the
// origin. Plain module, no Lens API (node tests it in reveal_layout's
// companion test). Layout: position3 normal3 uv2, as LaneMeshes.
// Floor marks lie in the XZ plane facing +y; the check lies in the XY plane facing +z.

import { addFloorQuad } from "../Lane/LaneMeshes";
import type { MeshData } from "../Lane/LaneMeshes";
import { BRACKET_BAR_CM, BRACKET_LEG_CM, BRACKET_LEG_W_CM, RING_LINE_BOARDS, TICK_LINE_CM } from "./RevealLayout";
import { BOARD_W_CM } from "../Lane/LaneLayout";

function empty(): MeshData {
  return { verts: [], indices: [] };
}

/** Solid strip w (x) by len (z). */
export function stripMesh(w: number, len: number): MeshData {
  const m = empty();
  addFloorQuad(m, -w / 2, w / 2, -len / 2, len / 2, 0);
  return m;
}

/** Hollow outline rectangle w by len, line TICK_LINE_CM. */
export function tickMesh(w: number, len: number): MeshData {
  const m = empty();
  const t = TICK_LINE_CM;
  addFloorQuad(m, -w / 2, w / 2, -len / 2, -len / 2 + t, 0);
  addFloorQuad(m, -w / 2, w / 2, len / 2 - t, len / 2, 0);
  addFloorQuad(m, -w / 2, -w / 2 + t, -len / 2, len / 2, 0);
  addFloorQuad(m, w / 2 - t, w / 2, -len / 2, len / 2, 0);
  return m;
}

/** Bracket: a bar w wide (x), BRACKET_BAR_CM deep, legs at both ends pointing back (+z, toward the bowler). */
export function bracketMesh(w: number): MeshData {
  const m = empty();
  const b = BRACKET_BAR_CM;
  addFloorQuad(m, -w / 2, w / 2, -b / 2, b / 2, 0);
  const lw = BRACKET_LEG_W_CM;
  addFloorQuad(m, -w / 2 - lw / 2, -w / 2 + lw / 2, -b / 2, b / 2 + BRACKET_LEG_CM, 0);
  addFloorQuad(m, w / 2 - lw / 2, w / 2 + lw / 2, -b / 2, b / 2 + BRACKET_LEG_CM, 0);
  return m;
}

/** A piece of a path line: w across (x), `len` long, running from the origin down the lane (-z). */
export function pathMesh(w: number, len: number): MeshData {
  const m = empty();
  addFloorQuad(m, -w / 2, w / 2, -len, 0, 0);
  return m;
}

/** Filled oval w (x) by len (z). */
export function ovalMesh(w: number, len: number, segments: number = 28): MeshData {
  const m: MeshData = { verts: [0, 0, 0, 0, 1, 0, 0.5, 0.5], indices: [] };
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    m.verts.push(Math.cos(a) * w / 2, 0, Math.sin(a) * len / 2, 0, 1, 0, 0.5, 0.5);
    if (i > 0) m.indices.push(0, i + 1, i);
  }
  return m;
}

/** Hollow oval ring, outer w by len, line RING_LINE_BOARDS boards. */
export function ringOvalMesh(w: number, len: number, segments: number = 32): MeshData {
  const m = empty();
  const t = RING_LINE_BOARDS * BOARD_W_CM;
  const k = len / w;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    m.verts.push(c * w / 2, 0, s * len / 2, 0, 1, 0, 0, 0);
    m.verts.push(c * (w / 2 - t), 0, s * (len / 2 - t * k), 0, 1, 0, 0, 0);
    if (i > 0) {
      const q = 2 * i;
      m.indices.push(q - 2, q - 1, q, q - 1, q + 1, q);
    }
  }
  return m;
}

/** A check mark in the XY plane, about `size` cm tall, facing +z. */
export function checkMesh(size: number): MeshData {
  const m = empty();
  const t = size * 0.16;
  const seg = (x0: number, y0: number, x1: number, y1: number): void => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    const nx = (-dy / L) * t / 2, ny = (dx / L) * t / 2;
    const b = m.verts.length / 8;
    m.verts.push(x0 + nx, y0 + ny, 0, 0, 0, 1, 0, 0, x0 - nx, y0 - ny, 0, 0, 0, 1, 0, 0,
      x1 - nx, y1 - ny, 0, 0, 0, 1, 0, 0, x1 + nx, y1 + ny, 0, 0, 0, 1, 0, 0);
    m.indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  seg(-size * 0.45, size * 0.05, -size * 0.12, -size * 0.35);
  seg(-size * 0.12, -size * 0.35, size * 0.5, size * 0.45);
  return m;
}

/** UV sphere of radius r centred on the origin. */
export function sphereMesh(r: number, rings: number = 10, segs: number = 16): MeshData {
  const m = empty();
  for (let i = 0; i <= rings; i++) {
    const th = (i / rings) * Math.PI;
    for (let j = 0; j <= segs; j++) {
      const ph = (j / segs) * Math.PI * 2;
      const x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
      m.verts.push(x * r, y * r, z * r, x, y, z, j / segs, i / rings);
    }
  }
  const row = segs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      m.indices.push(a, b, c, b, d, c);
    }
  }
  return m;
}
