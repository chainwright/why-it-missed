// c2 (done criterion 2): the dwell lock with the tick. Preview only. The
// Lens's state is read on every one of its updates (FrameAudit.frame), and
// every frame is audited against the allow-list (after the lock: no readout,
// nothing new).
// (a) 10 pin, right-hander, stand on board 31, 430 cm back, heading at
//     board 20 on the arrows, pitch -28: held still, it locks on the first
//     frame at or past 1.0 s of Lens time (so within 1.0 s + one frame):
//     phase LOCKED, start = own board formula from the camera (0.05 board),
//     aim = own ray-to-arrows formula (0.05 board), the tick played once
//     (WimUI play() count +1, the flow's tick counter +1, the AudioComponent's
//     own on-finish callback exactly once), at the feet, the readout hidden in that
//     frame; 30 more frames: still LOCKED, no second tick.
// (b) hold 0.8 s, step 5 cm: no lock, the readout still shows.
// (c) slow creep sideways (2.5 cm/s) for 3 s: never locks.
// (d) slow turn (0.4 deg/s) for 3 s: never locks.
// (e) still 140 cm from the foul line (inside the 150 cm no-lock zone) 1.5 s: never locks.
// (f) heading away from the arrows (yaw 120 deg; yaw 40 deg crosses off the lane; straight down) 1.5 s each: never locks.
// (g) a left-hander's leave (7 pin) locks with left-hand numbering.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, fmt, yawToBoardAtArrows } from "./WimProbe";
import { FrameAudit, camLocal, ownAim, ownBoard, ownX } from "./WimAudit";
import type { HandK } from "./WimAudit";

@component
export class C2DwellLock extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const ui = a.ui;
    const main = h.main;
    const flow = main.flow;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C2] FAIL ${name} ${d}`);
      }
    };
    // own: the yaw that aims at board t for a hand (WimProbe's formula is right-handed; mirror x for L)
    const yawTo = (hand: HandK, xs: number, zs: number, t: number): number =>
      hand === "R" ? yawToBoardAtArrows(xs, zs, t) : -yawToBoardAtArrows(-xs, zs, t);

    /** Plant, place, then hold still; returns the lock frame's numbers (or null) after `maxS`. */
    const holdForLock = async (label: string, leave: number[], hand: HandK, b: number, z: number, yaw: number, pitch: number, maxS: number) => {
      flow.plantLeave(leave, hand);
      h.set(ownX(b, hand), EYE_CM, z, yaw, pitch);
      await a.frame(); // first Lens update with the pose: the dwell window starts here
      const t0 = h.state.time;
      const ticks0 = ui.tickPlays;
      const flowTicks0 = flow.state.tickCount;
      let prevT = t0;
      let lockAt = -1;
      let maxDt = 0;
      let readoutBefore = true;
      while (h.state.time - t0 < maxS) {
        await a.frame();
        maxDt = Math.max(maxDt, h.state.time - prevT);
        if (flow.state.phase === "LOCKED") {
          lockAt = h.state.time - t0;
          break;
        }
        readoutBefore = readoutBefore && (ui.readout as Text).getSceneObject().enabled;
        prevT = h.state.time;
      }
      return { label, hand, t0, lockAt, prevHeld: prevT - t0, maxDt, ticks0, flowTicks0, readoutBefore };
    };

    try {
      // ---- (a) the lock
      const xs = ownX(31, "R");
      const yaw = yawTo("R", xs, 430, 20);
      const r = await holdForLock("a", [10], "R", 31, 430, yaw, -28, 2.0);
      const p = camLocal(h);
      const wantStart = ownBoard(p.x, "R");
      const wantAim = ownAim(h, "R");
      const roVis = (ui.readout as Text).getSceneObject().enabled;
      print(`[C2] (a) locked ${r.lockAt >= 0} at ${fmt(r.lockAt, 4)} s of Lens time (previous frame ${fmt(r.prevHeld, 4)} s, max frame dt ${fmt(r.maxDt * 1000, 1)} ms); ` +
        `start ${fmt(flow.state.start)} (own ${fmt(wantStart)}), aim ${fmt(flow.state.aim)} (own ${fmt(wantAim)}); ` +
        `tick plays ${r.ticks0} -> ${ui.tickPlays}, flow ticks ${r.flowTicks0} -> ${flow.state.tickCount}, isPlaying after play ${ui.tickWasPlaying}, ` +
        `tick at (${fmt(ui.tickAt.x, 2)}, ${fmt(ui.tickAt.y, 2)}, ${fmt(ui.tickAt.z, 2)}) vs feet (${fmt(p.x, 2)}, 0, ${fmt(p.z, 2)}); readout visible on the lock frame ${roVis}, every frame before ${r.readoutBefore}`);
      check("(a) locked", flow.state.phase === "LOCKED" && r.lockAt >= 0);
      check("(a) not before 1.0 s", r.lockAt >= 1.0 - 1e-6 && r.prevHeld < 1.0, fmt(r.lockAt, 4));
      check("(a) within 1.0 s + one frame", r.lockAt <= 1.0 + r.maxDt + 1e-6, fmt(r.lockAt, 4));
      check("(a) start", Math.abs(flow.state.start - wantStart) <= 0.05, fmt(flow.state.start));
      check("(a) aim", Math.abs(flow.state.aim - wantAim) <= 0.05, fmt(flow.state.aim));
      check("(a) aim near 20 by construction", Math.abs(wantAim - 20) < 0.01, fmt(wantAim));
      check("(a) one tick", ui.tickPlays === r.ticks0 + 1 && flow.state.tickCount === r.flowTicks0 + 1);
      check("(a) tick at the feet", Math.abs(ui.tickAt.x - p.x) < 0.01 && Math.abs(ui.tickAt.z - p.z) < 0.01 && Math.abs(ui.tickAt.y) < 0.01);
      check("(a) readout hidden on the lock frame", !roVis);
      check("(a) readout shown every frame before", r.readoutBefore);
      const lockedStart = flow.state.start;
      const fin0 = ui.tickFinished;
      await a.frames(30);
      print(`[C2] (a) the tick's AudioComponent: isPlaying on ${ui.tickPlayingFrames} of the 30 frames after play(), on-finish callbacks ${fin0} -> ${ui.tickFinished} (clip ${fmt((ui.tickAudio as AudioComponent).duration, 3)} s)`);
      // isPlaying() is printed, not checked: the 0.08 s clip can start and finish between two
      // ~22 ms samples (seen: 1 of 30 frames in one run, 0 in the next, on-finish 1 both times).
      check("(a) the audio component finished exactly once", ui.tickFinished === ui.tickPlays && ui.tickPlays === r.ticks0 + 1, String(ui.tickFinished));
      check("(a) stays locked, same numbers, no second tick", flow.state.phase === "LOCKED" && flow.state.start === lockedStart && ui.tickPlays === r.ticks0 + 1);
      print(`[C2] (a) 30 frames later: phase ${flow.state.phase}, tick plays ${ui.tickPlays}, readout visible ${(ui.readout as Text).getSceneObject().enabled}`);

      // ---- (b) 0.8 s then a 5 cm step
      {
        flow.plantLeave([10], "R");
        h.set(xs, EYE_CM, 430, yaw, -28);
        await a.frame();
        await a.hold(0.8);
        const held = flow.state.stillFor;
        h.set(xs + 5, EYE_CM, 430, yaw, -28);
        await a.frame();
        const after = flow.state.stillFor;
        await a.hold(0.5);
        const vis = (ui.readout as Text).getSceneObject().enabled;
        print(`[C2] (b) held ${fmt(held, 4)} s, stepped 5 cm (window restarts: stillFor ${fmt(after, 4)}), 0.5 s more: phase ${flow.state.phase}, readout visible ${vis} "${(ui.readout as Text).text}"`);
        check("(b) no lock", flow.state.phase === "CHOOSING");
        check("(b) window restarted", after < 0.05);
        check("(b) readout shows", vis);
      }

      // ---- (c) slow creep sideways, (d) slow turn
      for (const kind of ["creep 2.5 cm/s", "turn 0.4 deg/s"]) {
        flow.plantLeave([10], "R");
        h.set(xs, EYE_CM, 430, yaw, -28);
        await a.frame();
        const t0 = h.state.time;
        let locked = false;
        let maxStill = 0;
        while (h.state.time - t0 < 3.0) {
          const dt = h.state.time - t0;
          if (kind[0] === "c") h.set(xs + 2.5 * dt, EYE_CM, 430, yaw, -28);
          else h.set(xs, EYE_CM, 430, yaw + 0.4 * dt, -28);
          await a.frame();
          locked = locked || flow.state.phase === "LOCKED";
          maxStill = Math.max(maxStill, flow.state.stillFor);
        }
        print(`[C2] (${kind[0] === "c" ? "c" : "d"}) ${kind} for 3 s: locked ${locked}, longest still window ${fmt(maxStill, 4)} s`);
        check(`(${kind}) never locks`, !locked);
      }

      // ---- (e) too near the foul line, (f) heading away
      const nos: [string, number, number, number, number][] = [
        ["(e) still 140 cm from the foul line", 31, 140, yawTo("R", xs, 140, 20), -28],
        ["(e) still 60 cm from the foul line", 31, 60, yawTo("R", xs, 60, 20), -28],
        ["(f) heading away (yaw 120)", 31, 430, 120, -28],
        ["(f) heading 40 deg right (crosses off the lane)", 31, 430, 40, -28],
        ["(f) looking straight down", 31, 430, 0, -90],
      ];
      for (const [what, b, z, y, pitch] of nos) {
        const rr = await holdForLock(what, [10], "R", b, z, y, pitch, 1.5);
        print(`[C2] ${what}: held ${fmt(rr.prevHeld, 3)} s, locked ${rr.lockAt >= 0}, state aim ${fmt(h.state.aimBoardAtArrows, 2)}, own aim ${fmt(ownAim(h, "R"), 2)}`);
        check(`${what}: never locks`, rr.lockAt < 0);
      }

      // ---- (g) left-hander
      {
        const xl = ownX(31, "L");
        const yl = yawTo("L", xl, 430, 20);
        const rr = await holdForLock("g", [7], "L", 31, 430, yl, -28, 2.0);
        const pl = camLocal(h);
        print(`[C2] (g) left-hander 7 pin: locked ${rr.lockAt >= 0} at ${fmt(rr.lockAt, 4)} s, start ${fmt(flow.state.start)} (own ${fmt(ownBoard(pl.x, "L"))}), aim ${fmt(flow.state.aim)} (own ${fmt(ownAim(h, "L"))}), ticks ${rr.ticks0} -> ${ui.tickPlays}`);
        check("(g) locked", rr.lockAt >= 1.0 - 1e-6 && rr.lockAt <= 1.0 + rr.maxDt + 1e-6);
        check("(g) start", Math.abs(flow.state.start - ownBoard(pl.x, "L")) <= 0.05);
        check("(g) aim", Math.abs(flow.state.aim - ownAim(h, "L")) <= 0.05);
        check("(g) one tick", ui.tickPlays === rr.ticks0 + 1);
      }

      print(`[C2] audited ${a.stats.frames} frames; allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C2] FAIL ${f}`);
      print(`[C2] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}
