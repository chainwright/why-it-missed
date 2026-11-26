// Builds the stand-in lane at real size under this SceneObject (the "Lane"
// root) from LaneLayout / LaneMeshes, so every number has one source.
// Wiring happens in OnStartEvent, never in onAwake.
//
// The display is additive (black = transparent): wood is mid-tone, board
// lines faint, marks and pins light. Flat overlays (board lines, foul line,
// dots, arrows) write no depth and skip the depth test; their order is set by
// hand with renderOrder, never left to the engine's sort.
//
// Before the roll NOTHING of the system is drawn here: no recommended board,
// no target highlight, no line. This builds only the lane itself and, since
// session 11, the stand-in centre around it (Lane/CentreMeshes.ts: scenery
// under the child "Centre"; ordinary depth-tested solids at order 0, its
// standing furniture at the pins' order).

import { FLOATS_PER_VERTEX, boardLineMesh, foulLineMesh, gutterMesh, marksMesh, pinMesh, pineMesh, woodMesh } from "./LaneMeshes";
import type { MeshData } from "./LaneMeshes";
import { BALL_DIAM_CM, pinPos } from "./LaneLayout";
import { sphereMesh } from "../Reveal/RevealMeshes";
import { centreParts } from "./CentreMeshes";

// colours (linear RGBA), fixed in code on purpose (not @input defaults)
const WOOD_RGBA = [0.46, 0.33, 0.2, 1];
// the pine of the lane's middle: the same hue, darker (the maple is the base wood). Scenery only.
const PINE_RGBA = [0.385, 0.27, 0.16, 1];
const GUTTER_RGBA = [0.2, 0.2, 0.22, 1];
const BOARD_LINE_RGBA = [0.56, 0.42, 0.27, 1];
const FOUL_RGBA = [0.85, 0.85, 0.82, 1];
const MARK_RGBA = [0.9, 0.86, 0.72, 1];
const PIN_RGBA = [0.92, 0.92, 0.9, 1];
// the ball: light (additive display), a cool tint so it reads apart from the pins
const BALL_RGBA = [0.62, 0.78, 0.95, 1];

// draw order, by hand
// The whole Lens, bottom to top (the one table; LEAF v1-visual-audit reads every drawn object against its own copy):
//   0 gutters and the stand-in centre's floors, masking unit and pit (solids: the depth buffer sorts them),
//   1 wood (maple), 2 pine, 3 board lines, 4 foul line, 5 the lane's dots and arrows
//   6 the plan's path, 7 the ball's path   (the reveal's two lines, session 10: over the lane's own marks, under every mark)
//   8 plan tick, 9 start strip / walk bracket, 10 aim dot, 11 target ring   (the reveal's marks, Reveal/RevealView.ts)
//   12 pins and the centre's standing furniture (ball return, caps, settee, the neighbours' pins: solids that
//      can stand in front of a flat mark, so they are drawn after all of them), 13 ball,
//   14 the words on the reveal's marks ("plan 31", ...)
//   20 board readout, 21 rack dots, 22 rack name / label / sentence stalk, 23 sentence / round card / Setup text
//   24 made check and the buttons' own visuals, 25 button labels, 30 corner tag, 31 off-view arrow
export const ORDER_GUTTER = 0;
export const ORDER_CENTRE = 0;
/** the centre's standing furniture: after every flat mark, with the pins (a flat mark skips the depth test) */
export const ORDER_CENTRE_STANDING = 12;
export const CENTRE_ROOT_NAME = "Centre";
export const ORDER_WOOD = 1;
export const ORDER_PINE = 2;
export const ORDER_BOARD_LINES = 3;
export const ORDER_FOUL = 4;
export const ORDER_MARKS = 5;
export const ORDER_PINS = 12;
export const ORDER_BALL = 13;

@component
export class LaneBuilder extends BaseScriptComponent {
  @input
  @hint("A plain unlit material; it is cloned per colour")
  baseMaterial: Material;

  static instance: LaneBuilder | null = null;

  private pins: SceneObject[] = [];
  private built = false;
  /** the stand-in centre's root (scenery; session 11) */
  centre: SceneObject | null = null;
  /** the ball (hidden except while it rolls) */
  ball: SceneObject | null = null;
  /** per pin 1..10: 0 = upright .. 1 = lying (index 0 unused) */
  pinFall: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  /** 0 = the lane's dots and arrows at full colour .. 1 = fully dimmed (while reveal marks are up) */
  marksDim = 0;
  private marksMat: Material | null = null;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
  }

  /** True once the lane geometry exists. */
  isBuilt(): boolean {
    return this.built;
  }

  /** Show or hide pin 1..10 (by pin number). */
  setPinVisible(pin: number, visible: boolean): void {
    const o = this.pins[pin - 1];
    if (o) o.enabled = visible;
  }

  isPinVisible(pin: number): boolean {
    const o = this.pins[pin - 1];
    return o ? o.enabled : false;
  }

  /** Tip pin `pin` over by `f` (0 upright .. 1 lying), toward the floor direction (dx, dz); pivot at its base. */
  setPinFall(pin: number, f: number, dx: number, dz: number): void {
    const o = this.pins[pin - 1];
    if (!o) return;
    const k = Math.min(Math.max(f, 0), 1);
    this.pinFall[pin] = k;
    const L = Math.hypot(dx, dz) || 1;
    // axis = up x d: rotating +angle about it takes the pin's top toward d
    const axis = new vec3(-dz / L, 0, dx / L);
    o.getTransform().setLocalRotation(k === 0 ? quat.quatIdentity() : quat.angleAxis(k * Math.PI / 2, axis));
  }

  /** Every pin upright again (Again / Next leave). */
  resetPins(): void {
    for (let p = 1; p <= 10; p++) this.setPinFall(p, 0, 0, -1);
  }

  /** Is pin `pin` upright (its up axis within 5 deg of world up)? Read from the transform. */
  isPinUpright(pin: number): boolean {
    const o = this.pins[pin - 1];
    if (!o) return false;
    return o.getTransform().getWorldRotation().multiplyVec3(vec3.up()).y > Math.cos((5 * Math.PI) / 180);
  }

  /** Show the ball at lane-local (x, y, z) (y = its centre), or hide it. */
  setBall(visible: boolean, x: number = 0, y: number = 0, z: number = 0): void {
    if (!this.ball) return;
    if (visible) this.ball.getTransform().setLocalPosition(new vec3(x, y, z));
    if (this.ball.enabled !== visible) this.ball.enabled = visible;
  }

  /** Show exactly the pins in `standing`, hide the rest. */
  showPins(standing: number[]): void {
    for (let p = 1; p <= 10; p++) this.setPinVisible(p, standing.indexOf(p) >= 0);
  }

  private build(): void {
    if (this.built) return;
    if (!this.baseMaterial) {
      console.error("[LaneBuilder] baseMaterial is not assigned; lane not built");
      return;
    }
    LaneBuilder.instance = this;
    this.addPart("Gutters", gutterMesh(), GUTTER_RGBA, ORDER_GUTTER, false);
    this.addPart("Wood", woodMesh(), WOOD_RGBA, ORDER_WOOD, false);
    this.addPart("Pine", pineMesh(), PINE_RGBA, ORDER_PINE, true);
    this.addPart("BoardLines", boardLineMesh(), BOARD_LINE_RGBA, ORDER_BOARD_LINES, true);
    this.addPart("FoulLine", foulLineMesh(), FOUL_RGBA, ORDER_FOUL, true);
    this.marksMat = this.addPart("Marks", marksMesh(), MARK_RGBA, ORDER_MARKS, true);

    const pinRender = this.makeMesh(pinMesh());
    const pinMat = this.makeMaterial(PIN_RGBA, false);
    const deck = global.scene.createSceneObject("Pins");
    deck.setParent(this.sceneObject);
    for (let p = 1; p <= 10; p++) {
      const o = global.scene.createSceneObject("Pin " + p);
      o.setParent(deck);
      const pos = pinPos(p);
      o.getTransform().setLocalPosition(new vec3(pos.x, 0, pos.z));
      const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = pinRender;
      rmv.mainMaterial = pinMat;
      rmv.setRenderOrder(ORDER_PINS);
      this.pins.push(o);
    }
    // the ball, hidden until the roll
    const ball = global.scene.createSceneObject("Ball");
    ball.setParent(this.sceneObject);
    const brmv = ball.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    brmv.mesh = this.makeMesh(sphereMesh(BALL_DIAM_CM / 2));
    brmv.mainMaterial = this.makeMaterial(BALL_RGBA, false);
    brmv.setRenderOrder(ORDER_BALL);
    ball.enabled = false;
    this.ball = ball;

    // the stand-in centre around the lane: scenery, one mesh and one flat colour per part
    const centre = global.scene.createSceneObject(CENTRE_ROOT_NAME);
    centre.setParent(this.sceneObject);
    const parts = centreParts();
    let cv = 0, ct = 0;
    for (const part of parts) {
      const o = global.scene.createSceneObject(part.name);
      o.setParent(centre);
      const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = this.makeMesh(part.mesh);
      rmv.mainMaterial = this.makeMaterial(part.rgba, false);
      rmv.setRenderOrder(part.standing ? ORDER_CENTRE_STANDING : ORDER_CENTRE);
      cv += part.mesh.verts.length / FLOATS_PER_VERTEX;
      ct += part.mesh.indices.length / 3;
    }
    this.centre = centre;

    this.built = true;
    console.log("[LaneBuilder] lane built: wood (maple and pine), gutters, board lines, foul line, dots, arrows, 10 pins");
    console.log(`[LaneBuilder] stand-in centre built: ${parts.length} parts, ${cv} vertices, ${ct} triangles`);
  }

  /**
   * Dim the lane's own dots and arrows: k = 0 full colour .. 1 = `to` of it
   * (the reveal: Reveal/RevealLayout.ts LANE_MARK_DIM). Colour only; nothing moves.
   */
  setMarksDim(k: number, to: number): void {
    const kk = Math.min(Math.max(k, 0), 1);
    if (!this.marksMat || kk === this.marksDim) return;
    this.marksDim = kk;
    const f = 1 - (1 - to) * kk;
    this.marksMat.mainPass.baseColor = new vec4(MARK_RGBA[0] * f, MARK_RGBA[1] * f, MARK_RGBA[2] * f, MARK_RGBA[3]);
  }

  private addPart(name: string, data: MeshData, rgba: number[], order: number, overlay: boolean): Material {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.sceneObject);
    const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = this.makeMesh(data);
    const mat = this.makeMaterial(rgba, overlay);
    rmv.mainMaterial = mat;
    rmv.setRenderOrder(order);
    return mat;
  }

  private makeMaterial(rgba: number[], overlay: boolean): Material {
    const m = this.baseMaterial.clone();
    m.mainPass.baseColor = new vec4(rgba[0], rgba[1], rgba[2], rgba[3]);
    m.mainPass.twoSided = true;
    if (overlay) {
      m.mainPass.depthWrite = false;
      m.mainPass.depthTest = false;
    }
    return m;
  }

  private makeMesh(data: MeshData): RenderMesh {
    const mb = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3, normalized: true },
      { name: "texture0", components: 2 },
    ]);
    mb.topology = MeshTopology.Triangles;
    mb.indexType = MeshIndexType.UInt16;
    if (data.verts.length % FLOATS_PER_VERTEX !== 0) throw new Error("[LaneBuilder] bad vertex data");
    mb.appendVerticesInterleaved(data.verts);
    mb.appendIndices(data.indices);
    mb.updateMesh();
    return mb.getMesh();
  }
}
