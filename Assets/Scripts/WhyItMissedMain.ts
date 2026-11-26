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
import { OFFSET_STEP, WALK_STEP, WimFlow, handText, offsetText, walkText } from "./Flow/WimFlow";
import type { Phase } from "./Flow/WimFlow";
import { placeSetup, setupNeedsReplace } from "./Setup/SetupLayout";
import { LaneBuilder } from "./Lane/LaneBuilder";
import { WimUI } from "./UI/WimUI";
import { PIN_FALL_S, ROLL_S, ballBoardAt, ballDistanceAt } from "./Spare/SpareRoll";
import type { RollResult } from "./Spare/SpareRoll";
import { BALL_DIAM_CM, GUTTER_W_CM, HALF_W_CM, boardToX } from "./Lane/LaneLayout";
import { Y_GUTTER } from "./Lane/LaneMeshes";
import { LANE_MARK_DIM, laneMarkDim } from "./Reveal/RevealLayout";
import { cardRounds, cardTable, placeCard } from "./Reveal/RoundCardLayout";
import { arrowPlace, hasMarks, markTarget, offNone, offViewPick, pinTarget } from "./Reveal/OffViewLayout";
import type { OffState } from "./Reveal/OffViewLayout";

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
  /** pins currently shown on the deck, sorted key ("6-10"); "" before the first frame */
  pinsShown = "";
  /** the flow's phase on this component's first update ("" before it): the Lens opens on SETUP */
  firstPhase: Phase | "" = "";

  /** the off-view arrow is up / this reveal's one chime has played (reset with each reveal and each leave) */
  offArrowOn = false;
  offChimed = false;
  /** session 11: the arrow's state this frame: up or not, what it points to ("pin" / "mark"), each target in or out */
  off: OffState = offNone();

  /**
   * Who moves the head this frame (session 9). False only while the camera's DeviceTracking component is on:
   * then the preview's keyboard and mouse (or a device) move it. True when it is off or missing: a script is
   * setting the pose (LEAF, the demo autopilot). The corner tag and the round card's caption are worded by it.
   */
  scripted = true;

  private camT: Transform | null = null;
  private laneT: Transform | null = null;
  private tracking: DeviceTracking | null = null;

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
    this.tracking = this.cameraObject.getComponent("Component.DeviceTracking") as DeviceTracking;
    // the Lens opens on Setup (hand, ball offset, declared walk), then round 1
    this.flow.openSetup();
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  /** Switch hands: board numbering and the mirrored leave (the lane itself does not move). */
  setHand(hand: Hand): void {
    this.flow.setHand(hand);
    this.state.hand = hand;
  }

  /** Setup: the hand toggle (the leave mirrors; the declared walk keeps its physical side). */
  setupToggleHand(): void {
    this.setHand(this.flow.state.hand === "R" ? "L" : "R");
  }

  /** Setup: ball offset one step down (-1) or up (+1). */
  setupOffset(dir: number): void {
    this.flow.setOffset(this.flow.offset + dir * OFFSET_STEP);
  }

  /** Setup: the declared walk one board further to the bowler's left (+1) or right (-1). */
  setupWalk(dirLeft: number): void {
    this.flow.setWalkLeft(this.flow.walkLeft() + dirLeft * WALK_STEP);
  }

  /** Setup's "Start": round 1, first leave. */
  startRound(): void {
    this.flow.start();
  }

  /** The "Again" button: the same leave, back to CHOOSING; the reveal clears. */
  again(): void {
    this.flow.again();
  }

  /** Lane-local ball centre `t` s after the release for roll `r` (gutter: down the gutter's middle). */
  ballAt(r: RollResult, t: number): { x: number; y: number; z: number; d: number } {
    const d = ballDistanceAt(t);
    const rad = BALL_DIAM_CM / 2;
    if (d >= r.gutterDistCm) {
      // which physical side: the low boards are the bowler's gutter side (R: +x, L: -x)
      const lowX = r.hand === "R" ? 1 : -1;
      const sx = r.gutterSide === "low" ? lowX : -lowX;
      return { x: sx * (HALF_W_CM + GUTTER_W_CM / 2), y: Y_GUTTER + rad, z: -d, d: d };
    }
    return { x: boardToX(ballBoardAt(r.laydown, r.aim, d), r.hand), y: rad, z: -d, d: d };
  }

  /**
   * The "next" button: the next leave of the round; on the round's sixth
   * reveal it opens the round card; on the card it goes on to round 2 or
   * starts over (the flow decides: Flow/WimFlow.ts nextLeave).
   */
  nextLeave(): void {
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
    this.scripted = !(this.tracking && this.tracking.enabled);
    this.flow.scripted = this.scripted;
    this.state.hand = this.flow.state.hand; // a plant may have switched hands
    updateState(this.state, { x: c.x - o.x, y: c.y - o.y, z: c.z - o.z }, { x: view.x, y: view.y, z: view.z }, getTime());
    const step = this.flow.update(this.state);
    const f = this.flow.state;
    if (this.firstPhase === "") this.firstPhase = f.phase;

    // the deck shows exactly the leave; in Setup no leave is up yet, so the deck is empty
    // (day-7 still 01: from the start pose the 10 pin sat behind the panel's "6 boards")
    const key = f.leave.join("-");
    const deckKey = f.phase === "SETUP" ? "setup" : key;
    const lane = LaneBuilder.instance;
    if (lane && lane.isBuilt() && this.pinsShown !== deckKey) {
      lane.showPins(f.phase === "SETUP" ? [] : f.leave);
      this.pinsShown = deckKey;
    }
    const ui = WimUI.instance;
    // a new leave or Again: pins upright, no ball, no reveal
    if (step.leaveChanged) {
      if (lane && lane.isBuilt()) {
        lane.resetPins();
        lane.setBall(false);
      }
      if (ui && ui.reveal) ui.reveal.clear();
      if (ui && ui.card) ui.card.hide();
    }
    // the lane's own dots and arrows dim while reveal marks are up (never for a make), full colour otherwise
    if (lane && lane.isBuilt()) {
      const up = f.phase === "REVEAL" && this.flow.roll !== null;
      lane.setMarksDim(up && this.flow.roll ? laneMarkDim(this.flow.roll.label, this.flow.revealAge(this.state.time)) : 0, LANE_MARK_DIM);
    }
    // the roll: the ball along the port's path, touched pins tip over when it reaches them
    const roll = this.flow.roll;
    if (roll && lane && lane.isBuilt() && (f.phase === "ROLLING" || step.justRevealed)) {
      const t = this.flow.rollTime(this.state.time);
      const b = this.ballAt(roll, t);
      lane.setBall(f.phase === "ROLLING" && t < ROLL_S, b.x, b.y, b.z);
      const dir = { x: boardToX(roll.aim, roll.hand) - boardToX(roll.laydown, roll.hand), z: -457.2 };
      for (const p of roll.pins) {
        if (p.touch) lane.setPinFall(p.pin, (t - p.reachS) / PIN_FALL_S, dir.x, dir.z);
      }
      if (step.justReleased) console.log(`[WhyItMissedMain] RELEASE t ${f.releaseTime.toFixed(3)} foul ${f.foul.toFixed(3)} laydown ${roll.laydown.toFixed(3)} aim ${roll.aim.toFixed(3)} standing [${roll.standing.join(",")}] label ${roll.label}`);
    }
    if (ui && ui.isBuilt()) {
      if (ui.reveal && !ui.reveal.onAgain) {
        ui.reveal.onAgain = () => this.again();
        ui.reveal.onNext = () => this.nextLeave();
      }
      if (step.justRevealed && roll && ui.reveal) {
        ui.reveal.start(roll, this.state.camLocal, this.state.yawDeg);
        console.log(`[WhyItMissedMain] REVEAL ${roll.label}: "${roll.sentence}"${roll.next ? ` / "${roll.next}"` : ""}`);
      }
      if (f.phase === "REVEAL" && ui.reveal) ui.reveal.update(this.flow.revealAge(this.state.time));
      // off-view (session 11: what it points to): while a miss's marks are up and the mark the sentence names is
      // outside the view, a small arrow at the edge of the view points back to the reveal: to the standing pin
      // (where the two lines end) if that is outside too, else to the named mark. One chime, once per reveal,
      // from the thing the arrow first points to. Never before the roll, never for a make.
      if (step.leaveChanged || step.justRevealed) {
        this.off = offNone();
        this.offArrowOn = false;
        this.offChimed = false;
      }
      if (f.phase === "REVEAL" && roll && hasMarks(roll)) {
        const inv = this.camT.getInvertedWorldTransform();
        const toCam = (p: { x: number; y: number; z: number }): { x: number; y: number; z: number } => {
          const c = inv.multiplyPoint(new vec3(o.x + p.x, o.y + p.y, o.z + p.z));
          return { x: c.x, y: c.y, z: c.z };
        };
        const mark = markTarget(roll);
        const pin = pinTarget(roll);
        const camMark = toCam(mark.p), camPin = toCam(pin);
        this.off = offViewPick(this.off, camMark, camPin);
        this.offArrowOn = this.off.on;
        ui.setOffArrow(this.off.on, this.off.on ? arrowPlace(this.off.what === "pin" ? camPin : camMark) : null, this.camT);
        if (this.off.on && !this.offChimed) {
          this.offChimed = true;
          const tgt = this.off.what === "pin" ? pin : mark.p;
          ui.playChime(tgt);
          const name = this.off.what === "pin" ? "the standing pin" : mark.where === "arrows" ? "the dot at the arrows" : "the dots row";
          console.log(`[WhyItMissedMain] OFF-VIEW: the named mark (${mark.where}) is outside the view; arrow up, pointing to ${name}; chime from (${tgt.x.toFixed(1)}, ${tgt.y.toFixed(1)}, ${tgt.z.toFixed(1)})`);
        }
      } else {
        this.off = offNone();
        this.offArrowOn = false;
        ui.setOffArrow(false, null, this.camT);
      }
      // the round card: the reveal clears, the table stands in the sentence's place, the one button beside it
      if (step.cardOpened && ui.reveal && ui.card) {
        ui.reveal.clear();
        const rounds = cardRounds(f.round);
        const table = cardTable(this.flow.tally, rounds);
        ui.card.show(table, placeCard(this.state.camLocal, this.state.yawDeg, rounds.length), this.state.camLocal);
        const bp = ui.card.buttonPlace();
        if (bp) ui.reveal.showNextAlone(bp.pos, bp.rot);
        console.log(`[WhyItMissedMain] ROUND CARD after round ${f.round}${table.caption ? ` ("${table.caption}")` : ""}: ` + table.rows.filter((r) => r.label !== "" && r.cells[0] !== "").map((r) => `${r.label} ${r.cells.join(" / ")}`).join("; "));
      }
      if (ui.reveal) ui.reveal.setNextLabel(this.flow.nextLabel());
      if (step.leaveChanged || ui.litPins().join("-") !== key) ui.setLeave(f.leave, f.leaveName);
      if (step.justLocked) {
        ui.playTick({ x: this.state.camLocal.x, y: 0, z: this.state.camLocal.z });
        // log only (nothing is drawn at the lock)
        console.log(`[WhyItMissedMain] LOCKED t ${f.lockTime.toFixed(3)} start ${f.start.toFixed(3)} aim ${f.aim.toFixed(3)} (${f.hand}, ${f.leaveName})`);
      }
      // Setup: the panel alone (no rack, no readout); it follows lazily and shows the flow's own values
      if (ui.setup) {
        const s = ui.setup;
        if (!s.actions) {
          s.actions = {
            onHand: () => this.setupToggleHand(), onOffset: (d: number) => this.setupOffset(d),
            onWalk: (d: number) => this.setupWalk(d), onStart: () => this.startRound(),
          };
        }
        const on = f.phase === "SETUP";
        if (on) {
          if (isFinite(this.state.camLocal.x) && (!s.isUp() || setupNeedsReplace(s.pose, this.state.camLocal, this.state.yawDeg, this.state.pitchDeg))) {
            s.place(placeSetup(this.state.camLocal, isFinite(this.state.yawDeg) ? this.state.yawDeg : 0, this.state.pitchDeg));
          }
          s.setValues(handText(f.hand), offsetText(this.flow.offset, f.hand), walkText(this.flow.declaredWalk, f.hand));
        }
        s.setShown(on);
      }
      ui.render(this.state.camLocal, this.state.yawDeg, f.hand, f.readout, o, this.camT, f.phase !== "ROUND_CARD" && f.phase !== "SETUP", this.scripted, f.phase === "CHOOSING");
    }
  }
}
