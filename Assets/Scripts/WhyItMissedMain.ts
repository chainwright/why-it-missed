// Main component. Places the lane under the user at Lens start and, every
// frame, reads the camera's world position and heading into a plain state
// object (Lane/LaneState.ts) for LEAF and later steps. Draws nothing.
//
// Placement: at the first frame the camera pose is known, the "Lane" root is
// moved so the camera stands START_BEHIND_FOUL_CM behind the foul line, over
// the lane's centre line (board 20), and the lane surface is
// PREVIEW_EYE_HEIGHT_CM below the camera. The root is never rotated; the lane
// runs toward world -Z (the direction a camera with identity rotation faces).

import { emptyState, updateState } from "./Lane/LaneState";
import type { WimState } from "./Lane/LaneState";
import type { Hand } from "./Lane/LaneLayout";

export const START_BEHIND_FOUL_CM = 430;
// Eye height above the floor in the preview. Day-1 unknown: replaced by the
// value measured in the preview (devpost/BUILD_LOG.md, "Day-1 unknowns").
export const PREVIEW_EYE_HEIGHT_CM = 160;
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

  /** Switch hands (board numbering only; the lane itself does not move). */
  setHand(hand: Hand): void {
    this.state.hand = hand;
  }

  /** Re-place the lane under the camera now (e.g. after the preview camera moved). */
  placeLaneUnderCamera(): void {
    if (!this.camT || !this.laneT) return;
    const c = this.camT.getWorldPosition();
    this.laneT.setWorldRotation(quat.quatIdentity());
    this.laneT.setWorldPosition(new vec3(c.x, c.y - PREVIEW_EYE_HEIGHT_CM, c.z - START_BEHIND_FOUL_CM));
    this.state.placed = true;
    console.log(`[WhyItMissedMain] lane placed: camera world (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}), ` +
      `lane origin (${c.x.toFixed(1)}, ${(c.y - PREVIEW_EYE_HEIGHT_CM).toFixed(1)}, ${(c.z - START_BEHIND_FOUL_CM).toFixed(1)})`);
  }

  private onUpdate(): void {
    if (!this.camT || !this.laneT) return;
    if (!this.state.placed) this.placeLaneUnderCamera();
    const c = this.camT.getWorldPosition();
    const o = this.laneT.getWorldPosition(); // lane root: translation only
    const view = this.camT.getWorldRotation().multiplyVec3(new vec3(0, 0, -1));
    updateState(this.state, { x: c.x - o.x, y: c.y - o.y, z: c.z - o.z }, { x: view.x, y: view.y, z: view.z }, getTime());
  }
}
