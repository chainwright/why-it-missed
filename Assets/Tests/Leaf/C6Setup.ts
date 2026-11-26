// c6 (session 8, plan must-item 8): the Setup panel. Preview only.
// Checked, from the drawn objects and the flow:
// - the Lens opens on SETUP (the phase on the main component's first update);
// - in SETUP only the lane (no pins: no leave is up yet), the panel and the
//   corner tag are drawn: no rack, no readout, no reveal, no card, and no lock happens while
//   standing still for 1.3 s on a lockable spot;
// - the panel's words equal the test's own copy. Session 9: three sentences a
//   bowler understands ("Right-handed", "Ball lands 6 boards right of my slide
//   foot", "I usually walk straight") instead of the labels "Hand / Ball
//   offset / My walk"; three notes, the second marking the board numbers as
//   not coach-checked, the third the stand-in line;
// - from the start pose at a level look every text and all six buttons are
//   inside the frame (margin 0.04) and none overlaps another; the panel is
//   120 cm ahead, its top 2 deg above eye level, facing the eye; letter sizes;
// - pinches by LEAF's simulated hand (LeafHandInteractor) on the SIK buttons "+", "-", "<", ">", "Switch":
//   one press each, the value text and the flow's number change by one step;
//   limits clamp (4..8 boards, 5 boards either way);
// - "Switch" mirrors the leave (10 pin -> a left-hander's 7 pin; the deck stays empty until Start),
//   keeps the declared walk on its physical side and stays in SETUP;
// - lazy follow: 10 cm of step keeps the panel, 40 cm or a 25 deg turn
//   re-places it; a look 28 deg down re-places it wholly inside the frame;
// - "Start" (a pinch by LEAF's simulated hand): CHOOSING on round 1's first leave, the panel gone,
//   the rack and the readout back;
// - the settings reach the roll: with offset 7 and a declared walk of 2 boards
//   left, the declared walk onto the stand board is MADE with laydown = foul - 7
//   and the plan start = stand - 2; walking straight instead is named by the
//   test's own diagnose(offset 7, expected drift 2), and the default settings
//   would have said something else.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { LeafHandInteractor } from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { EYE_CM, Head, fmt } from "./WimProbe";
import { FrameAudit, camLocal, deckPins, enabledVisuals, ownX } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { apart, inside, localRect, rs, textHeightCm, textRect, textWidthCm, union } from "./WimRects";
import type { Rect4 } from "./WimRects";
import { SetupView } from "../../Scripts/Setup/SetupView";
import { recommend } from "../../Scripts/Spare/SpareSystem";
import { diagnose, sentence, spoken } from "../../Scripts/Spare/SpareCauses";

// own copy of the panel's words and button names
const OWN_NOTE_1 = "Hold the target, move your feet about 2 boards per pin.";
const OWN_NOTE_2 = "Board numbers are our geometry, not yet coach-checked. Move your target instead and it will read as an aim miss.";
const OWN_NOTE_3 = "Stand-in lane and centre. On a real lane, two pinches would pin it to the boards.";
// own copy of the three sentences (line breaks read as spaces)
const ownHand = (right: boolean): string => (right ? "Right-handed" : "Left-handed");
const ownBall = (n: number, right: boolean): string => `Ball lands ${n} boards ${right ? "right" : "left"} of my slide foot`;
const ownWalk = (n: number, side: string): string => (n === 0 ? "I usually walk straight" : `I usually drift ${n} board${n === 1 ? "" : "s"} ${side}`);
const B_START = "Setup Start Button", B_HAND = "Setup Hand Button", B_MINUS = "Setup Offset Minus Button", B_PLUS = "Setup Offset Plus Button";
const B_LEFT = "Setup Walk Left Button", B_RIGHT = "Setup Walk Right Button";
const SMALL = [B_HAND, B_MINUS, B_PLUS, B_LEFT, B_RIGHT];
const R2D = 180 / Math.PI;

@component
export class C6Setup extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const ui = a.ui;
    const main = h.main;
    const flow = main.flow;
    const s = ui.setup as SetupView;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C6] FAIL ${name} ${d}`);
      }
    };
    const val = (i: number): string => s.values[i].text.replace(/\n/g, " ");
    const values = (): string => [0, 1, 2].map(val).join(" | ");
    const press = async (name: string): Promise<void> => {
      const n0 = s.presses[name];
      await LeafHandInteractor.get("right").trigger(findInteractableByName(name, undefined, true) as any);
      for (let i = 0; i < 3; i++) await nextFrame();
      await a.frame();
      check(`${name}: one press per pinch`, s.presses[name] === n0 + 1, `${n0} -> ${s.presses[name]}`);
    };
    const rects = (): { n: string; r: Rect4 }[] => {
      const out: { n: string; r: Rect4 }[] = [];
      for (const t of s.values.concat(s.notes)) out.push({ n: t.getSceneObject().name, r: textRect(h, t) });
      for (const n of Object.keys(s.buttons)) {
        const b = s.buttons[n];
        const w = n === B_START ? 11 : 7, hh = n === B_START ? 10 : 7;
        out.push({ n: n, r: localRect(h, b.obj, -w / 2, -hh / 2, w / 2, hh / 2) });
      }
      return out;
    };
    const drawnCheck = (tag: string): Rect4 => {
      const all = rects();
      const box = union(all.map((q) => q.r));
      const clash: string[] = [];
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (!apart(all[i].r, all[j].r)) clash.push(all[i].n + " x " + all[j].n);
      check(`${tag}: 6 texts (3 sentences, 3 notes) and 6 buttons`, all.length === 12, String(all.length));
      check(`${tag}: everything inside the frame, margin 0.04`, inside(box, 0.04), rs(box));
      check(`${tag}: nothing overlaps`, clash.length === 0, clash.slice(0, 4).join("; "));
      return box;
    };
    try {
      print(`[C6] phase on the Lens's first update: ${main.firstPhase}`);
      check("the Lens opens on SETUP", main.firstPhase === "SETUP", main.firstPhase);
      // a known state: right-handed, defaults, Setup open, the start pose at a level look
      main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      flow.openSetup();
      await h.go(ownX(20, "R"), EYE_CM, 430, 0, 0, 2);
      await a.frames(4);

      // ---- what is drawn
      check("phase SETUP", flow.state.phase === "SETUP", flow.state.phase);
      check("panel drawn", s.root.isEnabledInHierarchy && s.isUp());
      check("no rack, no readout, no reveal, no card", !(ui.rack as SceneObject).isEnabledInHierarchy && !(ui.readout as Text).getSceneObject().isEnabledInHierarchy
        && !!ui.reveal && !ui.reveal.root.enabled && !ui.reveal.againObj.isEnabledInHierarchy && !ui.reveal.nextObj.isEnabledInHierarchy && !!ui.card && !ui.card.isUp());
      const allowed = ["Lane/", "UI/Setup Panel/", "UI/Corner Tag"];
      const extra = enabledVisuals(a.laneRoot).concat(enabledVisuals(a.uiRoot)).filter((p) => !allowed.some((q) => p.indexOf(q) === 0));
      check("nothing else is drawn", extra.length === 0, extra.join(","));
      check("round 1's first leave is dealt (10 pin) but the deck is empty until Start", deckPins().length === 0 && flow.state.leave.join("-") === "10" && flow.state.round === 1 && flow.state.leaveIndex === 0, deckPins().join("-"));
      // ---- words
      const notes = s.notes.map((t) => t.text.replace(/\n/g, " "));
      print(`[C6] sentences [${values()}] notes ["${notes.join('" / "')}"]`);
      check("defaults, in a bowler's words", values() === [ownHand(true), ownBall(6, true), ownWalk(0, "")].join(" | ") && flow.offset === 6 && flow.declaredWalk === 0 && flow.state.hand === "R", values());
      check("no panel word a bowler would not know (offset, my walk, call that aim)", !/offset|my walk|call that aim/i.test(values() + " " + notes.join(" ")), values());
      check("three notes: the system line, the not-coach-checked line, the stand-in line", notes.length === 3 && notes[0] === OWN_NOTE_1 && notes[1] === OWN_NOTE_2 && notes[2] === OWN_NOTE_3, notes.join(" / "));
      const btnLabels = [B_HAND, B_MINUS, B_PLUS, B_LEFT, B_RIGHT, B_START].map((n) => s.buttons[n].label.text).join(" ");
      check("button labels", btnLabels === "Switch - + < > Start", btnLabels);
      // ---- place and size
      const box = drawnCheck("level look");
      const pose = s.pose;
      const eye = camLocal(h);
      const tp = s.root.getTransform().getLocalPosition();
      const floorD = Math.hypot(tp.x - eye.x, tp.z - eye.z);
      const topUp = Math.atan2(tp.y - eye.y, floorD) * R2D;
      const nrm = s.root.getTransform().getWorldRotation().multiplyVec3(new vec3(0, 0, 1));
      const centre = pose ? new vec3(pose.centre.x, pose.centre.y, pose.centre.z) : new vec3(0, 0, 0);
      const toEye = new vec3(eye.x - centre.x, eye.y - centre.y, eye.z - centre.z).normalize();
      const capLabel = textHeightCm(s.values[2]); // "I usually walk straight": one line, with the y's and g's descenders
      const capNote = textHeightCm(s.notes[0]);
      const note2H = textHeightCm(s.notes[1]);
      const bottom = Math.min(...s.notes.map((t) => t.getSceneObject().getTransform().getLocalPosition().y + t.localAabbMin().y));
      print(`[C6] panel: ${fmt(floorD, 2)} cm ahead, top ${fmt(topUp, 2)} deg above eye level, facing the eye ${fmt(nrm.dot(toEye), 4)}; screen box ${rs(box)}; ` +
        `one sentence line ${fmt(capLabel, 2)} cm tall, sentence blocks ${s.values.map((t) => fmt(textWidthCm(t), 1) + " x " + fmt(textHeightCm(t), 1)).join(" / ")} cm, ` +
        `notes ${s.notes.map((t) => fmt(textWidthCm(t), 1)).join("/")} cm; note heights ${fmt(capNote, 2)} / ${fmt(note2H, 2)} cm; drawn bottom ${fmt(bottom, 2)} cm under the top`);
      check("120 cm ahead on the heading", Math.abs(floorD - 120) < 0.5 && Math.abs(tp.x - eye.x) < 0.5, fmt(floorD, 2));
      check("top 2 deg above eye level", Math.abs(topUp - 2) < 0.2, fmt(topUp, 2));
      check("faces the eye", nrm.dot(toEye) > 0.999, fmt(nrm.dot(toEye), 4));
      check("a sentence line (2.0 cm letters, with descenders) is 2.0 to 2.9 cm tall", capLabel >= 2.0 && capLabel <= 2.9, fmt(capLabel, 2));
      check("every sentence fits its 26 cm cell and its 7 cm row", s.values.every((t) => textWidthCm(t) <= 26 && textHeightCm(t) <= 7), s.values.map((t) => fmt(textWidthCm(t), 1) + "x" + fmt(textHeightCm(t), 1)).join(" "));
      check("notes fit the panel's 57 cm and the height kept for them", s.notes.every((t) => textWidthCm(t) <= 57) && -bottom <= 37.9 + 0.3, fmt(-bottom, 2));
      check("note cap about 2 cm (a line with descenders: 2.0 to 2.8 cm tall)", capNote >= 2.0 && capNote <= 2.8, fmt(capNote, 2));

      // ---- no lock in SETUP: stand still 1.3 s on a lockable spot, looking down the lane
      const ticks0 = flow.state.tickCount;
      await h.go(ownX(31, "R"), EYE_CM, 430, 0, -28, 2);
      await a.hold(1.3);
      check("standing still in SETUP locks nothing", flow.state.phase === "SETUP" && flow.state.tickCount === ticks0 && isNaN(flow.state.start), flow.state.phase);
      check("no readout in SETUP", !(ui.readout as Text).getSceneObject().isEnabledInHierarchy && flow.state.readout === "");
      // ...and at that look (28 deg down) the panel was re-placed wholly inside the frame
      const boxDown = drawnCheck("28 deg down");
      print(`[C6] 28 deg down: top ${fmt(s.pose ? s.pose.topUpDeg : NaN, 2)} deg above eye level, screen box ${rs(boxDown)}, placements ${s.placements}`);
      await h.go(ownX(20, "R"), EYE_CM, 430, 0, 0, 2);
      await a.frames(3);
      check("back at a level look: top 2 deg up again", !!s.pose && Math.abs(s.pose.topUpDeg - 2) < 1e-6, s.pose ? fmt(s.pose.topUpDeg, 2) : "");

      // ---- lazy follow
      const p0 = s.placements;
      await h.go(ownX(20, "R") + 10, EYE_CM, 430, 0, 0, 2);
      await a.frames(2);
      check("10 cm of step: the panel stays", s.placements === p0, `${p0} -> ${s.placements}`);
      await h.go(ownX(20, "R") + 40, EYE_CM, 430, 0, 0, 2);
      await a.frames(2);
      check("40 cm of step: re-placed", s.placements === p0 + 1, `${p0} -> ${s.placements}`);
      await h.go(ownX(20, "R") + 40, EYE_CM, 430, 25, 0, 2);
      await a.frames(2);
      check("25 deg of turn: re-placed, still in frame", s.placements === p0 + 2 && inside(union(rects().map((q) => q.r)), 0.04), `${p0} -> ${s.placements}`);
      await h.go(ownX(20, "R"), EYE_CM, 430, 0, 0, 2);
      await a.frames(3);

      // ---- pinches by LEAF's simulated hand
      await press(B_PLUS);
      check("+ : the ball lands 7 boards right", flow.offset === 7 && val(1) === ownBall(7, true), `${flow.offset} "${val(1)}"`);
      await press(B_MINUS);
      await press(B_MINUS);
      check("- - : the ball lands 5 boards right", flow.offset === 5 && val(1) === ownBall(5, true), `${flow.offset} "${val(1)}"`);
      await press(B_LEFT);
      await press(B_LEFT);
      check("< < : 2 left, declared walk +2 (right-hander: boards grow to the left)", flow.declaredWalk === 2 && val(2) === ownWalk(2, "left"), `${flow.declaredWalk} "${val(2)}"`);
      await press(B_RIGHT);
      check("> : 1 board left", flow.declaredWalk === 1 && val(2) === ownWalk(1, "left"), `${flow.declaredWalk} "${val(2)}"`);
      await press(B_HAND);
      await a.frames(2);
      print(`[C6] after Switch: values [${values()}], hand ${flow.state.hand}, leave ${flow.state.leave.join("-")} (rh ${flow.state.rhLeave.join("-")}), deck ${deckPins().join("-")}, declared walk ${flow.declaredWalk}, phase ${flow.state.phase}`);
      check("Switch: Left, the leave mirrored (a left-hander's 7 pin), the deck still empty, still SETUP", flow.state.hand === "L" && val(0) === ownHand(false) && val(1) === ownBall(5, false) && flow.state.leave.join("-") === "7" && deckPins().length === 0 && flow.state.rhLeave.join("-") === "10" && flow.state.phase === "SETUP");
      check("Switch: the walk stays 1 board left (declared -1 in a left-hander's boards); the ball now lands LEFT of the slide foot", flow.declaredWalk === -1 && val(2) === ownWalk(1, "left"), `${flow.declaredWalk} "${val(2)}" "${val(1)}"`);
      check("still nothing but the panel", !(ui.rack as SceneObject).isEnabledInHierarchy && s.root.isEnabledInHierarchy);
      // limits, through the Lens's own handlers (no need for 20 pinches)
      for (let i = 0; i < 12; i++) main.setupOffset(1);
      for (let i = 0; i < 12; i++) main.setupWalk(-1);
      await a.frames(2);
      const hi = `${flow.offset} "${val(1)}" / ${flow.declaredWalk} "${val(2)}"`;
      check("limits up: 8 boards, 5 right", flow.offset === 8 && val(1) === ownBall(8, false) && flow.declaredWalk === 5 && val(2) === ownWalk(5, "right"), hi);
      for (let i = 0; i < 12; i++) main.setupOffset(-1);
      for (let i = 0; i < 12; i++) main.setupWalk(1);
      await a.frames(2);
      const lo = `${flow.offset} "${val(1)}" / ${flow.declaredWalk} "${val(2)}"`;
      check("limits down: 4 boards, 5 left", flow.offset === 4 && val(1) === ownBall(4, false) && flow.declaredWalk === -5 && val(2) === ownWalk(5, "left"), lo);
      print(`[C6] limits: up ${hi}; down ${lo}`);
      drawnCheck("widest values");

      // ---- settings for the roll: right-handed, offset 7, walk 2 left; then Start (a pinch by LEAF's simulated hand)
      main.setupToggleHand();
      flow.setOffset(7);
      flow.setWalkLeft(2);
      await a.frames(2);
      check("set for the roll: right-handed, 7 boards, 2 left", values() === [ownHand(true), ownBall(7, true), ownWalk(2, "left")].join(" | ") && flow.declaredWalk === 2, values());
      // Session 11: read what Start leads to on the FIRST Lens update after it, not after the pinch has ended.
      // LEAF's pinch goes on for about a second after the button fires, and the head stands still through it,
      // so the dwell lock (1.0 s still) can lock the 10 pin before the pinch is over: the check used to read
      // the phase three frames after the pinch, 0.1 to 0.2 s before that lock, and on 26 Nov 2026 09:54 it
      // read it 0.1 s after (FAILED, "phase LOCKED"). That a pinch on Start while standing still locks the
      // first leave a second later is the Lens's behaviour (no grace after a press); it is reported here.
      const first = { seen: false, phase: "", round: 0, leaf: -1, leave: "", deck: "", panel: true, rack: false, readout: false, t: 0 };
      const watch = this.createEvent("UpdateEvent");
      watch.bind(() => {
        if (first.seen || flow.state.phase === "SETUP") return;
        first.seen = true;
        first.phase = flow.state.phase;
        first.round = flow.state.round;
        first.leaf = flow.state.leaveIndex;
        first.leave = flow.state.leave.join("-");
        first.t = h.state.time;
      });
      await press(B_START);
      await a.frames(3);
      watch.enabled = false;
      // what is drawn follows the phase one Lens update later: read it on the frames the audit saw (every one of
      // them is allow-listed: a choosing frame must show the rack, its hint and the readout, and no panel)
      first.deck = deckPins().join("-");
      first.panel = s.root.isEnabledInHierarchy;
      first.rack = (ui.rack as SceneObject).isEnabledInHierarchy;
      const lockedAfter = flow.state.phase === "LOCKED" ? flow.state.lockTime - first.t : NaN;
      print(`[C6] after Start: first phase ${first.phase}, round ${first.round} leave ${first.leaf + 1} (${first.leave}); when the pinch had ended: phase ${flow.state.phase}${isNaN(lockedAfter) ? "" : ` (the still head locked ${fmt(lockedAfter, 2)} s after Start)`}, panel ${first.panel}, rack ${first.rack}, deck ${first.deck}, readout "${flow.state.readout}"`);
      check("Start: CHOOSING, round 1 leave 1 (10 pin), now on the deck", first.seen && first.phase === "CHOOSING" && first.round === 1 && first.leaf === 0 && first.leave === "10" && first.deck === "10", `${first.phase} ${first.deck}`);
      check("Start: nothing locks sooner than the 1.0 s dwell", isNaN(lockedAfter) || lockedAfter >= 1.0 - 1e-6, fmt(lockedAfter, 3));
      check("Start: the panel is gone, the rack is back; the readout is back while choosing", !first.panel && first.rack && (flow.state.phase !== "CHOOSING" || (ui.readout as Text).getSceneObject().isEnabledInHierarchy));
      check("Start: the settings are kept", flow.offset === 7 && flow.declaredWalk === 2);

      // ---- the settings reach the roll
      const rec = recommend([10], 7);
      const start = rec.stand - 2;
      const r1 = await driveCase(a, `deal:${start}:${rec.target}:${rec.stand}`, false, 9, 0.6);
      const roll1 = flow.roll;
      print(`[C6] offset 7, walk 2 left, the declared walk ${start} -> ${rec.stand}: ${r1.phases.join(">")}, laydown ${roll1 ? fmt(roll1.laydown, 3) : "?"} (foul ${fmt(r1.ownFoul, 3)} - 7), plan start ${roll1 ? roll1.planStart : "?"}, label ${roll1 ? roll1.label : "?"}`);
      check("roll: laydown = foul - 7", !!roll1 && Math.abs(roll1.laydown - (r1.ownFoul - 7)) < 1e-3 && roll1.offset === 7);
      check("roll: plan start = stand(offset 7) - 2, MADE", !!roll1 && roll1.planStart === rec.stand - 2 && roll1.label === "MADE", roll1 ? `${roll1.planStart} ${roll1.label}` : "");
      flow.again();
      await a.frames(2);
      const r2 = await driveCase(a, `deal:${start}:${rec.target}:${start}`, false, 9, 0.6);
      const roll2 = flow.roll;
      const own = diagnose([10], r2.ownStart, r2.ownAim, r2.ownFoul, { offset: 7, expected_drift: 2 });
      const dflt = diagnose([10], r2.ownStart, r2.ownAim, r2.ownFoul, {});
      print(`[C6] same start, walked straight (${start} -> ${start}): label ${roll2 ? roll2.label : "?"} "${roll2 ? roll2.sentence : ""}" (own, offset 7 / walk 2: ${own.label}; with the defaults it would be ${dflt.label})`);
      check("roll 2: label and words = own diagnose with the Setup values", !!roll2 && roll2.label === own.label && roll2.sentence === spoken(sentence(own, "R")), roll2 ? roll2.label : "");
      check("roll 2: a miss the defaults would have read differently", own.label !== "MADE" && own.label !== dflt.label, `${own.label} vs ${dflt.label}`);

      print(`[C6] audited ${a.stats.frames} frames (${a.setupFrames} in SETUP, ${a.revealFrames} in REVEAL); allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C6] FAIL ${f}`);
      print(`[C6] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}
