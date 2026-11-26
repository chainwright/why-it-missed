// The reveal, drawn: five marks on the lane's boards, the glow, the one
// sentence on its stalk, the "Again" / "Next leave" buttons beside it, and
// the green check on the rack after a make. Built once by WimUI (under the UI
// root, whose local frame IS the lane-local frame), driven each frame by
// WhyItMissedMain. Everything numeric comes from RevealLayout (plain,
// node-tested). Nothing here exists (enabled) before the reveal starts.
//
// Session 10: after a miss, two lines on the lane from the foul line to the
// deck (the ball's path amber, the plan's path green; RevealLayout.ghostPaths),
// each drawing itself from the foul line.
//
// Overlays write no depth and skip the depth test; draw order is set by hand:
// the two lines (6, 7) over the lane's own marks (5); the marks (8..11) under
// the pins (12); the words on the marks at 14 (above the pins and the ball);
// the sentence, stalk and buttons above the rack (22..25). The whole table is
// in Lane/LaneBuilder.ts.

import { BLOOM_S, BUTTON_GAP_CM, BUTTON_H_CM, BUTTON_W_CM, BUTTONS_SIDE_GAP_CM, GLOW_AT_S, GLOW_MIX, GLOW_SCALE, GREEN_RGBA,
  AMBER_RGBA, MADE_CHECK_SIZE_CM, MADE_CHECK_X_CM, MADE_CHECK_Y_CM, revealRackLocal, stalkHeight, SENTENCE_CAP_CM, SENTENCE_MIN_CAP_CM, SENTENCE_WRAP_CM, PATH_W_BOARDS, bloom, ghostPaths, glowPulse, markLabels, pieceGrow, placeSentence, revealMarks } from "./RevealLayout";
import type { Mark, MarkLabel, PathPiece, SentencePose } from "./RevealLayout";
import { bracketMesh, checkMesh, ovalMesh, pathMesh, ringOvalMesh, stripMesh, tickMesh } from "./RevealMeshes";
import type { MeshData } from "../Lane/LaneMeshes";
import type { RollResult } from "../Spare/SpareRoll";
import { BOARD_W_CM } from "../Lane/LaneLayout";
import type { V3 } from "../Lane/LaneLayout";
import { NEXT_LEAVE_LABEL } from "../Flow/WimFlow";
import { makeWimButton } from "../UI/WimButton";

// Fixed copy, in code on purpose.
export const AGAIN_LABEL = "Again";
export const NEXT_LABEL = NEXT_LEAVE_LABEL;
export const AGAIN_BUTTON_NAME = "Again Button";
export const NEXT_BUTTON_NAME = "Next Leave Button";

const TEXT_RGBA = [0.95, 0.95, 0.9, 1];
const STALK_RGBA = [0.55, 0.55, 0.52, 1];
const CHECK_RGBA = [0.45, 1.0, 0.5, 1];
const Y_MARK = 0.15; // above the lane's own marks (0.1)
const Y_PATH = 0.12; // the two lines: between the lane's marks and the reveal's
const FIT_WAIT_FRAMES = 2;
const STALK_W_CM = 0.5;
const STALK_GAP_CM = 0.9; // stalk -> text

// the ring is drawn after the dot (it sits outside it with a gap; it must never hide under it)
const ORDER: { [k: string]: number } = { tick: 8, strip: 9, bracket: 9, dot: 10, ring: 11 };
/** the two lines: over the lane's own marks, under every mark; the ball's path over the plan's */
const ORDER_PATH: { [k: string]: number } = { plan: 6, ball: 7 };
/** the words on the marks: above the pins and the ball, under every panel */
const ORDER_MARK_LABEL = 14;
const LABEL_RGBA = [0.9, 0.9, 0.85, 1];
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

export interface PathView {
  piece: PathPiece;
  obj: SceneObject;
  rmv: RenderMeshVisual;
}

export interface LabelView {
  label: MarkLabel;
  obj: SceneObject;
  text: Text;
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
  /** the "next" button's own label (the flow words it: Next leave / See round / Round 2 / Start over) */
  readonly nextText: Text;
  /** true while the round card holds the "next" button alone (no Again, no reveal) */
  cardMode = false;
  marks: MarkView[] = [];
  /** the two lines' pieces (session 10): "Plan Path Near/Mid/Far", "Ball Path Near/Mid/Far" */
  paths: PathView[] = [];
  /** the words on the marks (session 9): "you" / "plan 31" under the start row, "walk" beside the bracket, "plan 20" / "you" past the arrows */
  labels: LabelView[] = [];
  /** the result on show (null = none) */
  result: RollResult | null = null;
  pose: SentencePose | null = null;
  /** cap height (cm) the sentence settled at */
  capCm = SENTENCE_CAP_CM;
  sentenceShown = false;
  fitDone = false;
  /** the stalk's height as drawn (cm): the text block's height; 0 = no stalk ("Made.") */
  stalkCm = 0;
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
  /** frames to wait after a text / size change before its bounds are read */
  private fitWait = 0;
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
    // a unit-height bar at the block's left edge, hanging from the text's top; scaled (y) to the text it carries
    const sm: MeshData = { verts: [], indices: [] };
    const sx0 = -SENTENCE_WRAP_CM / 2 - STALK_GAP_CM - STALK_W_CM;
    sm.verts.push(sx0, 0, 0, 0, 0, 1, 0, 0, sx0 + STALK_W_CM, 0, 0, 0, 0, 1, 1, 0, sx0 + STALK_W_CM, -1, 0, 0, 0, 1, 1, 1, sx0, -1, 0, 0, 0, 1, 0, 1);
    sm.indices.push(0, 2, 1, 0, 3, 2);
    srmv.mesh = this.mesh(sm);
    this.stalk.enabled = false;

    // the green check on the rack (top right of the dots)
    this.check = this.child(rack, "Made Check");
    this.check.getTransform().setLocalPosition(new vec3(MADE_CHECK_X_CM, MADE_CHECK_Y_CM, 0.1));
    const crmv = this.check.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    crmv.mesh = this.mesh(checkMesh(MADE_CHECK_SIZE_CM));
    crmv.mainMaterial = this.material(CHECK_RGBA);
    crmv.setRenderOrder(ORDER_CHECK);
    this.check.enabled = false;

    // buttons: created enabled (UI Kit initialises on start), hidden once ready
    this.againObj = this.makeButton(uiRoot, AGAIN_BUTTON_NAME, AGAIN_LABEL, () => {
      this.againPresses++;
      if (this.onAgain) this.onAgain();
    }).obj;
    const nb = this.makeButton(uiRoot, NEXT_BUTTON_NAME, NEXT_LABEL, () => {
      this.nextPresses++;
      if (this.onNext) this.onNext();
    });
    this.nextObj = nb.obj;
    this.nextText = nb.label;
    this.root.enabled = false;
  }

  /** Start the reveal for `r`, the eye (lane-local) and heading at this frame. */
  start(r: RollResult, eye: V3, yawDeg: number): void {
    this.clear();
    this.result = r;
    for (const p of ghostPaths(r)) this.paths.push(this.makePath(p));
    for (const m of revealMarks(r)) this.marks.push(this.makeMark(m));
    for (const l of markLabels(r, eye)) this.labels.push(this.makeLabel(l, eye));
    const p = placeSentence(eye, yawDeg);
    this.pose = p;
    const bt = this.block.getTransform();
    bt.setLocalPosition(new vec3(p.top.x, p.top.y, p.top.z));
    const toEye = new vec3(eye.x - p.top.x, eye.y - p.top.y, eye.z - p.top.z).normalize();
    bt.setLocalRotation(quat.lookAt(toEye, vec3.up()));
    this.capCm = SENTENCE_CAP_CM;
    // the sentence and, under it on its own line, the next move (r.shown)
    this.layoutSentence(r.shown, p.maxHeightCm);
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

  /** Word the "next" button (the flow decides: Next leave / See round / Round 2 / Start over). */
  setNextLabel(text: string): void {
    if (this.nextText.text !== text) this.nextText.text = text;
  }

  /** The round card: the "next" button alone, at lane-local `pos` facing `rot` (no Again, no reveal). */
  showNextAlone(pos: vec3, rot: quat): void {
    this.cardMode = true;
    const t = this.nextObj.getTransform();
    t.setLocalPosition(pos);
    t.setLocalRotation(rot);
    this.showButtons(true);
  }

  /** Clear everything (Again / Next leave / a new leave). WimUI re-places the rack when rackHeld drops. */
  clear(): void {
    this.cardMode = false;
    if (this.rackHeld) {
      this.rack.getTransform().setLocalScale(vec3.one());
      this.rackHeld = false;
    }
    for (const p of this.paths) p.obj.destroy();
    this.paths = [];
    for (const m of this.marks) m.obj.destroy();
    this.marks = [];
    for (const l of this.labels) l.obj.destroy();
    this.labels = [];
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
    // (the Text's bounds still describe the PREVIOUS text / size on the frame after a change: session 7
    // found "Made." at 3.8 cm after a long sentence and a 6-line sentence left unfitted; so wait FIT_WAIT_FRAMES)
    if (this.fitWait > 0) this.fitWait--;
    else if (!this.fitDone && this.pose) {
      const mn = this.sentence.localAabbMin(), mx = this.sentence.localAabbMax();
      const h = mx.y - mn.y;
      if (mx.y >= mn.y && h > 0) {
        if (h > this.pose.maxHeightCm && this.capCm > SENTENCE_MIN_CAP_CM + 1e-6) {
          // a wrapped block's height goes about with the square of its letter size: jump most of the way, then
          // 0.2 cm steps (session 9: with the next-ball line a block can start at twice its band)
          const est = Math.floor(this.capCm * Math.sqrt(this.pose.maxHeightCm / h) * 10) / 10;
          this.capCm = Math.max(SENTENCE_MIN_CAP_CM, Math.min(this.capCm - 0.2, est));
          this.layoutSentence(r.shown, this.pose.maxHeightCm);
        } else {
          this.fitDone = true;
        }
      }
    }
    const showAt = made ? 0 : GLOW_AT_S;
    if (!this.sentenceShown && age >= showAt && (this.fitDone || age >= showAt + 0.5)) {
      this.sentenceShown = true;
      this.setSentenceAlpha(1);
      // the stalk: as tall as the text it carries; none for "Made."
      const mn = this.sentence.localAabbMin(), mx = this.sentence.localAabbMax();
      this.stalkCm = stalkHeight(r.label, mx.y - mn.y);
      this.stalk.getTransform().setLocalScale(new vec3(1, Math.max(this.stalkCm, 0.001), 1));
      this.stalk.enabled = this.stalkCm > 0;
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
    // the two lines draw themselves from the foul line: the ball's path, then the plan's
    for (const p of this.paths) {
      const g = pieceGrow(p.piece, age);
      if (p.obj.enabled !== g > 0) p.obj.enabled = g > 0;
      p.obj.getTransform().setLocalScale(new vec3(1, 1, Math.max(g, 0.001)));
    }
    // a label comes up with its mark
    for (const l of this.labels) {
      const on = bloom(l.label.part, age) > 0;
      if (l.obj.enabled !== on) l.obj.enabled = on;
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
    this.fitWait = FIT_WAIT_FRAMES;
  }

  private setSentenceAlpha(a: number): void {
    this.sentence.textFill.color = new vec4(TEXT_RGBA[0], TEXT_RGBA[1], TEXT_RGBA[2], a);
    if (!(a > 0)) this.stalk.enabled = false;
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

  private makePath(p: PathPiece): PathView {
    const o = this.child(this.root, p.name);
    // a quad from the piece's near end, turned about the vertical so it runs to its far end; its width is set
    // so that it measures one board ACROSS THE LANE whatever its angle
    const dx = p.x1 - p.x0, dd = p.d1 - p.d0;
    const ang = Math.atan2(dx, dd);
    o.getTransform().setLocalPosition(new vec3(p.x0, Y_PATH, -p.d0));
    o.getTransform().setLocalRotation(quat.angleAxis(-ang, vec3.up()));
    o.getTransform().setLocalScale(new vec3(1, 1, 0.001));
    const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = this.mesh(pathMesh(PATH_W_BOARDS * BOARD_W_CM * Math.cos(ang), Math.hypot(dx, dd)));
    rmv.mainMaterial = this.material(p.rgba);
    rmv.setRenderOrder(ORDER_PATH[p.who]);
    o.enabled = false;
    return { piece: p, obj: o, rmv: rmv };
  }

  private makeLabel(l: MarkLabel, eye: V3): LabelView {
    const o = this.child(this.root, l.name);
    o.getTransform().setLocalPosition(new vec3(l.x, l.y, l.z));
    const toEye = new vec3(eye.x - l.x, eye.y - l.y, eye.z - l.z).normalize();
    o.getTransform().setLocalRotation(quat.lookAt(toEye, vec3.up()));
    const t = o.createComponent("Component.Text") as Text;
    t.size = l.capCm * this.textSizePerCm;
    t.textFill.color = new vec4(LABEL_RGBA[0], LABEL_RGBA[1], LABEL_RGBA[2], LABEL_RGBA[3]);
    t.depthTest = false;
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.layoutRect = Rect.create(-30, 30, -l.capCm, l.capCm);
    t.text = l.text;
    t.setRenderOrder(ORDER_MARK_LABEL);
    o.enabled = false;
    return { label: l, obj: o, text: t };
  }

  private makeButton(parent: SceneObject, name: string, label: string, onPress: () => void): { obj: SceneObject; label: Text } {
    // one look for every button of the Lens (UI/WimButton.ts)
    const b = makeWimButton(parent, name, label, BUTTON_W_CM, BUTTON_H_CM, this.textSizePerCm, ORDER_SENTENCE + 2, this.base, onPress, () => {
      this.buttonsReady++;
      b.obj.enabled = this.buttonsWanted && !(this.cardMode && name === AGAIN_BUTTON_NAME);
    });
    return { obj: b.obj, label: b.label };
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
      const againOn = on && !this.cardMode;
      if (this.againObj.enabled !== againOn) this.againObj.enabled = againOn;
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
