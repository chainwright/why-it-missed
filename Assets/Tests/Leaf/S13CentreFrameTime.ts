// s13 (session 11; not a criterion of the brief): does the stand-in centre cost frame time in the preview?
// One run, the same conditions for both sides: the centre's root is switched OFF and ON in turn (six blocks
// each way, off first) and each block's frame time is the median dt of 120 Lens updates. Two views: the
// working look from the stand (28 deg down: the lane, little of the centre) and a look that holds the whole
// centre (from 1,000 cm behind the foul line, 10 deg down). Separate runs of s3 an hour apart could not
// answer this: the machine's load moved the median by more than the centre could (41.0 to 46.8 ms).
// Passes if, in each view, the ON blocks' mean median is within 2 ms of the OFF blocks' (a frame is about
// 42 ms here). Preview only, one machine: it says nothing about a device.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { EYE_CM, Head, fmt, xOfBoard } from "./WimProbe";
import { LaneBuilder } from "../../Scripts/Lane/LaneBuilder";

const BLOCKS = 6;
const FRAMES = 120;
const LIMIT_MS = 2;

@component
export class S13CentreFrameTime extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const lb = LaneBuilder.instance as LaneBuilder;
    const centre = lb.centre as SceneObject;
    let bad = 0;
    const oneFrame = async (): Promise<void> => {
      const n = h.state.frame;
      for (let i = 0; i < 20 && h.state.frame === n; i++) await nextFrame();
    };
    const median = async (): Promise<number> => {
      for (let i = 0; i < 10; i++) await oneFrame(); // let the switch settle
      const dts: number[] = [];
      let prev = h.state.time;
      for (let i = 0; i < FRAMES; i++) {
        await oneFrame();
        dts.push(h.state.time - prev);
        prev = h.state.time;
      }
      dts.sort((a, b) => a - b);
      return ((dts[FRAMES / 2 - 1] + dts[FRAMES / 2]) / 2) * 1000;
    };
    const mean = (a: number[]): number => a.reduce((s, x) => s + x, 0) / a.length;
    try {
      h.main.startRound();
      const views: [string, number, number, number, number][] = [
        ["the stand, 28 deg down", xOfBoard(31), 430, 0, -28],
        ["the whole centre, from 1,000 cm back, 10 deg down", 20, 1000, -4, -10],
      ];
      for (const [name, x, z, yaw, pitch] of views) {
        await h.go(x, EYE_CM, z, yaw, pitch, 2);
        const off: number[] = [], on: number[] = [];
        for (let b = 0; b < BLOCKS; b++) {
          centre.enabled = false;
          off.push(await median());
          centre.enabled = true;
          on.push(await median());
        }
        const d = mean(on) - mean(off);
        print(`[S13] ${name}: centre OFF medians ${off.map((v) => fmt(v, 1)).join(" ")} (mean ${fmt(mean(off), 2)} ms); centre ON ${on.map((v) => fmt(v, 1)).join(" ")} (mean ${fmt(mean(on), 2)} ms); ON - OFF ${fmt(d, 2)} ms (limit ${LIMIT_MS})`);
        if (!(d <= LIMIT_MS)) {
          bad++;
          print(`[S13] FAIL ${name}: the centre costs ${fmt(d, 2)} ms a frame`);
        }
      }
      print(`[S13] checks failed: ${bad}`);
      expect(centre.enabled).toBe(true);
      expect(bad).toBe(0);
    } finally {
      centre.enabled = true;
      h.main.flow.plantLeave([10], "R");
      h.release();
    }
  }
}
