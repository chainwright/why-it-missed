// Shared helpers for the day-1 LEAF scenarios (preview only).
//
// How a scenario drives the head: it switches the camera's DeviceTracking
// component OFF for the scenario, sets the camera's world pose directly
// (lane-local position + yaw/pitch, converted with the Lane root's world
// position), and switches tracking back ON at the end. This is a stand-in for
// the preview's WASD/mouse: it proves the chain pose -> lane placement ->
// WhyItMissedMain.state, not a person's keyboard. The preview has no tracking
// noise, so precision here says nothing about a device.
//
// Expected boards are computed here from the brief's literal numbers
// (41.5 in lane, 39 boards, arrows 15 ft), NOT from LaneLayout, so the check
// is not the Lens grading itself.

import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { WhyItMissedMain } from "../../Scripts/WhyItMissedMain";
import type { WimState } from "../../Scripts/Lane/LaneState";

export const LANE_W_CM = 41.5 * 2.54; // 105.41
export const BOARD_CM = LANE_W_CM / 39;
export const ARROWS_CM = 15 * 12 * 2.54; // 457.2 past the foul line
export const DOTS_ROW_CM = 7 * 12 * 2.54; // 213.36
export const HEAD_PIN_CM = 60 * 12 * 2.54; // 1828.8
export const PIN_H_CM = 15 * 2.54; // 38.1
export const EYE_CM = 150; // measured preview eye height (session 4)

/** Lane-local x of board b's centre, right-hander (board 1 at the right gutter, +x). */
export function xOfBoard(b: number): number {
  return LANE_W_CM / 2 - (b - 0.5) * BOARD_CM;
}

/** Yaw (deg, + = right) that points the floor-projected heading from (xs, zs) at board t on the arrows. */
export function yawToBoardAtArrows(xs: number, zs: number, t: number): number {
  const dx = xOfBoard(t) - xs;
  const dz = zs + ARROWS_CM; // distance along the lane to the arrows
  return (Math.atan2(dx, dz) * 180) / Math.PI;
}

export function fmt(n: number, d: number = 4): string {
  return isFinite(n) ? n.toFixed(d) : String(n);
}

/**
 * Session 9: LEAF's own overlay (the green "[0.000s]RUNS: ..." line and the dark strip behind it, drawn by a
 * camera object "LeafDebugUICamera" that Leaf.lspkg/Utils/common/Logger.ts creates at the scene's root). It is
 * the test runner's, not the Lens's. The stills scenarios switch it off while they hold a view for a capture
 * and back on when they end. Returns how many overlay objects were switched.
 */
export function leafBanner(on: boolean): number {
  let n = 0;
  for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
    const o = global.scene.getRootObject(i);
    if (o.name === "LeafDebugUICamera") {
      o.enabled = on;
      n++;
    }
  }
  return n;
}

export class Head {
  readonly main: WhyItMissedMain;
  readonly camObj: SceneObject;
  readonly cam: Camera;
  private tracking: DeviceTracking | null;
  private wasEnabled = true;

  private constructor(main: WhyItMissedMain) {
    this.main = main;
    this.camObj = main.cameraObject;
    this.cam = this.camObj.getComponent("Component.Camera") as Camera;
    this.tracking = this.camObj.getComponent("Component.DeviceTracking") as DeviceTracking;
  }

  /** Wait until the Lens has placed the lane, then freeze tracking. */
  static async take(): Promise<Head> {
    for (let i = 0; i < 300; i++) {
      const m = WhyItMissedMain.instance;
      if (m && m.state.placed) {
        const h = new Head(m);
        h.freeze();
        await nextFrame();
        return h;
      }
      await nextFrame();
    }
    throw new Error("WhyItMissedMain never placed the lane (300 frames)");
  }

  private freeze(): void {
    if (this.tracking) {
      this.wasEnabled = this.tracking.enabled;
      this.tracking.enabled = false;
    }
  }

  release(): void {
    if (this.tracking) this.tracking.enabled = this.wasEnabled;
  }

  /** Does the camera have a DeviceTracking component at all? */
  hasTracking(): boolean {
    return this.tracking !== null;
  }

  /**
   * Session 9: hand the head back to the preview's own tracking (true: a person's keyboard and mouse
   * move it) or take it again (false: the scenario sets the pose). The Lens words its corner tag by this.
   */
  tracked(on: boolean): void {
    if (this.tracking) this.tracking.enabled = on;
  }

  get state(): WimState {
    return this.main.state;
  }

  laneOrigin(): vec3 {
    return this.main.laneRoot.getTransform().getWorldPosition();
  }

  /** World point of a lane-local point. */
  world(x: number, y: number, z: number): vec3 {
    const o = this.laneOrigin();
    return new vec3(o.x + x, o.y + y, o.z + z);
  }

  /** Put the head at lane-local (x, y, z) facing yaw/pitch degrees (+yaw right, +pitch up). */
  set(x: number, y: number, z: number, yawDeg: number, pitchDeg: number): void {
    const t = this.camObj.getTransform();
    t.setWorldPosition(this.world(x, y, z));
    const qYaw = quat.angleAxis((-yawDeg * Math.PI) / 180, vec3.up());
    const qPitch = quat.angleAxis((pitchDeg * Math.PI) / 180, vec3.right());
    t.setWorldRotation(qYaw.multiply(qPitch));
  }

  /** Set the pose, then wait n frames so WhyItMissedMain's UpdateEvent has read it. */
  async go(x: number, y: number, z: number, yawDeg: number, pitchDeg: number, frames: number = 2): Promise<void> {
    this.set(x, y, z, yawDeg, pitchDeg);
    for (let i = 0; i < frames; i++) await nextFrame();
  }

  /** Normalized screen point (0..1, top-left origin) of a lane-local point, and whether it is in front and inside. */
  screen(x: number, y: number, z: number): { u: number; v: number; inside: boolean; depth: number; inRange: boolean } {
    const w = this.world(x, y, z);
    const p = this.cam.worldSpaceToScreenSpace(w);
    // in front of the camera?
    const ct = this.camObj.getTransform();
    const fwd = ct.getWorldRotation().multiplyVec3(new vec3(0, 0, -1));
    const rel = w.sub(ct.getWorldPosition());
    const depth = rel.dot(fwd);
    const front = depth > 0;
    // inRange: between the camera's near and far planes (not clipped)
    return { u: p.x, v: p.y, inside: front && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1, depth: depth, inRange: depth >= this.cam.near && depth <= this.cam.far };
  }
}
