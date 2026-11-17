// S5 (Day-1 unknown 5): one look. Head at the foul line on board 20, eyes
// 150 cm up, pitched 28 deg down. Project, with the Lens camera, the dots row
// (213.36 cm: centre and both lane edges), the arrows (457.2 cm: centre and
// the arrows on boards 5 and 35) and the sentence point (120 cm ahead,
// 100 cm above the floor). Print normalized screen coordinates (0..1,
// top-left origin) and the Lens camera's vertical / horizontal field of
// view. Pass: every point in front of the camera, inside the frame and
// between the camera's near and far planes.
// Preview only.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { ARROWS_CM, DOTS_ROW_CM, EYE_CM, Head, LANE_W_CM, fmt, xOfBoard } from "./WimProbe";

@component
export class S5OneLook extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    try {
      await h.go(0, EYE_CM, 0, 0, -28, 3);
      const vfov = (h.cam.fov * 180) / Math.PI;
      const hfov = (2 * Math.atan(h.cam.aspect * Math.tan(h.cam.fov / 2)) * 180) / Math.PI;
      print(`[S5] Lens camera: vertical fov ${fmt(vfov, 2)} deg, aspect ${fmt(h.cam.aspect, 4)}, horizontal fov ${fmt(hfov, 2)} deg, near ${h.cam.near} far ${h.cam.far}; pitch ${fmt(h.state.pitchDeg, 2)} deg`);
      const pts: [string, number, number, number][] = [
        ["dots row centre", 0, 0, -DOTS_ROW_CM],
        ["dots row left lane edge", -LANE_W_CM / 2, 0, -DOTS_ROW_CM],
        ["dots row right lane edge", LANE_W_CM / 2, 0, -DOTS_ROW_CM],
        ["arrows centre (board 20)", 0, 0, -ARROWS_CM],
        ["arrow board 35", xOfBoard(35), 0, -ARROWS_CM],
        ["arrow board 5", xOfBoard(5), 0, -ARROWS_CM],
        ["sentence point 120 ahead 100 up", 0, 100, -120],
      ];
      let allIn = true;
      for (const [name, x, y, z] of pts) {
        const s = h.screen(x, y, z);
        allIn = allIn && s.inside && s.inRange;
        print(`[S5] ${name}: u ${fmt(s.u, 4)} v ${fmt(s.v, 4)} inside ${s.inside} depth ${fmt(s.depth, 1)} cm inRange ${s.inRange}`);
      }
      expect(allIn).toBe(true);
    } finally {
      h.release();
    }
  }
}
