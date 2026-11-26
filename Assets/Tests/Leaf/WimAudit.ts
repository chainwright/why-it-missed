// Shared by c1 and c2 (preview only). The test's OWN formulas (the brief's
// literal numbers, not LaneLayout / WimFlow), a per-frame driver that reads
// the Lens's state on every one of its updates, and the "nothing of the
// system is drawn" audit: every enabled visual under the Lane and UI roots
// must be exactly the allow-list.

import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { ARROWS_CM, BOARD_CM, Head, LANE_W_CM } from "./WimProbe";
import { WimUI } from "../../Scripts/UI/WimUI";
import { LaneBuilder } from "../../Scripts/Lane/LaneBuilder";

export type HandK = "R" | "L";

/** Own: float board under lane-local x for a hand. */
export function ownBoard(x: number, hand: HandK): number {
  return hand === "L" ? (x + LANE_W_CM / 2) / BOARD_CM + 0.5 : (LANE_W_CM / 2 - x) / BOARD_CM + 0.5;
}

/** Own: lane-local x of board b's centre for a hand. */
export function ownX(b: number, hand: HandK): number {
  return hand === "L" ? -LANE_W_CM / 2 + (b - 0.5) * BOARD_CM : LANE_W_CM / 2 - (b - 0.5) * BOARD_CM;
}

/** Own: the readout text for a board ("31", "29.5"). */
export function ownReadout(b: number): string {
  const r = Math.round(b * 2) / 2;
  return r % 1 === 0 ? String(r) : r.toFixed(1);
}

/** Own: leave name. */
export function ownName(leave: number[]): string {
  const l = leave.slice().sort((a, b) => a - b);
  return l.length === 1 ? l[0] + " pin" : l.join("-");
}

/** Own: the camera's lane-local position, read from the camera and the Lane root. */
export function camLocal(h: Head): vec3 {
  return h.camObj.getTransform().getWorldPosition().sub(h.laneOrigin());
}

/** Own: board where the camera's floor-projected heading crosses the arrows; NaN if never. */
export function ownAim(h: Head, hand: HandK): number {
  const p = camLocal(h);
  const f = h.camObj.getTransform().getWorldRotation().multiplyVec3(new vec3(0, 0, -1));
  if (!(f.z < -1e-9)) return NaN;
  const t = (-ARROWS_CM - p.z) / f.z;
  if (!(t > 0)) return NaN;
  return ownBoard(p.x + t * f.x, hand);
}

export const LANE_PARTS = ["Gutters", "Wood", "Pine", "BoardLines", "FoulLine", "Marks"];
// Session 11: the stand-in centre around the lane (scenery under Lane/Centre). The test's own list of its
// twenty parts, by name: a part that is not here, or one that is missing, fails every audited frame.
export const CENTRE_PARTS = [
  "Maple", "Foul", "Pine", "Gutter", "Pins", "Grey top", "Grey front", "Grey side", "Ball A", "Ball B",
  "Mask top", "Mask front", "Mask side", "Trim side", "Trim front", "Pit", "Carpet", "Settee top", "Settee front", "Settee side",
];

function pathOf(o: SceneObject, root: SceneObject): string {
  const names: string[] = [];
  let c: SceneObject | null = o;
  while (c && c !== root) {
    names.unshift(c.name);
    c = c.getParent();
  }
  return root.name + "/" + names.join("/");
}

const VISUAL_TYPES = ["Component.RenderMeshVisual", "Component.Text", "Component.Image", "Component.Text3D", "Component.MaterialMeshVisual"];

/** Every enabled visual (object enabled in hierarchy, component enabled) under a root, as "Root/a/b". */
export function enabledVisuals(root: SceneObject): string[] {
  const out: string[] = [];
  const walk = (o: SceneObject): void => {
    if (!o.enabled) return;
    // one entry per visual component (a RenderMeshVisual also matches its base types: count it once)
    const seen: any[] = [];
    for (const t of VISUAL_TYPES) {
      const cs = o.getComponents(t as any) as any[];
      for (const c of cs) {
        if (c && c.enabled && seen.indexOf(c) < 0) {
          seen.push(c);
          out.push(pathOf(o, root));
        }
      }
    }
    for (let i = 0; i < o.getChildrenCount(); i++) walk(o.getChild(i));
  };
  walk(root);
  return out.sort();
}

/**
 * The allow-list for a frame (session 6: + the ball while it rolls). Session 9: `hint` = the two-line hint
 * under the rack, allowed (and required) only while the bowler is choosing; the old one-time stand-in label
 * is gone from the rack (its line is on the Setup panel).
 */
export function allowList(leave: number[], readout: boolean, hint: boolean, ball: boolean = false): string[] {
  const a: string[] = [];
  if (ball) a.push("Lane/Ball");
  for (const p of LANE_PARTS) a.push("Lane/" + p);
  for (const p of CENTRE_PARTS) a.push("Lane/Centre/" + p);
  for (const p of leave) a.push("Lane/Pins/Pin " + p);
  for (let p = 1; p <= 10; p++) a.push("UI/Leave Rack/Rack Dot " + p);
  a.push("UI/Leave Rack/Leave Name");
  if (hint) a.push("UI/Leave Rack/Choose Hint");
  if (readout) a.push("UI/Board Readout");
  a.push("UI/Corner Tag");
  return a.sort();
}

/** Pins whose rack dot is lit, read from the dot's material colour (bright = lit). */
export function rackLitByColour(ui: WimUI): number[] {
  const out: number[] = [];
  const rack = ui.rack as SceneObject;
  for (let i = 0; i < rack.getChildrenCount(); i++) {
    const o = rack.getChild(i);
    if (o.name.indexOf("Rack Dot ") !== 0) continue;
    const r = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const c = r.mainMaterial.mainPass.baseColor as vec4;
    if (c.r > 0.8) out.push(parseInt(o.name.substring(9), 10));
  }
  return out.sort((a, b) => a - b);
}

/** Pins visible on the deck. */
export function deckPins(): number[] {
  const out: number[] = [];
  const lb = LaneBuilder.instance as LaneBuilder;
  for (let p = 1; p <= 10; p++) if (lb.isPinVisible(p)) out.push(p);
  return out;
}

export interface AuditStats {
  frames: number;
  failures: string[];
}

/**
 * Drives frames one Lens update at a time and audits each. `expectReadout`
 * returns whether the readout should be visible this frame (own rule);
 * extra per-frame checks go in `each`.
 */
export class FrameAudit {
  readonly h: Head;
  readonly ui: WimUI;
  readonly laneRoot: SceneObject;
  readonly uiRoot: SceneObject;
  stats: AuditStats = { frames: 0, failures: [] };
  /** session 6: frames seen in REVEAL (not allow-listed: the reveal is checked by c4 itself) */
  revealFrames = 0;
  /** session 7: frames seen on the round card (not allow-listed here: c5 checks what is drawn itself) */
  cardFrames = 0;
  /** session 8: frames seen in SETUP (not allow-listed here: c6 checks what is drawn itself) */
  setupFrames = 0;
  each: (() => void) | null = null;

  constructor(h: Head) {
    this.h = h;
    this.ui = WimUI.instance as WimUI;
    this.laneRoot = h.main.laneRoot;
    this.uiRoot = this.ui.getSceneObject();
  }

  fail(msg: string): void {
    if (this.stats.failures.length < 30) this.stats.failures.push(msg);
  }

  /** Own rule for the readout this frame. */
  readoutExpected(): boolean {
    const p = camLocal(this.h);
    return this.h.main.flow.state.phase === "CHOOSING" && Math.abs(p.x) <= LANE_W_CM / 2 && p.z >= 0;
  }

  /** Audit the current frame. */
  audit(): void {
    this.stats.frames++;
    const f = this.h.main.flow.state;
    if (f.phase === "REVEAL") {
      this.revealFrames++;
      if (this.each) this.each();
      return;
    }
    if (f.phase === "ROUND_CARD") {
      this.cardFrames++;
      if (this.each) this.each();
      return;
    }
    if (f.phase === "SETUP") {
      // session 8: Setup is checked by c6 itself (what is drawn, where)
      this.setupFrames++;
      if (this.each) this.each();
      return;
    }
    const lb = LaneBuilder.instance as LaneBuilder;
    const ballOn = f.phase === "ROLLING" && lb.ball !== null && lb.ball.enabled;
    const want = allowList(f.leave, this.readoutExpected(), f.phase === "CHOOSING", ballOn).join(",");
    const got = enabledVisuals(this.laneRoot).concat(enabledVisuals(this.uiRoot)).sort().join(",");
    if (want !== got) this.fail(`frame ${this.h.state.frame}: visuals [${got}] != allow-list [${want}]`);
    if (this.each) this.each();
  }

  /** Wait for exactly one more Lens update (WhyItMissedMain frame counter), auditing it. */
  async frame(): Promise<void> {
    const n = this.h.state.frame;
    for (let i = 0; i < 20 && this.h.state.frame === n; i++) await nextFrame();
    this.audit();
  }

  async frames(k: number): Promise<void> {
    for (let i = 0; i < k; i++) await this.frame();
  }

  /** Run frames until Lens time has advanced `secs` from now. */
  async hold(secs: number): Promise<void> {
    const t0 = this.h.state.time;
    while (this.h.state.time - t0 < secs) await this.frame();
  }
}
