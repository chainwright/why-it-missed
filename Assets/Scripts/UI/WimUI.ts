// The "UI" root: the leave rack (ten dots + the leave's name, and the hint
// under it while choosing), the board-under-you readout, the head-locked corner tag,
// and the lock tick (spatial audio at the bowler's feet). Built at runtime in
// OnStartEvent; driven every frame by WhyItMissedMain. All placement numbers
// come from UI/UiLayout.ts (plain, node-tested).
//
// Before the roll NOTHING of the system is drawn here: the rack shows the
// pins standing, the readout shows the board the bowler is ON. No
// recommended board, no target, no line.
//
// The display is additive (black = transparent): dots and text are light,
// unlit dots are faint outlines. Everything here writes no depth and skips the
// depth test; draw order is set by hand (above the lane's pins and ball, 12 and 13).

import {
  HINT_CAP_CM, HINT_HALF_W_CM, HINT_TEXT, HINT_Y_CM, RACK_DOT_CM, RACK_NAME_CAP_CM, RACK_NAME_Y_CM, READOUT_CAP_CM, TAG_CAP_CM,
  discMesh, placeRack, rackDotLocal, rackNeedsReplace, readoutPos, ringMesh, tagAnchor, tagText,
} from "./UiLayout";
import type { RackPose, UiMesh } from "./UiLayout";
import { rackDots } from "../Spare/SpareRound";
import type { Hand, V3 } from "../Lane/LaneLayout";
import { RevealView } from "../Reveal/RevealView";
import { RoundCardView } from "../Reveal/RoundCardView";
import { SetupView } from "../Setup/SetupView";
import { arrowHeadMesh } from "../Reveal/OffViewLayout";
import type { ArrowPlace } from "../Reveal/OffViewLayout";

// Fixed copy, in code on purpose (not @input defaults).

// colours (linear RGBA), light on an additive display
const DOT_LIT_RGBA = [0.95, 0.93, 0.85, 1];
const DOT_FAINT_RGBA = [0.38, 0.38, 0.36, 1];
const TEXT_RGBA = [0.92, 0.92, 0.88, 1];
const TEXT_DIM_RGBA = [0.6, 0.6, 0.58, 1];

// draw order, by hand (the lane and the reveal's marks use 0..14)
const ORDER_READOUT = 20;
const ORDER_RACK = 21;
const ORDER_RACK_TEXT = 22;
const ORDER_TAG = 30;
const ORDER_OFF_ARROW = 31;
export const OFF_ARROW_NAME = "Off-view Arrow";
/** The reveal's chime loudness (0..1): one soft two-note sound, once per reveal. */
const CHIME_VOLUME = 0.5;
// The chime (tests/gen_chime.cjs). Referenced from code, so the scene needs no extra wiring.
const CHIME_TRACK = requireAsset("../../GeneratedSFX/reveal_chime.wav") as AudioTrackAsset;

/**
 * Text.size per cm of cap height, for Text in world space (no
 * ScreenTransform). MEASURED in the preview, 17 Nov 2026 (session 5): size
 * 17.7 drew the digits "20" 0.42 cm tall (local AABB), so 42.1 per cm; at
 * size 252.6 they measured 6.06 cm (target 6). The one-time log line in
 * render() prints this again on every Lens start.
 */
export const TEXT_SIZE_PER_CAP_CM = 42.1;
/** Lock tick loudness (0..1); the clip itself is a soft click. */
const TICK_VOLUME = 0.6;

export const RACK_DOT_PREFIX = "Rack Dot ";

@component
export class WimUI extends BaseScriptComponent {
  @input
  @hint("A plain unlit material; it is cloned per colour")
  baseMaterial: Material;

  @input
  @hint("The lock tick: a short soft click")
  tickTrack: AudioTrackAsset;

  static instance: WimUI | null = null;

  /** the parts, for LEAF */
  rack: SceneObject | null = null;
  readout: Text | null = null;
  rackName: Text | null = null;
  /** "Pick your board and arrow. Hold still to lock.": under the rack while choosing (session 9) */
  hint: Text | null = null;
  tag: Text | null = null;
  tickAudio: AudioComponent | null = null;
  /** play() calls on the tick (one per lock) */
  tickPlays = 0;
  /** isPlaying() right after the last play() */
  tickWasPlaying = false;
  /** frames, since the last play(), on which the AudioComponent reported isPlaying() */
  tickPlayingFrames = 0;
  /** the AudioComponent's own on-finish callbacks (one per completed play) */
  tickFinished = 0;
  /** where the last tick played, lane-local cm */
  tickAt: V3 = { x: NaN, y: NaN, z: NaN };
  /** the last rack placement (lane-local) */
  rackPose: RackPose | null = null;
  rackPlacements = 0;
  /** the reveal (marks, sentence, buttons, made check); session 6 */
  reveal: RevealView | null = null;
  /** the round card (session 7) */
  card: RoundCardView | null = null;
  /** the Setup panel (session 8) */
  setup: SetupView | null = null;
  /** the off-view arrow (session 8): head-locked at the frame's edge while the reveal's marks are out of view */
  offArrow: SceneObject | null = null;
  chimeAudio: AudioComponent | null = null;
  /** play() calls on the chime (at most one per reveal) and its own on-finish callbacks */
  chimePlays = 0;
  chimeFinished = 0;
  /** where the last chime played, lane-local cm (the thing the arrow first pointed to: the pin or the named mark) */
  chimeAt: V3 = { x: NaN, y: NaN, z: NaN };
  private chimeObj: SceneObject | null = null;

  private built = false;
  private sizeLogged = false;
  private dots: { pin: number; obj: SceneObject; rmv: RenderMeshVisual }[] = [];
  private discRender: RenderMesh | null = null;
  private ringRender: RenderMesh | null = null;
  private litMat: Material | null = null;
  private faintMat: Material | null = null;
  private tickObj: SceneObject | null = null;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
  }

  isBuilt(): boolean {
    return this.built;
  }

  private build(): void {
    if (this.built) return;
    if (!this.baseMaterial || !this.tickTrack) {
      console.error("[WimUI] baseMaterial or tickTrack is not assigned; UI not built");
      return;
    }
    WimUI.instance = this;
    this.discRender = this.makeMesh(discMesh(RACK_DOT_CM));
    this.ringRender = this.makeMesh(ringMesh(RACK_DOT_CM, 0.35));
    this.litMat = this.makeMaterial(DOT_LIT_RGBA);
    this.faintMat = this.makeMaterial(DOT_FAINT_RGBA);

    // rack
    const rack = this.child(this.sceneObject, "Leave Rack");
    this.rack = rack;
    for (const d of rackDots([])) {
      const o = this.child(rack, RACK_DOT_PREFIX + d.pin);
      const p = rackDotLocal(d.row, d.across);
      o.getTransform().setLocalPosition(new vec3(p.x, p.y, 0));
      const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = this.ringRender;
      rmv.mainMaterial = this.faintMat;
      rmv.setRenderOrder(ORDER_RACK);
      this.dots.push({ pin: d.pin, obj: o, rmv: rmv });
    }
    this.rackName = this.makeText(rack, "Leave Name", RACK_NAME_CAP_CM, TEXT_RGBA, ORDER_RACK_TEXT, HorizontalAlignment.Center, VerticalAlignment.Center, 40);
    this.rackName.getSceneObject().getTransform().setLocalPosition(new vec3(0, RACK_NAME_Y_CM, 0));
    this.hint = this.makeText(rack, "Choose Hint", HINT_CAP_CM, TEXT_RGBA, ORDER_RACK_TEXT, HorizontalAlignment.Center, VerticalAlignment.Top, HINT_HALF_W_CM);
    this.hint.layoutRect = Rect.create(-HINT_HALF_W_CM, HINT_HALF_W_CM, -8, 0);
    this.hint.text = HINT_TEXT;
    this.hint.getSceneObject().getTransform().setLocalPosition(new vec3(0, HINT_Y_CM, 0));
    this.hint.getSceneObject().enabled = false;

    // the reveal (built once, disabled until a roll ends)
    this.reveal = new RevealView(this.sceneObject, rack, this.baseMaterial, TEXT_SIZE_PER_CAP_CM);
    this.card = new RoundCardView(this.sceneObject, TEXT_SIZE_PER_CAP_CM);
    this.setup = new SetupView(this.sceneObject, this.baseMaterial, TEXT_SIZE_PER_CAP_CM);

    // readout: flat on the floor, its top toward the pins
    this.readout = this.makeText(this.sceneObject, "Board Readout", READOUT_CAP_CM, TEXT_RGBA, ORDER_READOUT, HorizontalAlignment.Center, VerticalAlignment.Center, 30);
    this.readout.getSceneObject().getTransform().setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.right()));
    this.readout.getSceneObject().enabled = false;

    // corner tag: head-locked by code each frame
    this.tag = this.makeText(this.sceneObject, "Corner Tag", TAG_CAP_CM, TEXT_DIM_RGBA, ORDER_TAG, HorizontalAlignment.Left, VerticalAlignment.Bottom, 0);
    // until the first frame says otherwise, the tag claims nothing about a person: scripted
    this.tag.text = tagText(true);

    // tick: spatial audio, moved to the bowler's feet when it plays
    this.tickObj = this.child(this.sceneObject, "Lock Tick");
    const a = this.tickObj.createComponent("Component.AudioComponent") as AudioComponent;
    a.audioTrack = this.tickTrack;
    a.volume = TICK_VOLUME;
    a.playbackMode = Audio.PlaybackMode.LowLatency;
    a.spatialAudio.enabled = true;
    a.setOnFinish(() => {
      this.tickFinished++;
    });
    this.tickAudio = a;

    // off-view arrow: a small light chevron, placed and turned by code each frame it shows
    this.offArrow = this.child(this.sceneObject, OFF_ARROW_NAME);
    const armv = this.offArrow.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    armv.mesh = this.makeMesh(arrowHeadMesh());
    armv.mainMaterial = this.litMat;
    armv.setRenderOrder(ORDER_OFF_ARROW);
    this.offArrow.enabled = false;
    // its chime: spatial, played from what the arrow points back to
    this.chimeObj = this.child(this.sceneObject, "Reveal Chime");
    const ca = this.chimeObj.createComponent("Component.AudioComponent") as AudioComponent;
    ca.audioTrack = CHIME_TRACK;
    ca.volume = CHIME_VOLUME;
    ca.playbackMode = Audio.PlaybackMode.LowLatency;
    ca.spatialAudio.enabled = true;
    ca.setOnFinish(() => {
      this.chimeFinished++;
    });
    this.chimeAudio = ca;

    this.built = true;
    console.log("[WimUI] built: leave rack (10 dots, name, hint), board readout, corner tag, lock tick");
  }

  /** Light the rack's dots for the pins standing and set the name. */
  setLeave(leave: number[], name: string): void {
    if (!this.built || !this.rackName) return;
    for (const d of this.dots) {
      const lit = leave.indexOf(d.pin) >= 0;
      d.rmv.mesh = lit ? (this.discRender as RenderMesh) : (this.ringRender as RenderMesh);
      d.rmv.mainMaterial = lit ? (this.litMat as Material) : (this.faintMat as Material);
    }
    this.rackName.text = name;
  }

  /** Pins whose rack dot is lit (for LEAF). */
  litPins(): number[] {
    const out: number[] = [];
    for (const d of this.dots) if (d.rmv.mainMaterial === this.litMat) out.push(d.pin);
    return out.sort((a, b) => a - b);
  }

  /**
   * One frame. `eye` and `yawDeg` lane-local; `laneOrigin` the Lane root's
   * world position (the root is never rotated); `readoutText` "" = hidden;
   * `rackOn` false hides the leave rack (the round card: no leave is up);
   * `scripted` true when a script, not a person, moves the head (the tag says so);
   * `choosing` true while nothing is locked yet (the hint under the rack shows).
   */
  render(eye: V3, yawDeg: number, hand: Hand, readoutText: string, laneOrigin: vec3, camT: Transform, rackOn: boolean = true, scripted: boolean = true, choosing: boolean = false): void {
    if (!this.built || !this.rack || !this.readout || !this.tag || !this.hint) return;
    const root = this.sceneObject.getTransform();
    root.setWorldRotation(quat.quatIdentity());
    root.setWorldPosition(laneOrigin);

    // rack: lazy follow, faces the eye (during the reveal the reveal holds it in the sentence's row)
    if (this.rack.enabled !== rackOn) this.rack.enabled = rackOn;
    const held = this.reveal !== null && this.reveal.rackHeld;
    if (held) this.rackPose = null; // re-placed on the first frame after the reveal clears
    if (!held && isFinite(eye.x) && rackNeedsReplace(this.rackPose, eye, yawDeg)) {
      const r = placeRack(eye, isFinite(yawDeg) ? yawDeg : 0, hand);
      this.rackPose = r;
      this.rackPlacements++;
      const rt = this.rack.getTransform();
      rt.setLocalPosition(new vec3(r.pos.x, r.pos.y, r.pos.z));
      const toEye = new vec3(r.eye.x - r.pos.x, r.eye.y - r.pos.y, r.eye.z - r.pos.z).normalize();
      rt.setLocalRotation(quat.lookAt(toEye, vec3.up()));
    }
    // the hint: only while the bowler is choosing (it goes at the lock; never while the reveal holds the rack)
    const ho = this.hint.getSceneObject();
    const hintOn = choosing && !held;
    if (ho.enabled !== hintOn) ho.enabled = hintOn;

    // readout
    const ro = this.readout.getSceneObject();
    const show = readoutText !== "";
    if (show) {
      const p = readoutPos(eye);
      ro.getTransform().setLocalPosition(new vec3(p.x, p.y, p.z));
      if (this.readout.text !== readoutText) this.readout.text = readoutText;
    }
    if (ro.enabled !== show) ro.enabled = show;
    if (show && !this.sizeLogged) {
      const mn = this.readout.localAabbMin(), mx = this.readout.localAabbMax();
      if (mx.y >= mn.y) this.sizeLogged = true;
      if (this.sizeLogged) console.log(`[WimUI] readout "${readoutText}" size ${this.readout.size}: local aabb x ${mn.x.toFixed(2)}..${mx.x.toFixed(2)} y ${mn.y.toFixed(2)}..${mx.y.toFixed(2)} cm`);
    }

    if (this.tickAudio && this.tickAudio.isPlaying()) this.tickPlayingFrames++;

    // corner tag, head-locked; its last words say who moves the head
    const tagWant = tagText(scripted);
    if (this.tag.text !== tagWant) this.tag.text = tagWant;
    const a = tagAnchor();
    const q = camT.getWorldRotation();
    const tt = this.tag.getSceneObject().getTransform();
    tt.setWorldPosition(camT.getWorldPosition().add(q.multiplyVec3(new vec3(a.x, a.y, a.z))));
    tt.setWorldRotation(q);
  }

  /** Show the off-view arrow at camera-space `place` (head-locked), or hide it. */
  setOffArrow(on: boolean, place: ArrowPlace | null, camT: Transform): void {
    if (!this.offArrow) return;
    if (on && place) {
      const q = camT.getWorldRotation();
      const t = this.offArrow.getTransform();
      t.setWorldPosition(camT.getWorldPosition().add(q.multiplyVec3(new vec3(place.x, place.y, place.z))));
      // the mesh points +x in its own plane; turn it about the view axis (the plane faces the eye)
      t.setWorldRotation(q.multiply(quat.angleAxis((place.angleDeg * Math.PI) / 180, vec3.forward())));
    }
    const want = on && place !== null;
    if (this.offArrow.enabled !== want) this.offArrow.enabled = want;
  }

  /** Play the reveal's chime once, from lane-local `at` (what the arrow points back to). */
  playChime(at: V3): void {
    if (!this.chimeAudio || !this.chimeObj) return;
    this.chimeObj.getTransform().setLocalPosition(new vec3(at.x, at.y, at.z));
    this.chimeAt = { x: at.x, y: at.y, z: at.z };
    this.chimeAudio.play(1);
    this.chimePlays++;
  }

  /** Play the lock tick once, from the lane at the bowler's feet (lane-local). */
  playTick(foot: V3): void {
    if (!this.tickAudio || !this.tickObj) return;
    this.tickObj.getTransform().setLocalPosition(new vec3(foot.x, foot.y, foot.z));
    this.tickAt = { x: foot.x, y: foot.y, z: foot.z };
    this.tickPlayingFrames = 0;
    this.tickAudio.play(1);
    this.tickPlays++;
    this.tickWasPlaying = this.tickAudio.isPlaying();
  }

  private child(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(parent);
    return o;
  }

  private makeText(parent: SceneObject, name: string, capCm: number, rgba: number[], order: number,
    h: HorizontalAlignment, v: VerticalAlignment, halfW: number): Text {
    const o = this.child(parent, name);
    const t = o.createComponent("Component.Text") as Text;
    t.size = capCm * TEXT_SIZE_PER_CAP_CM;
    t.textFill.color = new vec4(rgba[0], rgba[1], rgba[2], rgba[3]);
    t.depthTest = false;
    t.twoSided = false;
    t.horizontalAlignment = h;
    t.verticalAlignment = v;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    const hh = capCm * 1.5;
    t.layoutRect = h === HorizontalAlignment.Left ? Rect.create(0, 60, 0, hh) : Rect.create(-halfW, halfW, -hh, hh);
    t.setRenderOrder(order);
    return t;
  }

  private makeMaterial(rgba: number[]): Material {
    const m = this.baseMaterial.clone();
    m.mainPass.baseColor = new vec4(rgba[0], rgba[1], rgba[2], rgba[3]);
    m.mainPass.twoSided = true;
    m.mainPass.depthWrite = false;
    m.mainPass.depthTest = false;
    return m;
  }

  private makeMesh(data: UiMesh): RenderMesh {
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
