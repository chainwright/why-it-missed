// Session 8: screen rectangles of drawn things, shared by c6 / c7 / the
// visual scenarios. Normalized screen (0..1, top-left origin), from the Lens
// camera's own projection (Head.screen). Preview only.
import { Head } from "./WimProbe";

export type Rect4 = number[]; // u0, v0, u1, v1

/** Screen rect of the object-local rectangle x0..x1, y0..y1 (z = 0) of `so`. */
export function localRect(h: Head, so: SceneObject, x0: number, y0: number, x1: number, y1: number): Rect4 {
  const o = h.laneOrigin();
  const wt = so.getTransform().getWorldTransform();
  let u0 = 9, v0 = 9, u1 = -9, v1 = -9;
  for (const c of [new vec3(x0, y0, 0), new vec3(x1, y0, 0), new vec3(x0, y1, 0), new vec3(x1, y1, 0)]) {
    const w = wt.multiplyPoint(c);
    const q = h.screen(w.x - o.x, w.y - o.y, w.z - o.z);
    if (q.depth <= 0) return [-9, -9, 9, 9]; // behind the camera: counts as outside
    u0 = Math.min(u0, q.u); u1 = Math.max(u1, q.u); v0 = Math.min(v0, q.v); v1 = Math.max(v1, q.v);
  }
  return [u0, v0, u1, v1];
}

/** Screen rect of a drawn Text, from its own bounds. */
export function textRect(h: Head, t: Text): Rect4 {
  const mn = t.localAabbMin(), mx = t.localAabbMax();
  return localRect(h, t.getSceneObject(), mn.x, mn.y, mx.x, mx.y);
}

/** Height (cm) of a Text's drawn bounds. */
export function textHeightCm(t: Text): number {
  return t.localAabbMax().y - t.localAabbMin().y;
}

export function textWidthCm(t: Text): number {
  return t.localAabbMax().x - t.localAabbMin().x;
}

export function apart(p: Rect4, q: Rect4): boolean {
  return p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1];
}

export function inside(r: Rect4, margin: number): boolean {
  return r[0] >= margin && r[1] >= margin && r[2] <= 1 - margin && r[3] <= 1 - margin;
}

export function union(rs: Rect4[]): Rect4 {
  let u0 = 9, v0 = 9, u1 = -9, v1 = -9;
  for (const r of rs) { u0 = Math.min(u0, r[0]); v0 = Math.min(v0, r[1]); u1 = Math.max(u1, r[2]); v1 = Math.max(v1, r[3]); }
  return [u0, v0, u1, v1];
}

export function rs(r: Rect4): string {
  return r.map((x) => x.toFixed(3)).join(",");
}
