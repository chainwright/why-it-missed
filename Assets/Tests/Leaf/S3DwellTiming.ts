// S3 (Day-1 unknown 3): Lens frame timing and the 1 s dwell in the preview.
// (a) 200 frames: dt from WhyItMissedMain.state.time (getTime in its
//     UpdateEvent), min / median / max.
// (b) The plain DwellLock (Assets/Scripts/Spare/DwellLock.ts) fed the Lens's
//     own per-frame state: hold still for 1.0 s -> locks; hold 0.8 s then
//     move -> does not lock. Told apart by Lens time only.
// The dwell lock is NOT wired into the Lens yet (next session); this only
// measures whether preview frames can drive it. Preview only.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { DwellLock, DWELL_S } from "../../Scripts/Spare/DwellLock";
import type { DwellPose } from "../../Scripts/Spare/DwellLock";
import { EYE_CM, Head, LANE_W_CM, fmt, xOfBoard, yawToBoardAtArrows } from "./WimProbe";

async function oneFrame(h: Head): Promise<void> {
  const f = h.state.frame;
  for (let i = 0; i < 20 && h.state.frame === f; i++) await nextFrame();
}

function pose(h: Head): DwellPose {
  const s = h.state;
  return { t: s.time, x: s.camLocal.x, z: s.camLocal.z, headingDeg: s.yawDeg, onLaneWidth: Math.abs(s.camLocal.x) <= LANE_W_CM / 2, aimBoard: s.aimBoardAtArrows };
}

@component
export class S3DwellTiming extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    try {
      const xs = xOfBoard(31);
      const yaw = yawToBoardAtArrows(xs, 430, 20);
      // (a) frame timing, head still
      await h.go(xs, EYE_CM, 430, yaw, -28);
      const dts: number[] = [];
      let prev = h.state.time;
      for (let i = 0; i < 200; i++) {
        await oneFrame(h);
        dts.push(h.state.time - prev);
        prev = h.state.time;
      }
      const sorted = dts.slice().sort((a, b) => a - b);
      const med = (sorted[99] + sorted[100]) / 2;
      print(`[S3] dt over 200 frames: min ${fmt(sorted[0] * 1000, 2)} ms, median ${fmt(med * 1000, 2)} ms, max ${fmt(sorted[199] * 1000, 2)} ms (fps at median ${fmt(1 / med, 1)})`);
      expect(sorted[0] > 0).toBe(true);

      // (b) hold 1.0 s
      const lock = new DwellLock("R");
      await h.go(xs + 5, EYE_CM, 430, yaw, -28, 1); // somewhere else first
      lock.update(pose(h));
      h.set(xs, EYE_CM, 430, yaw, -28);
      await oneFrame(h);
      const t0 = h.state.time;
      let r = lock.update(pose(h));
      let frames = 1;
      while (!r.locked && h.state.time - t0 < 2.0) {
        await oneFrame(h);
        r = lock.update(pose(h));
        frames++;
      }
      print(`[S3] hold 1.0 s: locked ${r.locked} after ${fmt(h.state.time - t0, 4)} s Lens time (${frames} frames), stillFor ${fmt(r.stillFor, 4)} s, start ${fmt(r.start === undefined ? NaN : r.start)} aim ${fmt(r.aim === undefined ? NaN : r.aim)}; DWELL_S ${DWELL_S}`);
      expect(r.locked).toBe(true);
      expect(h.state.time - t0 >= DWELL_S - 1e-6).toBe(true);

      // (c) hold 0.8 s, then step 5 cm aside
      lock.reset();
      await h.go(xs + 5, EYE_CM, 430, yaw, -28, 1);
      lock.update(pose(h));
      h.set(xs, EYE_CM, 430, yaw, -28);
      await oneFrame(h);
      const t1 = h.state.time;
      let r2 = lock.update(pose(h));
      let anyLock = r2.locked;
      let maxStill = r2.stillFor;
      while (h.state.time - t1 < 0.8) {
        await oneFrame(h);
        r2 = lock.update(pose(h));
        anyLock = anyLock || r2.locked;
        maxStill = Math.max(maxStill, r2.stillFor);
      }
      const held = h.state.time - t1;
      h.set(xs + 5, EYE_CM, 430, yaw, -28);
      await oneFrame(h);
      r2 = lock.update(pose(h));
      anyLock = anyLock || r2.locked;
      print(`[S3] hold 0.8 s: held ${fmt(held, 4)} s Lens time, max stillFor ${fmt(maxStill, 4)} s, then moved 5 cm: locked ${anyLock}`);
      expect(anyLock).toBe(false);
    } finally {
      h.release();
    }
  }
}
