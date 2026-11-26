// c8 (session 10; judge round 2, fix 11): the ghost line and the near-level look. Preview only.
// After a miss the Lens draws two lines on the lane, from the foul line to the back of the pin deck:
//   "Ball Path"  amber: the path the ball took, Path(foul - offset, aim), the one the rule and the roll use
//   "Plan Path"  green: the plan's path, Path(stand - offset, target)
// each as three pieces, Near / Mid / Far: bright from the foul line to the far edge of the start row, faint
// where the words stand in front of the lane (up to the near edge of the target ring), bright again from
// the arrows to the deck. And the whole reveal now has to sit inside the frame at 20 deg down as well as
// at the scripted 28 deg, so the standing pin, the arrows and the marks at the feet share one frame.
//
// Everything is read from the drawn objects (transforms, mesh bounds, materials, the camera's own
// projection) and compared with THIS file's numbers: the brief's literals (41.5 in lane, 39 boards,
// arrows 15 ft, head pin 60 ft, deck 34 3/16 in more, ball 8.5 in, pin 4.766 in, offset 6) and its own
// straight-line formula. Path objects are found by NAME under the reveal's root, so this scenario also
// compiles against a Lens that has no paths (it was first run on that Lens, and FAILED).
// Cases: C219 (10 pin, walk drifted 3), C231 (aim 2 off), C284 (3-9, two causes), C603 (left-hander),
// C127 (6 pin, the ball leaves the lane before the deck's end), C217 (made: no lines).
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, fmt } from "./WimProbe";
import { FrameAudit, camLocal, ownX } from "./WimAudit";
import type { HandK } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { apart, inside, localRect, rs, textRect } from "./WimRects";
import type { Rect4 } from "./WimRects";
import { WimUI } from "../../Scripts/UI/WimUI";
import { RevealView } from "../../Scripts/Reveal/RevealView";
import { CASES } from "../../Scripts/Spare/SpareCasesData";
import { recommend } from "../../Scripts/Spare/SpareSystem";

const IDS = ["C219", "C231", "C284", "C603", "C127", "C217"];
const IN = 2.54;
const LANE_W = 41.5 * IN;
const BOARD = LANE_W / 39;
const ARROWS = 180 * IN; // 457.2
const HEAD_PIN = 720 * IN;
const DECK_END = (720 + 34.1875) * IN; // 1915.6
const ROW_DY = 12 * (Math.sqrt(3) / 2) * IN;
const CONTACT_R = ((8.5 + 4.766) / 2) * IN; // ball and pin touch when their centres are this close
const OFFSET = 6;
const DOTS = 84 * IN; // 213.36
const DOT_R = 0.5 * IN;
// where the faint stretch runs, cm past the foul line (own copy): from the far edge of the start row to the ring's near edge
const FAINT_FROM = 231;
const FAINT_TO = ARROWS - (5.6 * BOARD * 2.6) / 2;
const AMBER = [1.0, 0.8, 0.38], GREEN = [0.3, 0.68, 0.36], WOOD = [0.46, 0.33, 0.2];
const PIN_LAT: { [p: number]: number } = { 1: 0, 2: 6, 3: -6, 4: 12, 5: 0, 6: -12, 7: 18, 8: 6, 9: -6, 10: -18 };
const PIN_ROW: { [p: number]: number } = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3 };
const MIR: { [p: number]: number } = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };
const PIECES = ["Near", "Mid", "Far"];
const PITCHES = [-28, -20];
const lum = (c: number[]): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

interface Seen { firstOn: number; lastScale: number }

@component
export class C8GhostLine extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const ui = WimUI.instance as WimUI;
    const view = ui.reveal as RevealView;
    const flow = h.main.flow;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C8] FAIL ${name} ${d}`);
      }
    };
    const child = (name: string): SceneObject | null => {
      for (let i = 0; i < view.root.getChildrenCount(); i++) if (view.root.getChild(i).name === name) return view.root.getChild(i);
      return null;
    };
    let seen: { [n: string]: Seen } = {};
    a.each = (): void => {
      if (flow.state.phase !== "REVEAL") return;
      const age = flow.revealAge(h.state.time);
      for (const who of ["Ball Path", "Plan Path"]) for (const pc of PIECES) {
        const o = child(who + " " + pc);
        if (!o) continue;
        const s = seen[o.name] || (seen[o.name] = { firstOn: NaN, lastScale: NaN });
        if (o.enabled && isNaN(s.firstOn)) s.firstOn = age;
        s.lastScale = o.getTransform().getLocalScale().z;
      }
    };
    /** a piece's two ends, lane-local: its origin, and its mesh's far end carried through its rotation and scale */
    const ends = (o: SceneObject): { x0: number; d0: number; x1: number; d1: number; wAcross: number; order: number; rgb: number[] } => {
      const t = o.getTransform();
      const p = t.getLocalPosition(), q = t.getLocalRotation(), s = t.getLocalScale();
      const rmv = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      const e = q.multiplyVec3(new vec3(0, 0, rmv.mesh.aabbMin.z * s.z));
      const dir = q.multiplyVec3(new vec3(0, 0, -1));
      const c = rmv.mainMaterial.mainPass.baseColor as vec4;
      // the quad's width is across its own direction; across the LANE it is wider by 1 / cos(angle)
      return { x0: p.x, d0: -p.z, x1: p.x + e.x, d1: -(p.z + e.z), wAcross: ((rmv.mesh.aabbMax.x - rmv.mesh.aabbMin.x) * s.x) / Math.abs(dir.z), order: rmv.getRenderOrder(), rgb: [c.r, c.g, c.b] };
    };
    /** screen box of a flat mark, from its mesh bounds as drawn */
    const floorRect = (o: SceneObject): Rect4 => {
      const rmv = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      const wt = o.getTransform().getWorldTransform();
      const org = h.laneOrigin();
      const mn = rmv.mesh.aabbMin, mx = rmv.mesh.aabbMax;
      let u0 = 9, v0 = 9, u1 = -9, v1 = -9;
      for (const c of [new vec3(mn.x, 0, mn.z), new vec3(mx.x, 0, mn.z), new vec3(mn.x, 0, mx.z), new vec3(mx.x, 0, mx.z)]) {
        const w = wt.multiplyPoint(c);
        const s = h.screen(w.x - org.x, w.y - org.y, w.z - org.z);
        if (s.depth <= 0) return [-9, -9, 9, 9];
        u0 = Math.min(u0, s.u); u1 = Math.max(u1, s.u); v0 = Math.min(v0, s.v); v1 = Math.max(v1, s.v);
      }
      return [u0, v0, u1, v1];
    };
    let laneMarksOrder = NaN;
    for (let i = 0; i < h.main.laneRoot.getChildrenCount(); i++) {
      const o = h.main.laneRoot.getChild(i);
      if (o.name === "Marks") laneMarksOrder = (o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).getRenderOrder();
    }
    try {
      for (const id of IDS) {
        seen = {};
        const r = await driveCase(a, id);
        const row = CASES.filter((c) => c[0] === id)[0];
        const hand = r.hand as HandK;
        const rh = r.leave.map((p) => (hand === "L" ? MIR[p] : p)).sort((x, y) => x - y);
        const rec = recommend(rh);
        const made = row[8] === "MADE";
        const pieces: { [n: string]: SceneObject | null } = {};
        for (const who of ["Ball Path", "Plan Path"]) for (const pc of PIECES) pieces[who + " " + pc] = child(who + " " + pc);
        const have = Object.keys(pieces).filter((n) => pieces[n] && (pieces[n] as SceneObject).isEnabledInHierarchy);
        print(`[C8] ${id} ${hand} ${r.leave.join("-")} (${row[8]}): start ${fmt(r.ownStart, 2)} aim ${fmt(r.ownAim, 2)} foul ${fmt(r.ownFoul, 2)}; plan ${rec.stand}/${rec.target}; path pieces drawn ${have.length}: ${have.join(", ")}`);
        if (made) {
          check(`${id} MADE: no path`, have.length === 0, have.join(","));
          check(`${id} MADE: no marks`, view.marks.length === 0);
          continue;
        }
        // own straight lines, in the bowler's boards: board at d cm past the foul line
        const lay = r.ownFoul - OFFSET, planLay = rec.stand - OFFSET;
        const lines: { who: string; b0: number; b1: number; rgb: number[] }[] = [
          { who: "Ball Path", b0: lay, b1: r.ownAim, rgb: AMBER }, { who: "Plan Path", b0: planLay, b1: rec.target, rgb: GREEN },
        ];
        const boardAt = (l: { b0: number; b1: number }, d: number): number => l.b0 + ((l.b1 - l.b0) * d) / ARROWS;
        const xAt = (l: { b0: number; b1: number }, d: number): number => ownX(boardAt(l, d), hand);
        /** own end: the deck's end, or where the ball's centre leaves the lane's width */
        const endOf = (l: { b0: number; b1: number }): number => {
          const k = (xAt(l, ARROWS) - xAt(l, 0)) / ARROWS;
          const dOut = k > 0 ? (LANE_W / 2 - xAt(l, 0)) / k : k < 0 ? (-LANE_W / 2 - xAt(l, 0)) / k : Infinity;
          return Math.min(DECK_END, dOut);
        };
        check(`${id} six path pieces drawn`, have.length === 6, String(have.length));
        for (const l of lines) {
          const end = endOf(l);
          const cuts = [0, FAINT_FROM, FAINT_TO, end];
          const cosA = ARROWS / Math.hypot(ARROWS, xAt(l, ARROWS) - xAt(l, 0));
          let lastE: { x1: number; d1: number } | null = null;
          for (let k = 0; k < 3; k++) {
            const o = pieces[l.who + " " + PIECES[k]];
            if (!o || !o.isEnabledInHierarchy) continue;
            const e = ends(o);
            const want = { x0: xAt(l, cuts[k]), d0: cuts[k], x1: xAt(l, cuts[k + 1]), d1: cuts[k + 1] };
            const ok = Math.abs(e.x0 - want.x0) <= 0.3 && Math.abs(e.d0 - want.d0) <= 0.3 && Math.abs(e.x1 - want.x1) <= 0.5 && Math.abs(e.d1 - want.d1) <= 0.5;
            print(`[C8] ${id} ${o.name}: drawn (${fmt(e.x0, 2)}, ${fmt(e.d0, 1)}) -> (${fmt(e.x1, 2)}, ${fmt(e.d1, 1)}) cm; own (${fmt(want.x0, 2)}, ${fmt(want.d0, 1)}) -> (${fmt(want.x1, 2)}, ${fmt(want.d1, 1)}); boards ${fmt(boardAt(l, cuts[k]), 2)} -> ${fmt(boardAt(l, cuts[k + 1]), 2)}; ${fmt(e.wAcross, 2)} cm across; colour ${e.rgb.map((c) => fmt(c, 2)).join(",")}; order ${e.order}`);
            check(`${id} ${o.name} ends = own straight line`, ok);
            check(`${id} ${o.name} one board across the lane`, Math.abs(e.wAcross - BOARD) <= 0.15, fmt(e.wAcross, 3));
            if (lastE) check(`${id} ${o.name} starts where the piece before it ends`, Math.abs(e.x0 - lastE.x1) <= 0.3 && Math.abs(e.d0 - lastE.d1) <= 0.3);
            lastE = e;
            // colours: the ball's path amber, the plan's green; Near and Far the marks' own colours, Mid fainter but above the wood
            const amberish = e.rgb[0] > e.rgb[1];
            check(`${id} ${o.name} ${l.who === "Ball Path" ? "amber" : "green"}`, amberish === (l.who === "Ball Path"), e.rgb.map((c) => fmt(c, 2)).join(","));
            if (k === 1) check(`${id} ${o.name} faint: under the bright colour by >= 0.1, above the wood by >= 0.04`, lum(e.rgb) <= lum(l.rgb) - 0.1 && lum(e.rgb) >= lum(WOOD) + 0.04, fmt(lum(e.rgb), 3));
            else check(`${id} ${o.name} the mark colour`, Math.abs(e.rgb[0] - l.rgb[0]) + Math.abs(e.rgb[1] - l.rgb[1]) + Math.abs(e.rgb[2] - l.rgb[2]) <= 0.03, e.rgb.map((c) => fmt(c, 2)).join(","));
            // drawn over the lane's own marks, under every mark of the reveal
            check(`${id} ${o.name} drawn over the lane's marks and under the reveal's marks`, e.order > laneMarksOrder && view.marks.every((m) => m.rmv.getRenderOrder() > e.order), `${e.order}`);
            check(`${id} ${o.name} fully drawn (scale 1) once the sentence is up`, Math.abs(o.getTransform().getLocalScale().z - 1) <= 1e-3, fmt(o.getTransform().getLocalScale().z, 4));
          }
          check(`${id} ${l.who} reaches its own end (${fmt(end, 0)} cm)`, !!lastE && Math.abs(lastE.d1 - end) <= 0.5, lastE ? fmt(lastE.d1, 1) : "none");
        }
        // drawn in order: the ball's path first, the plan's path after it, both complete by the sentence (0.9 s)
        const on = (n: string): number => (seen[n] ? seen[n].firstOn : NaN);
        print(`[C8] ${id} draw-in: ball path near ${fmt(on("Ball Path Near"), 3)} s, far ${fmt(on("Ball Path Far"), 3)} s; plan path near ${fmt(on("Plan Path Near"), 3)} s, far ${fmt(on("Plan Path Far"), 3)} s`);
        check(`${id} the ball's path starts with the reveal, the plan's path after it`, on("Ball Path Near") < 0.2 && on("Plan Path Near") >= 0.45 - 0.06 && on("Plan Path Near") < 0.65 && on("Plan Path Far") <= 0.9 + 0.1);
        // cause -> effect, own geometry: the ball's line passes every standing pin outside the contact distance, the plan's line inside it
        const ball = lines[0], plan = lines[1];
        const standing = (flow.roll ? flow.roll.standing : []) as number[];
        const pinXY = (p: number): { x: number; d: number } => ({ x: -PIN_LAT[p] * IN, d: HEAD_PIN + PIN_ROW[p] * ROW_DY });
        const perp = (l: { b0: number; b1: number }, p: number): number => {
          const q = pinXY(p);
          const k = (xAt(l, ARROWS) - xAt(l, 0)) / ARROWS;
          return Math.abs(q.x - (xAt(l, 0) + k * q.d)) / Math.sqrt(1 + k * k);
        };
        for (const p of standing) check(`${id} the ball's line misses standing pin ${p} (own contact distance ${fmt(CONTACT_R, 1)} cm)`, perp(ball, p) > CONTACT_R || endOf(ball) < pinXY(p).d, fmt(perp(ball, p), 1));
        for (const p of r.leave) check(`${id} the plan's line touches pin ${p}`, perp(plan, p) <= CONTACT_R, fmt(perp(plan, p), 1));
        const key = standing.length ? standing[0] : r.leave[0];
        print(`[C8] ${id} gap between the two lines: ${fmt(Math.abs(boardAt(ball, 0) - boardAt(plan, 0)), 2)} boards at the foul line, ${fmt(Math.abs(boardAt(ball, ARROWS) - boardAt(plan, ARROWS)), 2)} at the arrows, ${fmt(Math.abs(boardAt(ball, pinXY(key).d) - boardAt(plan, pinXY(key).d)), 2)} at pin ${key}; the ball's line passes pin ${key} at ${fmt(perp(ball, key), 1)} cm, the plan's at ${fmt(perp(plan, key), 1)} cm`);

        // ---- both looks: 28 deg down (the scripted pose) and 20 deg down (near level, after the roll)
        const c = camLocal(h);
        const yaw0 = h.state.yawDeg;
        const byName: { [n: string]: SceneObject } = {};
        for (const v of view.marks) byName[v.mark.name] = v.obj;
        for (const pitch of PITCHES) {
          await h.go(c.x, EYE_CM, c.z, yaw0, pitch, 2);
          await a.frames(2);
          const tag = `${id} pitch ${pitch}`;
          const markR: { n: string; r: Rect4 }[] = view.marks.map((v) => ({ n: v.mark.name, r: floorRect(v.obj) }));
          for (const m of markR) check(`${tag}: ${m.n} inside the frame (margin 0.01)`, inside(m.r, 0.01), rs(m.r));
          const labR: { n: string; r: Rect4 }[] = view.labels.map((l) => ({ n: l.label.name, r: textRect(h, l.text) }));
          for (const l of labR) check(`${tag}: ${l.n} inside the frame (margin 0.01)`, inside(l.r, 0.01), rs(l.r));
          const tR = textRect(h, view.sentence);
          const rackR = localRect(h, ui.rack as SceneObject, -10, -15.6, 10, 9.5);
          const aR = localRect(h, view.againObj, -5.5, -5, 5.5, 5), nR = localRect(h, view.nextObj, -5.5, -5, 5.5, 5);
          check(`${tag}: sentence, rack and buttons inside the frame`, inside(tR, 0.01) && inside(rackR, 0.01) && inside(aR, 0.01) && inside(nR, 0.01), `${rs(tR)} | ${rs(rackR)} | ${rs(aR)} | ${rs(nR)}`);
          const rowR = [tR, rackR, aR, nR];
          check(`${tag}: no mark and no label behind the sentence's row`, markR.every((m) => rowR.every((q) => apart(m.r, q))) && labR.every((l) => rowR.every((q) => apart(l.r, q))));
          check(`${tag}: labels clear of each other`, labR.every((p, i) => labR.every((q, j) => j <= i || apart(p.r, q.r))), labR.map((q) => q.n.replace(" Label", "") + " " + rs(q.r)).join(" | "));
          // no label stands in front of a line: sample both lines every 2 cm, half a board each side, against each label's screen box
          let hits = "";
          for (const l of lines) {
            const end = endOf(l);
            for (let d = 150; d <= Math.min(end, 700); d += 2) {
              for (const side of [-0.5, 0, 0.5]) {
                const s = h.screen(xAt(l, d) + side * BOARD, 0.15, -d);
                for (const q of labR) if (s.depth > 0 && s.u > q.r[0] && s.u < q.r[2] && s.v > q.r[1] && s.v < q.r[3] && hits.indexOf(q.n + "/" + l.who) < 0) hits += ` ${q.n}/${l.who}@${d}`;
              }
            }
          }
          check(`${tag}: no label in front of a line`, hits === "", hits);
          // one frame: the standing pin, the arrows' marks and the marks at the feet
          const pinIn = standing.map((p) => {
            const q = pinXY(p);
            const base = h.screen(q.x, 0, -q.d), top = h.screen(q.x, 15 * IN, -q.d);
            return { p: p, v0: top.v, v1: base.v, inside: base.inside && top.inside };
          });
          const ballEnd = h.screen(xAt(ball, endOf(ball)), 0.15, -endOf(ball)), planEnd = h.screen(xAt(plan, endOf(plan)), 0.15, -endOf(plan));
          const line = `pins ${pinIn.map((q) => `${q.p}: v ${fmt(q.v0, 3)}..${fmt(q.v1, 3)} ${q.inside ? "in" : "OUT"}`).join(", ")}; path ends: ball v ${fmt(ballEnd.v, 3)} ${ballEnd.inside ? "in" : "OUT"}, plan v ${fmt(planEnd.v, 3)} ${planEnd.inside ? "in" : "OUT"}; marks ${markR.map((m) => m.n + " v " + fmt(m.r[1], 3) + ".." + fmt(m.r[3], 3)).join(", ")}; sentence v ${fmt(tR[1], 3)}..${fmt(tR[3], 3)}`;
          print(`[C8] ${tag}: ${line}`);
          if (pitch === -20) {
            check(`${tag}: every standing pin inside the frame, top to base`, pinIn.length > 0 && pinIn.every((q) => q.inside));
            check(`${tag}: both lines' far ends inside the frame`, ballEnd.inside && planEnd.inside);
          }
        }
        // labels: each beside its own mark (same stretch of the lane, 0.3 to 25 cm clear of it across the lane), letters >= 0.6 deg
        await h.go(c.x, EYE_CM, c.z, yaw0, -28, 2);
        await a.frames(2);
        const eyeW = h.camObj.getTransform().getWorldPosition();
        for (const l of view.labels) {
          const mo = byName[l.label.mark];
          const lt = l.obj.getTransform();
          const half = (l.text.localAabbMax().x - l.text.localAabbMin().x) / 2, hgt = l.text.localAabbMax().y - l.text.localAabbMin().y;
          const lx = lt.getLocalPosition().x, ld = -lt.getLocalPosition().z;
          const rmv = mo.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
          const ms = mo.getTransform().getLocalScale(), mp = mo.getTransform().getLocalPosition();
          const m0 = mp.x + rmv.mesh.aabbMin.x * ms.x, m1 = mp.x + rmv.mesh.aabbMax.x * ms.x;
          const dNear = -(mp.z + rmv.mesh.aabbMax.z * ms.z), dFar = -(mp.z + rmv.mesh.aabbMin.z * ms.z);
          const gap = Math.max(lx - half - m1, m0 - (lx + half));
          const deg = (Math.atan2(hgt, lt.getWorldPosition().sub(eyeW).length) * 180) / Math.PI;
          print(`[C8] ${id} label "${l.text.text}" (${l.label.name}): x ${fmt(lx, 2)} cm, ${fmt(ld, 1)} cm past the line, letters ${fmt(2 * half, 2)} x ${fmt(hgt, 2)} cm = ${fmt(deg, 2)} deg; its mark x ${fmt(m0, 2)}..${fmt(m1, 2)}, ${fmt(dNear, 1)}..${fmt(dFar, 1)} cm past the line; clear of it by ${fmt(gap, 2)} cm`);
          check(`${id} ${l.label.name} beside its mark: 0.3 to 25 cm clear of it, level with it`, gap >= 0.3 && gap <= 25 && ld >= dNear - 4 && ld <= dFar + 1, `${fmt(gap, 2)} cm, ${fmt(ld, 1)} vs ${fmt(dNear, 1)}..${fmt(dFar, 1)}`);
          check(`${id} ${l.label.name} letters >= 0.6 deg tall`, deg >= 0.6, fmt(deg, 2));
        }
        // the lane's own dots row stays uncovered: no mark of the reveal within 1 cm of it along the lane
        for (const v of view.marks) {
          if (v.mark.kind === "dot" || v.mark.kind === "ring") continue;
          const ms = v.obj.getTransform().getLocalScale(), mp = v.obj.getTransform().getLocalPosition();
          const dNear = -(mp.z + v.rmv.mesh.aabbMax.z * ms.z), dFar = -(mp.z + v.rmv.mesh.aabbMin.z * ms.z);
          check(`${id} ${v.mark.name} off the lane's dots row by >= 1 cm`, dFar <= DOTS - DOT_R - 1 || dNear >= DOTS + DOT_R + 1, `${fmt(dNear, 1)}..${fmt(dFar, 1)}`);
        }
      }
      // Again clears the lines with the rest
      await driveCase(a, "C219");
      h.main.again();
      await a.frames(3);
      const left = ["Ball Path", "Plan Path"].reduce((n, who) => n + PIECES.filter((pc) => child(who + " " + pc) !== null).length, 0);
      check("Again: no path piece left", left === 0 && view.marks.length === 0 && flow.state.phase === "CHOOSING", String(left));
      print(`[C8] audited ${a.stats.frames} frames; allow-list failures before the reveal ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C8] FAIL ${f}`);
      print(`[C8] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}
