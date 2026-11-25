// The Setup panel, drawn: three rows (hand, ball offset, my walk), the Start
// button and the system in two lines. Built once by WimUI under the UI root
// (whose local frame is the lane-local frame); shown while the flow is in
// SETUP, placed and worded by WhyItMissedMain. Every number comes from
// Setup/SetupLayout.ts (plain, node-tested).
//
// Light text on the additive display; no depth test; draw order by hand.

import {
  HAND_LEFT_TEXT, HAND_RIGHT_TEXT, SETUP_CAP_CM, SETUP_HAND_LABEL, SETUP_MINUS_LABEL, SETUP_NOTE_1, SETUP_NOTE_2, SETUP_NOTE_CAP_CM,
  SETUP_OFFSET_LABEL, SETUP_OFFSET_MINUS_NAME, SETUP_OFFSET_PLUS_NAME, SETUP_PLUS_LABEL, SETUP_ROOT_NAME, SETUP_START_LABEL,
  SETUP_START_NAME, SETUP_SWITCH_LABEL, SETUP_SWITCH_NAME, SETUP_WALK_LABEL, SETUP_WALK_LEFT_LABEL, SETUP_WALK_LEFT_NAME,
  SETUP_WALK_RIGHT_LABEL, SETUP_WALK_RIGHT_NAME, labelBox, leftButtonBox, noteBox, rightButtonBox, startBox, valueBox,
} from "./SetupLayout";
import type { Box, SetupPose } from "./SetupLayout";
import { makeWimButton } from "../UI/WimButton";
import type { WimButton } from "../UI/WimButton";

const TEXT_RGBA = [0.95, 0.95, 0.9, 1];
// the second line is quieter than the first, but still light: over the wood a 0.62 grey did not read (first Setup still)
const DIM_RGBA = [0.8, 0.8, 0.77, 1];
const ORDER_SETUP = 23;
const ORDER_SETUP_BUTTON_TEXT = 25;

export interface SetupActions {
  onHand: () => void;
  onOffset: (dir: number) => void;
  onWalk: (dirLeft: number) => void;
  onStart: () => void;
}

export class SetupView {
  readonly root: SceneObject;
  readonly labels: Text[] = [];
  /** value cells: hand, offset, walk */
  readonly values: Text[] = [];
  readonly notes: Text[] = [];
  readonly buttons: { [name: string]: WimButton } = {};
  /** presses seen per button name (for LEAF) */
  readonly presses: { [name: string]: number } = {};
  pose: SetupPose | null = null;
  actions: SetupActions | null = null;
  placements = 0;
  private wanted = true;
  private ready = 0;
  private textSizePerCm: number;
  private base: Material;

  constructor(uiRoot: SceneObject, base: Material, textSizePerCm: number) {
    this.textSizePerCm = textSizePerCm;
    this.base = base;
    this.root = global.scene.createSceneObject(SETUP_ROOT_NAME);
    this.root.setParent(uiRoot);
    const labelTexts = [SETUP_HAND_LABEL, SETUP_OFFSET_LABEL, SETUP_WALK_LABEL];
    const rowNames = ["Hand", "Offset", "Walk"];
    for (let i = 0; i < 3; i++) {
      this.labels.push(this.makeText("Setup " + rowNames[i] + " Label", labelBox(i), SETUP_CAP_CM, TEXT_RGBA, HorizontalAlignment.Left, false, labelTexts[i]));
      this.values.push(this.makeText("Setup " + rowNames[i] + " Value", valueBox(i), SETUP_CAP_CM, TEXT_RGBA, HorizontalAlignment.Center, false, ""));
    }
    this.notes.push(this.makeText("Setup Note 1", noteBox(0), SETUP_NOTE_CAP_CM, TEXT_RGBA, HorizontalAlignment.Left, true, SETUP_NOTE_1));
    this.notes.push(this.makeText("Setup Note 2", noteBox(1), SETUP_NOTE_CAP_CM, DIM_RGBA, HorizontalAlignment.Left, true, SETUP_NOTE_2));
    this.addButton(SETUP_SWITCH_NAME, SETUP_SWITCH_LABEL, rightButtonBox(0), () => this.actions && this.actions.onHand());
    this.addButton(SETUP_OFFSET_MINUS_NAME, SETUP_MINUS_LABEL, leftButtonBox(1), () => this.actions && this.actions.onOffset(-1));
    this.addButton(SETUP_OFFSET_PLUS_NAME, SETUP_PLUS_LABEL, rightButtonBox(1), () => this.actions && this.actions.onOffset(1));
    this.addButton(SETUP_WALK_LEFT_NAME, SETUP_WALK_LEFT_LABEL, leftButtonBox(2), () => this.actions && this.actions.onWalk(1));
    this.addButton(SETUP_WALK_RIGHT_NAME, SETUP_WALK_RIGHT_LABEL, rightButtonBox(2), () => this.actions && this.actions.onWalk(-1));
    this.addButton(SETUP_START_NAME, SETUP_START_LABEL, startBox(), () => this.actions && this.actions.onStart());
  }

  /** Show or hide the panel. It stays enabled until every UI Kit button has initialised (they initialise enabled). */
  setShown(on: boolean): void {
    this.wanted = on;
    if (this.ready >= 6 || on) {
      if (this.root.enabled !== on) this.root.enabled = on;
    }
  }

  isUp(): boolean {
    return this.wanted && this.root.enabled;
  }

  /** Place the panel (lane-local pose), facing the eye it was placed from. */
  place(pose: SetupPose): void {
    this.pose = pose;
    this.placements++;
    const t = this.root.getTransform();
    t.setLocalPosition(new vec3(pose.top.x, pose.top.y, pose.top.z));
    const toEye = new vec3(pose.eye.x - pose.centre.x, pose.eye.y - pose.centre.y, pose.eye.z - pose.centre.z).normalize();
    t.setLocalRotation(quat.lookAt(toEye, vec3.up()));
  }

  /** Word the three values. */
  setValues(handRight: boolean, offset: string, walk: string): void {
    const h = handRight ? HAND_RIGHT_TEXT : HAND_LEFT_TEXT;
    if (this.values[0].text !== h) this.values[0].text = h;
    if (this.values[1].text !== offset) this.values[1].text = offset;
    if (this.values[2].text !== walk) this.values[2].text = walk;
  }

  private addButton(name: string, label: string, box: Box, act: () => void): void {
    this.presses[name] = 0;
    const b = makeWimButton(this.root, name, label, box.w, box.h, this.textSizePerCm, ORDER_SETUP_BUTTON_TEXT, this.base, () => {
      this.presses[name]++;
      act();
    }, () => {
      this.ready++;
      if (this.ready >= 6 && !this.wanted) this.root.enabled = false;
    });
    b.obj.getTransform().setLocalPosition(new vec3(box.x, box.y, 0));
    this.buttons[name] = b;
  }

  private makeText(name: string, box: Box, capCm: number, rgba: number[], h: HorizontalAlignment, wrap: boolean, text: string): Text {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.root);
    o.getTransform().setLocalPosition(new vec3(box.x, box.y, 0));
    const t = o.createComponent("Component.Text") as Text;
    t.size = capCm * this.textSizePerCm;
    t.textFill.color = new vec4(rgba[0], rgba[1], rgba[2], rgba[3]);
    t.depthTest = false;
    t.horizontalAlignment = h;
    t.verticalAlignment = wrap ? VerticalAlignment.Top : VerticalAlignment.Center;
    t.horizontalOverflow = wrap ? HorizontalOverflow.Wrap : HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.layoutRect = Rect.create(-box.w / 2, box.w / 2, -box.h / 2, box.h / 2);
    t.text = text;
    t.setRenderOrder(ORDER_SETUP);
    return t;
  }
}
