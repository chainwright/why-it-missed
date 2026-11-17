// Main component. Places the lane under the user at Lens start and, every
// frame, reads the camera's world position and heading into a plain state
// object (Lane/LaneState.ts) for LEAF and later steps, feeds the flow
// (Flow/WimFlow.ts: CHOOSING -> LOCKED, dwell lock), shows the leave's pins
// on the deck, and drives the UI root (UI/WimUI.ts: rack, readout, labels,
// tick). The flow's state object is `flow.state` (phase, hand, leave,
// leaveName, round, leaveIndex, start, aim, ...); the live measurements are
// `state` (boardUnderFoot, aimBoardAtArrows, camLocal, yawDeg, time).
//
// Placement: at the first update the "Lane" root is moved so the camera
// stands START_BEHIND_FOUL_CM behind the foul line, over the lane's centre
// line (board 20), and the lane surface lies on the preview floor
// (world y = PREVIEW_FLOOR_Y_CM), whatever height the camera starts at. The
// root is never rotated; the lane runs toward world -Z (the direction a
// camera with identity rotation faces).

import { emptyState, updateState } from "./Lane/LaneState";
import type { WimState } from "./Lane/LaneState";
import type { Hand } from "./Lane/LaneLayout";
import { WimFlow } from "./Flow/WimFlow";
import { LaneBuilder } from "./Lane/LaneBuilder";
import { WimUI } from "./UI/WimUI";

export const START_BEHIND_FOUL_CM = 430;
// Eye height above the floor in the preview, MEASURED 17 Nov 2026 (session 4):
// the SPECS 27 Interactive preview ("Plane") resets the camera to world
// (0, 0, 0); looking straight down, its 100 cm floor grid measured 400.0 px
// per cell from y = 0 and 299.75 px from y = 50, so the floor is
// 50 / (400.0 / 299.75 - 1) = 149.5 cm below the reset pose (rounded to 150).
// Was a 160 cm placeholder. See devpost/BUILD_LOG.md "Day-1 unknowns".
export const PREVIEW_EYE_HEIGHT_CM = 150;
/** World y of the preview floor (the reset pose is the world origin). */
export const PREVIEW_FLOOR_Y_CM = -PREVIEW_EYE_HEIGHT_CM;
export const DEFAULT_HAND: Hand = "R";

@component
export class WhyItMissedMain extends BaseScriptComponent {
  @input
  @hint("The scene's camera object (Camera Object)")
  cameraObject: SceneObject;

  @input
  @hint("The Lane root (has LaneBuilder)")
  laneRoot: SceneObject;

  static instance: WhyItMissedMain | null = null;

  /** Read this, do not replace it: LEAF and later steps hold a reference. */
  readonly state: WimState = emptyState(DEFAULT_HAND);
  /** The flow (phase, leave, round, measured start/aim). Read flow.state; do not replace it. */
  readonly flow: WimFlow = new WimFlow(DEFAULT_HAND);
  /** The one-time stand-in label shows until the first leave is moved on from (nextLeave). */
  showStandInLabel = true;
  /** pins currently shown on the deck, sorted key ("6-10"); "" before the first frame */
  pinsShown = "";

  private camT: Transform | null = null;
  private laneT: Transform | null = null;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    if (!this.cameraObject || !this.laneRoot) {
      console.error("[WhyItMissedMain] cameraObject or laneRoot not assigned");
      return;
    }
    WhyItMissedMain.instance = this;
    this.camT = this.cameraObject.getTransform();
    this.laneT = this.laneRoot.getTransform();
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  /** Switch hands: board numbering and the mirrored leave (the lane itself does not move). */
  setHand(hand: Hand): void {
    this.flow.setHand(hand);
    this.state.hand = hand;
  }

  /** Hook for the "Next leave" button (later session). */
  nextLeave(): void {
    this.showStandInLabel = false;
    this.flow.nextLeave();
  }

  /** Re-place the lane under the camera now (e.g. after the preview camera moved). */
  placeLaneUnderCamera(): void {
    if (!this.camT || !this.laneT) return;
    const c = this.camT.getWorldPosition();
    this.laneT.setWorldRotation(quat.quatIdentity());
    this.laneT.setWorldPosition(new vec3(c.x, PREVIEW_FLOOR_Y_CM, c.z - START_BEHIND_FOUL_CM));
    this.state.placed = true;
    console.log(`[WhyItMissedMain] lane placed: camera world (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}), ` +
      `lane origin (${c.x.toFixed(1)}, ${PREVIEW_FLOOR_Y_CM.toFixed(1)}, ${(c.z - START_BEHIND_FOUL_CM).toFixed(1)})`);
  }

  private onUpdate(): void {
    if (!this.camT || !this.laneT) return;
    if (!this.state.placed) this.placeLaneUnderCamera();
    const c = this.camT.getWorldPosition();
    const o = this.laneT.getWorldPosition(); // lane root: translation only
    const view = this.camT.getWorldRotation().multiplyVec3(new vec3(0, 0, -1));
    this.state.hand = this.flow.state.hand; // a plant may have switched hands
    updateState(this.state, { x: c.x - o.x, y: c.y - o.y, z: c.z - o.z }, { x: view.x, y: view.y, z: view.z }, getTime());
    const step = this.flow.update(this.state);
    const f = this.flow.state;

    // the deck shows exactly the leave
    const key = f.leave.join("-");
    const lane = LaneBuilder.instance;
    if (lane && lane.isBuilt() && this.pinsShown !== key) {
      lane.showPins(f.leave);
      this.pinsShown = key;
    }
    const ui = WimUI.instance;
    if (ui && ui.isBuilt()) {
      if (step.leaveChanged || ui.litPins().join("-") !== key) ui.setLeave(f.leave, f.leaveName);
      if (step.justLocked) {
        ui.playTick({ x: this.state.camLocal.x, y: 0, z: this.state.camLocal.z });
        // log only (nothing is drawn at the lock)
        console.log(`[WhyItMissedMain] LOCKED t ${f.lockTime.toFixed(3)} start ${f.start.toFixed(3)} aim ${f.aim.toFixed(3)} (${f.hand}, ${f.leaveName})`);
      }
      ui.render(this.state.camLocal, this.state.yawDeg, f.hand, f.readout, this.showStandInLabel, o, this.camT);
    }
  }
}
