// s14 (film take, not a criterion; 3 Dec 2026, film v2): ONE scripted round for the demo film's screen
// recording, paced for a camera. It uses only what the other scenarios use: the planting API
// (flow.plantRoundCase on the leave the round deals), the head pose set by the scenario (DeviceTracking off,
// so the corner tag reads "scripted walk (test)"), LEAF's simulated hand pinching the SIK buttons, and the
// c1 allow-list frame audit until each reveal. No Lens logic is changed or called beyond that.
//   Setup (held 4 s) -> pinch Start
//   leave 1, 10 pin, C219 DRIFT: look down at the feet, the readout steps 30 -> 31, the view swings up onto
//            the arrow, hold still -> lock (tick), walk, release, the roll seen at 20 deg down, the reveal held
//   leave 2, 7 pin, C159 AIM        leave 3, 6 pin, C121 MADE
//   leave 4, 4 pin, C075 DRIFT: the head turns 40 deg right (off-view arrow + chime), then back
//   leave 5, 3-9, C272 START        leave 6, 2-8, C242 DRIFT -> See round -> the card held 8 s
// Prints "[S14] EV <name> t <Lens time>" at every event the film cuts on. Preview only; LEAF's own overlay is
// off for the whole take.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { LeafHandInteractor } from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { EYE_CM, Head, leafBanner } from "./WimProbe";
import { FrameAudit, camLocal, ownX } from "./WimAudit";
import { RoundPlayer, caseLabel, OWN_CAPTION } from "./WimRound";
import { SetupView } from "../../Scripts/Setup/SetupView";
import { WimUI } from "../../Scripts/UI/WimUI";
import { START_Z_CM, HOLD_S, WALK_S, yawToAim } from "../../Scripts/Flow/Autopilot";
import { boardToX } from "../../Scripts/Lane/LaneLayout";

const IDS = ["C219", "C159", "C121", "C075", "C272", "C242"];
const B_START = "Setup Start Button";
const WALK_PITCH = -28;
const LOOK_PITCH = -20;
const FEET_PITCH = -62;

@component
export class S14FilmTake extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const p = new RoundPlayer(a, "S14");
    const main = h.main;
    const flow = main.flow;
    const ui = WimUI.instance as WimUI;
    const T0 = h.state.time;
    const ev = (name: string): void => print(`[S14] EV ${name} t ${(h.state.time - T0).toFixed(3)} lens ${h.state.time.toFixed(3)} frame ${h.state.frame}`);
    // pose now, tween to a target pose over `secs` (linear), every Lens update audited
    let cur = { x: 0, z: START_Z_CM, yaw: 0, pitch: 0 };
    const put = async (x: number, z: number, yaw: number, pitch: number): Promise<void> => {
      cur = { x: x, z: z, yaw: yaw, pitch: pitch };
      h.set(x, EYE_CM, z, yaw, pitch);
      await a.frame();
    };
    const tween = async (x: number, z: number, yaw: number, pitch: number, secs: number): Promise<void> => {
      const s0 = { ...cur };
      const t0 = h.state.time;
      while (true) {
        const f = Math.min((h.state.time - t0) / secs, 1);
        await put(s0.x + (x - s0.x) * f, s0.z + (z - s0.z) * f, s0.yaw + (yaw - s0.yaw) * f, s0.pitch + (pitch - s0.pitch) * f);
        if (f >= 1) break;
      }
    };
    /** the same tween with smoothstep easing (zero speed at both ends), one pose per Lens update */
    const tweenE = async (x: number, z: number, yaw: number, pitch: number, secs: number): Promise<void> => {
      const s0 = { ...cur };
      const t0 = h.state.time;
      while (true) {
        const l = Math.min((h.state.time - t0) / secs, 1);
        const f = l * l * (3 - 2 * l);
        await put(s0.x + (x - s0.x) * f, s0.z + (z - s0.z) * f, s0.yaw + (yaw - s0.yaw) * f, s0.pitch + (pitch - s0.pitch) * f);
        if (l >= 1) break;
      }
    };
    const hold = async (secs: number): Promise<void> => {
      const t0 = h.state.time;
      while (h.state.time - t0 < secs) await put(cur.x, cur.z, cur.yaw, cur.pitch);
    };
    /** keep moving so nothing locks (a head still for 1 s locks): a continuous to-and-fro along the lane,
     *  +-1.8 cm in z at 9 cm/s (the board under the feet does not change), x and the heading held */
    const sway = async (x: number, secs: number): Promise<void> => {
      const t0 = h.state.time;
      const z0 = START_Z_CM;
      let maxStill = 0;
      while (h.state.time - t0 < secs) {
        const u = ((h.state.time - t0) * 9) % 7.2; // 0..7.2 cm of travel per period
        const dz = u < 3.6 ? -1.8 + u : 1.8 - (u - 3.6);
        await put(x, z0 + dz, cur.yaw, cur.pitch);
        maxStill = Math.max(maxStill, flow.state.stillFor);
      }
      await put(x, z0, cur.yaw, cur.pitch);
      print(`[S14] sway at x ${x.toFixed(2)} for ${secs} s: longest still window ${maxStill.toFixed(3)} s, phase ${flow.state.phase}, camera x ${camLocal(h).x.toFixed(2)}`);
    };
    let chimes = 0;
    let prevChimed = false;
    const phaseWas: string[] = [];
    let lastPhase = "";
    a.each = () => {
      const ph = flow.state.phase;
      if (ph !== lastPhase) {
        lastPhase = ph;
        phaseWas.push(ph);
        ev("phase " + ph + (ph === "LOCKED" ? " (tick plays this frame)" : ""));
      }
      if (main.offChimed && !prevChimed) {
        chimes++;
        ev("chime (off-view arrow up, pointing to " + main.off.what + ")");
      }
      prevChimed = main.offChimed;
    };
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[S14] FAIL ${name} ${d}`);
      }
    };
    const waitPhase = async (ph: string, maxS: number): Promise<boolean> => {
      const t0 = h.state.time;
      while (flow.state.phase !== ph && h.state.time - t0 < maxS) await put(cur.x, cur.z, cur.yaw, cur.pitch);
      return flow.state.phase === ph;
    };
    /** one leave: plant the case, (optionally) the feet look with the readout stepping, lock, walk, roll, reveal */
    const leave = async (i: number, feet: boolean): Promise<string> => {
      const id = IDS[i];
      const pl = flow.plantRoundCase(id);
      check(`leave ${i + 1}: ${id} planted on the dealt leave`, pl !== null);
      if (!pl) return "?";
      ev(`leave ${i + 1} ${id} ${flow.state.leaveName} (case ${caseLabel(id)})`);
      const hand = "R";
      const xs = boardToX(pl.start, hand);
      const yaw = yawToAim(xs, START_Z_CM, pl.aim, hand);
      if (feet) {
        // the readout under the feet: one board to the left of the plan, then a step onto it
        const xPrev = boardToX(pl.start - 1, hand);
        // film take 2 (3 Dec, Roma: the rack jittered in the swing-up): no to-and-fro sway any more. While looking at the
        // feet the head is turned 7 deg off the aim, so its heading crosses the arrows off the lane (outside the lock
        // zone) and nothing can lock; the step 30 -> 31 and the swing up are smooth (smoothstep) per-frame tweens, the
        // swing 1.2 s instead of 0.45 s; the head reaches the start pose at the end of the swing, so it locks 1 s later.
        const YOFF = 7;
        await put(xPrev, START_Z_CM, yaw + YOFF, FEET_PITCH);
        ev(`feet look, readout ${(ui.readout as Text).text}`);
        await hold(1.8);
        await tweenE(xs, START_Z_CM, yaw + YOFF, FEET_PITCH, 0.6);
        ev(`readout now ${(ui.readout as Text).text}`);
        await hold(1.2);
        check("feet look: still CHOOSING (nothing locked off the aim)", flow.state.phase === "CHOOSING", flow.state.phase);
        ev("swing up to the arrow");
        await tweenE(xs, START_Z_CM, yaw, WALK_PITCH, 1.2);
        ev("swing done");
      } else {
        await put(xs, START_Z_CM, yaw, WALK_PITCH);
      }
      const locked = await waitPhase("LOCKED", 3);
      check(`leave ${i + 1}: locks`, locked);
      check(`leave ${i + 1}: locked start = case start`, Math.abs(flow.state.start - pl.start) < 0.01, `${flow.state.start} vs ${pl.start}`);
      await hold(Math.max(0, HOLD_S - 1.0) + 0.4);
      ev("walk");
      await tween(boardToX(pl.foul, hand), 0, yaw, WALK_PITCH, WALK_S);
      const rolled = await waitPhase("ROLLING", 2);
      check(`leave ${i + 1}: releases`, rolled);
      await tween(cur.x, cur.z, cur.yaw, LOOK_PITCH, 0.5);
      const revealed = await waitPhase("REVEAL", 5);
      const roll = flow.roll;
      check(`leave ${i + 1}: reveal, label = case`, revealed && roll !== null && roll.label === caseLabel(id), roll ? roll.label : "none");
      print(`[S14] leave ${i + 1} ${id}: label ${roll ? roll.label : "?"}, sentence "${ui.reveal ? ui.reveal.sentence.text.replace(/\n/g, " / ") : ""}"`);
      return roll ? roll.label : "?";
    };

    print(`[S14] LEAF overlay off for the take: ${leafBanner(false)} object(s)`);
    try {
      ev("start");
      main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      flow.openSetup();
      await put(ownX(20, "R"), START_Z_CM, 0, -6);
      await a.frames(4);
      check("Setup is up", flow.state.phase === "SETUP");
      check(`the corner tag says "scripted walk (test)"`, (ui.tag as Text).text.indexOf("scripted walk (test)") >= 0, (ui.tag as Text).text);
      ev("setup held");
      await hold(4);
      const s = ui.setup as SetupView;
      const n0 = s.presses[B_START];
      ev("pinch Start");
      await LeafHandInteractor.get("right").trigger(findInteractableByName(B_START, undefined, true) as any);
      for (let k = 0; k < 3; k++) await nextFrame();
      await a.frame();
      check("Start: one press", s.presses[B_START] === n0 + 1);
      check("Start: round 1, the 10 pin, CHOOSING", flow.state.phase === "CHOOSING" && flow.state.round === 1 && flow.state.rhLeave.join("-") === "10", `${flow.state.phase} ${flow.state.rhLeave.join("-")}`);
      // keep the head moving from the pinch on (a still head locks a second after Start)
      const labels: string[] = [];
      // leave 1: the full walk-through
      labels.push(await leave(0, true));
      ev("reveal hold (look at the lines and the sentence)");
      await hold(7);
      // leave 2: aim miss
      ev("pinch Next leave");
      await p.pressNext(true);
      labels.push(await leave(1, false));
      await hold(3.5);
      // leave 3: made
      ev("pinch Next leave");
      await p.pressNext(true);
      labels.push(await leave(2, false));
      await hold(3);
      // leave 4: drift, look away 40 deg right, then back
      ev("pinch Next leave");
      await p.pressNext(true);
      labels.push(await leave(3, false));
      await hold(2.5);
      const yawBack = cur.yaw;
      const chimes0 = chimes;
      ev("look away 40 deg right");
      await tween(cur.x, cur.z, yawBack + 40, -28, 0.5);
      await hold(2.5);
      check("leave 4: the off-view arrow is up while looking away", main.offArrowOn === true);
      check("leave 4: the chime played once", main.offChimed === true && chimes === chimes0 + 1, `${chimes0} -> ${chimes}`);
      ev("turn back");
      await tween(cur.x, cur.z, yawBack, LOOK_PITCH, 0.6);
      await hold(2);
      check("leave 4: the arrow is down after turning back", main.offArrowOn === false);
      // leave 5: start miss
      ev("pinch Next leave");
      await p.pressNext(true);
      labels.push(await leave(4, false));
      await hold(3.5);
      // leave 6
      ev("pinch Next leave");
      await p.pressNext(true);
      labels.push(await leave(5, false));
      await hold(2.5);
      check(`button reads "See round"`, p.view.nextText.text === "See round", p.view.nextText.text);
      ev("pinch See round");
      await p.pressNext(true);
      await a.frames(3);
      check("the round card is up", flow.state.phase === "ROUND_CARD" && p.card.isUp());
      check(`the card carries "${OWN_CAPTION}"`, p.card.caption.text === OWN_CAPTION, p.card.caption.text);
      const col = p.drawnColumn(0);
      print(`[S14] card column [${col.join(" | ")}], labels ${labels.join(", ")}`);
      ev("card held");
      await hold(8);
      ev("end");
      print(`[S14] phases ${phaseWas.join(">")}`);
      print(`[S14] audited ${a.stats.frames} frames (${a.revealFrames} in REVEAL, ${a.cardFrames} on the card, ${a.setupFrames} in Setup); allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[S14] FAIL ${f}`);
      print(`[S14] checks failed: ${bad + p.bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad + p.bad).toBe(0);
    } finally {
      flow.startOver();
      flow.plantLeave([10], "R");
      h.release();
      leafBanner(true);
    }
  }
}
