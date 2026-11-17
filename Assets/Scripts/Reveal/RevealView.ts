// The reveal, drawn: five marks on the lane's boards, the glow, the one
// sentence on its stalk, the "Again" / "Next leave" buttons beside it, and
// the green check on the rack after a make. Built once by WimUI (under the UI
// root, whose local frame IS the lane-local frame), driven each frame by
// WhyItMissedMain. Everything numeric comes from RevealLayout (plain,
// node-tested). Nothing here exists (enabled) before the reveal starts.
//
// Overlays write no depth and skip the depth test; draw order is set by hand:
// marks between the lane's own marks (4) and the pins (10); the sentence,
// stalk and buttons above the rack (20..22).

import { BLOOM_S, BUTTON_GAP_CM, BUTTON_H_CM, BUTTON_W_CM, BUTTONS_SIDE_GAP_CM, GLOW_AT_S, GLOW_MIX, GLOW_SCALE, GREEN_RGBA,
  AMBER_RGBA, revealRackLocal, SENTENCE_CAP_CM, SENTENCE_MIN_CAP_CM, SENTENCE_WRAP_CM, bloom, glowPulse, placeSentence, revealMarks } from "./RevealLayout";
import type { Mark, SentencePose } from "./RevealLayout";
import { bracketMesh, checkMesh, ovalMesh, ringOvalMesh, stripMesh, tickMesh } from "./RevealMeshes";
import type { MeshData } from "../Lane/LaneMeshes";
import type { RollResult } from "../Spare/SpareRoll";
import type { V3 } from "../Lane/LaneLayout";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";

// Fixed copy, in code on purpose.
export const AGAIN_LABEL = "Again";
export const NEXT_LABEL = "Next leave";
export const AGAIN_BUTTON_NAME = "Again Button";
export const NEXT_BUTTON_NAME = "Next Leave Button";

const TEXT_RGBA = [0.95, 0.95, 0.9, 1];
const STALK_RGBA = [0.55, 0.55, 0.52, 1];
const CHECK_RGBA = [0.45, 1.0, 0.5, 1];
const Y_MARK = 0.15; // above the lane's own marks (0.1)

const ORDER: { [k: string]: number } = { ring: 5, tick: 5, strip: 6, bracket: 6, dot: 7 };
const ORDER_SENTENCE = 23;
const ORDER_STALK = 22;
const ORDER_CHECK = 24;

export interface MarkView {
  mark: Mark;
  obj: SceneObject;
  rmv: RenderMeshVisual;
  mat: Material;
  base: number[];
}

export class RevealView {
  /** the container: disabled whenever no reveal is up */
  readonly root: SceneObject;
  readonly block: SceneObject;
  readonly sentence: Text;
  readonly stalk: SceneObject;
  readonly check: SceneObject;
  readonly againObj: SceneObject;
  readonly nextObj: SceneObject;
  marks: MarkView[] = [];
  /** the result on show (null = none) */
  result: RollResult | null = null;
  pose: SentencePose | null = null;
  /** cap height (cm) the sentence settled at */
  capCm = SENTENCE_CAP_CM;
  sentenceShown = false;
  fitDone = false;
  /** button presses seen (for LEAF) */
  againPresses = 0;
  nextPresses = 0;
  onAgain: (() => void) | null = null;
  onNext: (() => void) | null = null;

  /** the rack, while the reveal holds it in the sentence's row */
  readonly rack: SceneObject;
  rackHeld = false;
  private base: Material;
  private textSizePerCm: number;
  private buttonsReady = 0;
  private buttonsWanted = false;

  constructor(uiRoot: SceneObject, rack: SceneObject, base: Material, textSizePerCm: number) {
    this.base = base;
    this.rack = rack;
    this.textSizePerCm = textSizePerCm;
    this.root = this.child(uiRoot, "Reveal");
    this.block = this.child(this.root, "Sentence Block");
    const so = this.child(this.block, "Sentence");
    this.sentence = so.createComponent("Component.Text") as Text;
    this.sentence.textFill.color = new vec4(TEXT_RGBA[0], TEXT_RGBA[1], TEXT_RGBA[2], 0);
    this.sentence.depthTest = false;
    this.sentence.horizontalAlignment = HorizontalAlignment.Left;
    this.sentence.verticalAlignment = VerticalAlignment.Top;
    this.sentence.horizontalOverflow = HorizontalOverflow.Wrap;
    this.sentence.verticalOverflow = VerticalOverflow.Overflow;
    this.sentence.setRenderOrder(ORDER_SENTENCE);
    this.stalk = this.child(this.block, "Sentence Stalk");
    const srmv = this.stalk.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    srmv.mainMaterial = this.material(STALK_RGBA);
    srmv.setRenderOrder(ORDER_STALK);

    // the green check on the rack (top right of the dots)
    this.check = this.child(rack, "Made Check");
    this.check.getTransform().setLocalPosition(new vec3(12.5, 7.5, 0.1));
    const crmv = this.check.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    crmv.mesh = this.mesh(checkMesh(4.5));
    crmv.mainMaterial = this.material(CHECK_RGBA);
    crmv.setRenderOrder(ORDER_CHECK);
    this.check.enabled = false;

    // buttons: created enabled (UI Kit initialises on start), hidden once ready
    this.againObj = this.makeButton(uiRoot, AGAIN_BUTTON_NAME, AGAIN_LABEL, () => {
      this.againPresses++;
      if (this.onAgain) this.onAgain();
    });
    this.nextObj = this.makeButton(uiRoot, NEXT_BUTTON_NAME, NEXT_LABEL, () => {
      this.nextPresses++;
      if (this.onNext) this.onNext();
    });
    this.root.enabled = false;
  }

  /** Start the reveal for `r`, the eye (lane-local) and heading at this frame. */
  start(r: RollResult, eye: V3, yawDeg: number): void {
    this.clear();
    this.result = r;
    for (const m of revealMarks(r)) this.marks.push(this.makeMark(m));
    const p = placeSentence(eye, yawDeg);
    this.pose = p;
    const bt = this.block.getTransform();
    bt.setLocalPosition(new vec3(p.top.x, p.top.y, p.top.z));
    const toEye = new vec3(eye.x - p.top.x, eye.y - p.top.y, eye.z - p.top.z).normalize();
    bt.setLocalRotation(quat.lookAt(toEye, vec3.up()));
    this.capCm = SENTENCE_CAP_CM;
    this.layoutSentence(r.sentence, p.maxHeightCm);
    this.fitDone = false;
    this.sentenceShown = false;
    this.setSentenceAlpha(0);
    this.root.enabled = true;
    // buttons sit in the block's plane, a column beside the text (right), top-aligned
    const bx = SENTENCE_WRAP_CM / 2 + BUTTONS_SIDE_GAP_CM + BUTTON_W_CM / 2;
    this.placeInBlock(this.againObj, bx, -BUTTON_H_CM / 2);
    this.placeInBlock(this.nextObj, bx, -BUTTON_H_CM * 1.5 - BUTTON_GAP_CM);
    this.showButtons(false);
    this.check.enabled = false;
    // the rack joins the row, left of the text, in the block's plane
    const rl = revealRackLocal();
    this.placeInBlock(this.rack, rl.x, rl.y);
    this.rack.getTransform().setLocalScale(new vec3(rl.scale, rl.scale, rl.scale));
    this.rackHeld = true;
  }

  /** Clear everything (Again / Next leave / a new leave). WimUI re-places the rack when rackHeld drops. */
  clear(): void {
    if (this.rackHeld) {
      this.rack.getTransform().setLocalScale(vec3.one());
      this.rackHeld = false;
    }
    for (const m of this.marks) m.obj.destroy();
    this.marks = [];
    this.result = null;
    this.pose = null;
    this.sentenceShown = false;
    this.root.enabled = false;
    this.check.enabled = false;
    this.showButtons(false);
  }

  /** One frame, `age` s after the reveal started. */
  update(age: number): void {
    const r = this.result;
    if (!r) return;
    const made = r.label === "MADE";
    // fit the sentence into its band (one step per frame) before it shows
    if (!this.fitDone && this.pose) {
      const mn = this.sentence.localAabbMin(), mx = this.sentence.localAabbMax();
      const h = mx.y - mn.y;
      if (mx.y >= mn.y && h > 0) {
        if (h > this.pose.maxHeightCm && this.capCm > SENTENCE_MIN_CAP_CM + 1e-6) {
          this.capCm = Math.max(SENTENCE_MIN_CAP_CM, this.capCm - 0.2);
          this.layoutSentence(r.sentence, this.pose.maxHeightCm);
        } else {
          this.fitDone = true;
        }
      }
    }
    const showAt = made ? 0 : GLOW_AT_S;
    if (!this.sentenceShown && age >= showAt && (this.fitDone || age >= showAt + 0.5)) {
      this.sentenceShown = true;
      this.setSentenceAlpha(1);
      this.showButtons(true);
      if (made) this.check.enabled = true;
    }
    const pulse = glowPulse(age);
    for (const v of this.marks) {
      const part = v.mark.part;
      const b = bloom(part, age);
      if (v.obj.enabled !== b > 0) v.obj.enabled = b > 0;
      const g = v.mark.glow ? pulse : 0;
      const s = b * (1 + (GLOW_SCALE - 1) * g);
      // the bracket's width IS the drift: its glow thickens it (z) but never moves its ends (x)
      v.obj.getTransform().setLocalScale(new vec3(v.mark.kind === "bracket" ? b : s, 1, s));
      const k = GLOW_MIX * g;
      v.mat.mainPass.baseColor = new vec4(v.base[0] + (1 - v.base[0]) * k, v.base[1] + (1 - v.base[1]) * k, v.base[2] + (1 - v.base[2]) * k, 1);
    }
  }

  isUp(): boolean {
    return this.result !== null;
  }

  private layoutSentence(text: string, maxH: number): void {
    const t = this.sentence;
    t.size = this.capCm * this.textSizePerCm;
    t.layoutRect = Rect.create(-SENTENCE_WRAP_CM / 2, SENTENCE_WRAP_CM / 2, -maxH, 0);
    t.text = text;
    // the stalk: a thin bar at the block's left edge, as tall as the band
    const m: MeshData = { verts: [], indices: [] };
    const x0 = -SENTENCE_WRAP_CM / 2 - 1.4, w = 0.5;
    m.verts.push(x0, 0, 0, 0, 0, 1, 0, 0, x0 + w, 0, 0, 0, 0, 1, 1, 0, x0 + w, -maxH, 0, 0, 0, 1, 1, 1, x0, -maxH, 0, 0, 0, 1, 0, 1);
    m.indices.push(0, 2, 1, 0, 3, 2);
    (this.stalk.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh = this.mesh(m);
  }

  private setSentenceAlpha(a: number): void {
    this.sentence.textFill.color = new vec4(TEXT_RGBA[0], TEXT_RGBA[1], TEXT_RGBA[2], a);
    this.stalk.enabled = a > 0;
  }

  private makeMark(m: Mark): MarkView {
    const o = this.child(this.root, m.name);
    o.getTransform().setLocalPosition(new vec3(m.x, Y_MARK, m.z));
    o.getTransform().setLocalScale(new vec3(0.001, 1, 0.001));
    const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    let data: MeshData;
    if (m.kind === "strip") data = stripMesh(m.w, m.len);
    else if (m.kind === "tick") data = tickMesh(m.w, m.len);
    else if (m.kind === "bracket") data = bracketMesh(m.w);
    else if (m.kind === "dot") data = ovalMesh(m.w, m.len);
    else data = ringOvalMesh(m.w, m.len);
    rmv.mesh = this.mesh(data);
    const base = m.amber ? AMBER_RGBA : GREEN_RGBA;
    const mat = this.material(base);
    rmv.mainMaterial = mat;
    rmv.setRenderOrder(ORDER[m.kind]);
    o.enabled = false;
    return { mark: m, obj: o, rmv: rmv, mat: mat, base: base };
  }

  private makeButton(parent: SceneObject, name: string, label: string, onPress: () => void): SceneObject {
    const o = this.child(parent, name);
    const b = o.createComponent(Button.getTypeName()) as Button;
    b.setVariant({ theme: "SnapOS3", shape: "Rectangle", style: "Prism" });
    b.size = new vec3(BUTTON_W_CM, BUTTON_H_CM, 1);
    b.setIsToggleable(false);
    b.onTriggerUp.add(onPress);
    const to = this.child(o, name + " Label");
    to.getTransform().setLocalPosition(new vec3(0, 0, 1.6));
    const t = to.createComponent("Component.Text") as Text;
    t.size = 1.8 * this.textSizePerCm;
    t.text = label;
    t.textFill.color = new vec4(TEXT_RGBA[0], TEXT_RGBA[1], TEXT_RGBA[2], 1);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.layoutRect = Rect.create(-BUTTON_W_CM / 2, BUTTON_W_CM / 2, -BUTTON_H_CM / 2, BUTTON_H_CM / 2);
    t.setRenderOrder(ORDER_SENTENCE + 2);
    b.onInitialized.add(() => {
      this.buttonsReady++;
      o.enabled = this.buttonsWanted;
    });
    return o;
  }

  private placeInBlock(o: SceneObject, x: number, y: number): void {
    // buttons and the rack live under the UI root; place them in the block's plane
    const bt = this.block.getTransform();
    const q = bt.getLocalRotation();
    const off = q.multiplyVec3(new vec3(x, y, 0));
    const p = bt.getLocalPosition();
    o.getTransform().setLocalPosition(new vec3(p.x + off.x, p.y + off.y, p.z + off.z));
    o.getTransform().setLocalRotation(q);
  }

  private showButtons(on: boolean): void {
    this.buttonsWanted = on;
    if (this.buttonsReady >= 2) {
      if (this.againObj.enabled !== on) this.againObj.enabled = on;
      if (this.nextObj.enabled !== on) this.nextObj.enabled = on;
    }
  }

  private child(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(parent);
    return o;
  }

  private material(rgba: number[]): Material {
    const m = this.base.clone();
    m.mainPass.baseColor = new vec4(rgba[0], rgba[1], rgba[2], rgba[3]);
    m.mainPass.twoSided = true;
    m.mainPass.depthWrite = false;
    m.mainPass.depthTest = false;
    return m;
  }

  private mesh(data: MeshData): RenderMesh {
    const mb = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3, normalized: true },
      { name: "texture0", components: 2 },
    ]);
    mb.topology = MeshTopology.Triangles;
    mb.indexType = MeshIndexType.UInt16;
    mb.appendVerticesInterleaved(data.verts);
    mb.appendIndices(data.indices);
    mb.updateMesh();
    return mb.getMesh();
  }
}

export const REVEAL_BLOOM_S = BLOOM_S;
