// The round card, drawn: a small table of plain counts in the sentence's
// place after a round's sixth reveal. Built once by WimUI under the UI root
// (whose local frame is the lane-local frame); shown and hidden by
// WhyItMissedMain. Words and places come from RoundCardLayout (plain,
// node-tested). One Text per cell, so rows line up by position, not by line
// breaks. The one button beside it is the reveal's own "next" button
// (RevealView.showNextAlone), relabelled by the flow.
//
// Light text on the additive display; no depth test; draw order by hand.

import { CARD_CAP_CM, CARD_CAPTION_CAP_CM, CARD_CAPTION_RISE_CM, CARD_COL_W_CM, CARD_LABEL_W_CM, CARD_ROWS, CARD_ROW_CM } from "./RoundCardLayout";
import type { CardPose, CardTable } from "./RoundCardLayout";
import type { V3 } from "../Lane/LaneLayout";

const TEXT_RGBA = [0.95, 0.95, 0.9, 1];
// 0.8 (was 0.62): the quieter cells ("Round 1", "Misses by cause") read weakly over the wood (day-7 still 07, judge round 2)
export const DIM_RGBA = [0.8, 0.8, 0.77, 1];
const ORDER_CARD = 23;
/** the most round columns the card can show */
export const CARD_MAX_COLS = 2;
export const CARD_ROOT_NAME = "Round Card";

export class RoundCardView {
  readonly root: SceneObject;
  /** label cell per row, and [column][row] value cells */
  readonly labels: Text[] = [];
  readonly cols: Text[][] = [];
  /** the one line above the table for a scripted round (session 9); not drawn when its text is "" */
  readonly caption: Text;
  /** what is on show (null = hidden) */
  table: CardTable | null = null;
  pose: CardPose | null = null;
  private textSizePerCm: number;

  constructor(uiRoot: SceneObject, textSizePerCm: number) {
    this.textSizePerCm = textSizePerCm;
    this.root = global.scene.createSceneObject(CARD_ROOT_NAME);
    this.root.setParent(uiRoot);
    for (let i = 0; i < CARD_ROWS.length; i++) {
      const d = CARD_ROWS[i];
      const dim = d.key === "sub" || d.key === "header";
      this.labels.push(this.makeCell("Card " + d.key + " label", CARD_LABEL_W_CM, dim));
    }
    for (let c = 0; c < CARD_MAX_COLS; c++) {
      const col: Text[] = [];
      for (let i = 0; i < CARD_ROWS.length; i++) {
        const d = CARD_ROWS[i];
        col.push(this.makeCell("Card " + d.key + " r" + (c + 1), CARD_COL_W_CM, d.key === "header"));
      }
      this.cols.push(col);
    }
    this.caption = this.makeCell("Card caption", 60, false, CARD_CAPTION_CAP_CM);
    this.root.enabled = false;
  }

  /** Show `table` at `pose`, facing an eye at lane-local `eye`. */
  show(table: CardTable, pose: CardPose, eye: V3): void {
    this.table = table;
    this.pose = pose;
    const t = this.root.getTransform();
    t.setLocalPosition(new vec3(pose.top.x, pose.top.y, pose.top.z));
    const toEye = new vec3(eye.x - pose.top.x, eye.y - pose.top.y, eye.z - pose.top.z).normalize();
    t.setLocalRotation(quat.lookAt(toEye, vec3.up()));
    for (let i = 0; i < CARD_ROWS.length; i++) {
      const row = table.rows[i];
      this.setCell(this.labels[i], row.label, pose.labelX, i);
      for (let c = 0; c < CARD_MAX_COLS; c++) {
        const on = c < row.cells.length;
        this.setCell(this.cols[c][i], on ? row.cells[c] : "", on ? pose.colX[c] : 0, i);
      }
    }
    // the caption: one line above the table's top, from the table's left edge
    const co = this.caption.getSceneObject();
    const capOn = table.caption !== "";
    if (capOn) {
      this.caption.text = table.caption;
      co.getTransform().setLocalPosition(new vec3(pose.labelX, CARD_CAPTION_RISE_CM, 0));
    }
    if (co.enabled !== capOn) co.enabled = capOn;
    this.root.enabled = true;
  }

  hide(): void {
    this.table = null;
    this.pose = null;
    if (this.root.enabled) this.root.enabled = false;
  }

  isUp(): boolean {
    return this.table !== null;
  }

  /** Lane-local position and rotation for the one button beside the table (in the card's plane). */
  buttonPlace(): { pos: vec3; rot: quat } | null {
    if (!this.pose) return null;
    const t = this.root.getTransform();
    const q = t.getLocalRotation();
    const p = t.getLocalPosition();
    const off = q.multiplyVec3(new vec3(this.pose.buttonX, this.pose.buttonY, 0));
    return { pos: new vec3(p.x + off.x, p.y + off.y, p.z + off.z), rot: q };
  }

  private setCell(t: Text, text: string, x: number, row: number): void {
    const o = t.getSceneObject();
    // an empty cell is not drawn at all
    const on = text !== "";
    if (on) {
      t.text = text;
      o.getTransform().setLocalPosition(new vec3(x, -row * CARD_ROW_CM, 0));
    }
    if (o.enabled !== on) o.enabled = on;
  }

  private makeCell(name: string, w: number, dim: boolean, capCm: number = CARD_CAP_CM): Text {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.root);
    const t = o.createComponent("Component.Text") as Text;
    t.size = capCm * this.textSizePerCm;
    const c = dim ? DIM_RGBA : TEXT_RGBA;
    t.textFill.color = new vec4(c[0], c[1], c[2], c[3]);
    t.depthTest = false;
    t.horizontalAlignment = HorizontalAlignment.Left;
    t.verticalAlignment = VerticalAlignment.Top;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.layoutRect = Rect.create(0, w, -capCm * 1.6, 0);
    t.setRenderOrder(ORDER_CARD);
    o.enabled = false;
    return t;
  }
}
