// c3 (done criterion 3): stop at the foul line -> one release -> the ball
// rolls from the foul-line board minus the offset through the locked aim
// board; the pins left standing equal the port's contact() result for that
// line (and the test's own contact geometry). Preview only.
// Eight planted cases by id (Flow/Autopilot drives start -> hold -> walk ->
// stop): MADE (C217 R 10, C601 L 7), missed corner pins (C219 R 10, C603 L 7),
// gutter paths (C222 R 10, C606 L 7), doubles (C340 R 6-10: the 6 falls,
// the 10 stays; C246 R 2-8 both stay). Then C219 walked straight through
// the zone without stopping: nothing rolls.
// Every Lens update is audited: until the reveal only the c1 allow-list
// (+ the ball while it rolls) is drawn.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Head, fmt } from "./WimProbe";
import { FrameAudit, deckPins, ownX } from "./WimAudit";
import type { HandK } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { LaneBuilder } from "../../Scripts/Lane/LaneBuilder";
import { Path, contact } from "../../Scripts/Spare/SpareGeometry";

const CASES = ["C217", "C219", "C222", "C340", "C246", "C601", "C603", "C606"];
const OFFSET = 6;
const IN = 2.54;
const W_IN = 41.5;
const BW_IN = W_IN / 39;
const BOARD_CM = BW_IN * IN;
const ARROWS_CM = 15 * 12 * IN;
// own pin geometry (inches, right-hander's numbering, x from the right edge)
const LAT: { [p: number]: number } = { 1: 0, 2: 6, 3: -6, 4: 12, 5: 0, 6: -12, 7: 18, 8: 6, 9: -6, 10: -18 };
const ROWN: { [p: number]: number } = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3 };
const MIR: { [p: number]: number } = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };

function ownTouched(lay: number, aim: number, rhPin: number): boolean {
  const bx = (b: number): number => (b - 0.5) * BW_IN;
  const x0 = bx(lay), k = (bx(aim) - x0) / 180;
  const px = bx(20) + LAT[rhPin], py = 720 + ROWN[rhPin] * 12 * Math.sqrt(3) / 2;
  const d = Math.abs(px - (x0 + k * py)) / Math.sqrt(1 + k * k);
  const yc = Math.min(Math.max((py + k * (px - x0)) / (1 + k * k), 0), py);
  const inLane = (x: number): boolean => x >= 0 && x <= W_IN;
  return d <= (8.5 + 4.766) / 2 && inLane(x0) && inLane(x0 + k * yc);
}

@component
export class C3ReleaseAndRoll extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const lb = LaneBuilder.instance as LaneBuilder;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C3] FAIL ${name} ${d}`);
      }
    };
    try {
      for (const id of CASES) {
        const r = await driveCase(a, id);
        const hand = r.hand;
        // own expectations from the camera at the lock and release frames
        const lay = r.ownFoul - OFFSET;
        const rh = r.leave.map((p) => (hand === "L" ? MIR[p] : p));
        const portStand = rh.filter((p) => !contact(new Path(lay, r.ownAim), p)[0]).map((p) => (hand === "L" ? MIR[p] : p)).sort((x, y) => x - y);
        const ownStand = rh.filter((p) => !ownTouched(lay, r.ownAim, p)).map((p) => (hand === "L" ? MIR[p] : p)).sort((x, y) => x - y);
        const upright = deckPins().filter((p) => lb.isPinUpright(p));
        // ball endpoints: the first sample is the release frame (at the line); the line through it and the last on-lane sample, at the arrows
        const b0 = r.ball[0];
        let onLane = r.ball.filter((s) => Math.abs(s.x) <= W_IN * IN / 2 + 1e-6);
        const bl = onLane[onLane.length - 1];
        const xAtArrows = b0 && bl && bl.z !== b0.z ? b0.x + (bl.x - b0.x) * ((-ARROWS_CM - b0.z) / (bl.z - b0.z)) : NaN;
        const wantX0 = ownX(lay, hand as HandK), wantXa = ownX(r.ownAim, hand as HandK);
        const inGutter = r.ball.some((s) => Math.abs(s.x) > W_IN * IN / 2 + 1);
        const own0 = { lay: lay, gut: false };
        // own: does the line leave the lane before the back of the deck?
        {
          const x0 = (lay - 0.5) * BW_IN, k = ((r.ownAim - 0.5) * BW_IN - x0) / 180;
          const yEnd = 720 + 34.1875;
          own0.gut = x0 < 0 || x0 > W_IN || x0 + k * yEnd < 0 || x0 + k * yEnd > W_IN;
        }
        const lastBall = r.ball[r.ball.length - 1];
        print(`[C3] ${id} ${hand} leave ${r.leave.join("-")}: phases ${r.phases.join(">")}, releases ${r.releases}, start ${fmt(r.ownStart, 3)} aim ${fmt(r.ownAim, 3)} foul ${fmt(r.ownFoul, 3)} (case ${r.start}/${r.aim}/${r.foul}); ` +
          `release ${fmt(r.releaseT - r.stopT, 3)} s after the stop pose, ${fmt(r.releaseT - r.stillFromT, 3)} s after standing still (max dt ${fmt(r.maxDt * 1000, 1)} ms); ` +
          `ball at the line x ${fmt(b0 ? b0.x : NaN, 2)} z ${fmt(b0 ? b0.z : NaN, 2)} (own ${fmt(wantX0, 2)}), at the arrows x ${fmt(xAtArrows, 2)} (own ${fmt(wantXa, 2)}); ` +
          `${r.ball.length} ball frames, last z ${fmt(lastBall ? lastBall.z : NaN, 1)} at ${fmt(lastBall ? lastBall.t - r.releaseT : NaN, 3)} s, gutter seen ${inGutter} (own ${own0.gut}); ` +
          `reveal ${fmt(r.revealT - r.releaseT, 3)} s after the release; standing upright [${upright.join(",")}] port [${portStand.join(",")}] own [${ownStand.join(",")}]`);
        check(`${id} one release`, r.releases === 1 && r.phases.join(">") === "CHOOSING>LOCKED>ROLLING>REVEAL", r.phases.join(">"));
        // own rule: 0.5 s after the head came within 1.5 cm of where it stopped (the dwell band), on the first frame at or past it
        check(`${id} release 0.5 s after standing still`, r.releaseT - r.stillFromT >= 0.5 - 1e-6 && r.releaseT - r.stillFromT <= 0.5 + r.maxDt + 1e-6, fmt(r.releaseT - r.stillFromT, 4));
        check(`${id} released only after the stop at the line`, r.releaseT > r.stopT && r.stillFromT >= r.stopT - r.maxDt - 1e-6);
        check(`${id} measured = case`, Math.abs(r.ownStart - r.start) < 0.01 && Math.abs(r.ownAim - r.aim) < 0.01 && Math.abs(r.ownFoul - r.foul) < 0.01);
        check(`${id} ball at the line`, !!b0 && Math.abs(b0.z) < 1e-3 && Math.abs(b0.x - wantX0) < 0.05 * BOARD_CM, fmt(b0 ? b0.x - wantX0 : NaN, 3));
        check(`${id} ball at the arrows`, Math.abs(xAtArrows - wantXa) < 0.05 * BOARD_CM, fmt(xAtArrows - wantXa, 3));
        check(`${id} gutter`, inGutter === own0.gut);
        check(`${id} roll about 2.5 s`, !!lastBall && lastBall.t - r.releaseT > 2.3 && lastBall.t - r.releaseT <= 2.5 + 1e-6);
        check(`${id} reveal 0.5 s after the roll`, r.revealT - r.releaseT >= 3.0 - 1e-6 && r.revealT - r.releaseT <= 3.0 + r.maxDt + 1e-6, fmt(r.revealT - r.releaseT, 4));
        check(`${id} standing = port`, upright.join(",") === portStand.join(","), `${upright} vs ${portStand}`);
        check(`${id} port = own`, portStand.join(",") === ownStand.join(","));
        check(`${id} the deck shows the leave`, deckPins().join(",") === r.leave.slice().sort((x, y) => x - y).join(","));
      }
      // walk straight through the zone, no stop
      const w = await driveCase(a, "C219", true);
      print(`[C3] walk-through C219: phases ${w.phases.join(">")}, releases ${w.releases}, ball frames ${w.ball.length}, final z ${fmt(h.state.distanceToFoulLine, 1)}`);
      check("walk-through rolls nothing", w.releases === 0 && w.ball.length === 0 && h.main.flow.state.phase === "LOCKED");
      print(`[C3] audited ${a.stats.frames} frames (${a.revealFrames} in REVEAL); allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C3] FAIL ${f}`);
      print(`[C3] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      h.main.flow.plantLeave([10], "R");
      h.release();
    }
  }
}
