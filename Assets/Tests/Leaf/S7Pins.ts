// S7 (Day-1 unknown 7): pins at 60 ft. Head on board 20, eyes 150 cm up,
// looking level down the lane, at the foul line and at the stand 430 cm
// behind it. Project the head pin's base and top (38.1 cm) and the 7 and 10
// pins with the Lens camera; print normalized screen coordinates and the
// angular height (from the projection and from geometry). Pass: the head pin
// is in front and inside the frame from both poses, and the head, 7 and 10
// pins lie inside the camera's far plane (the far lane is not clipped).
// Preview only.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, HEAD_PIN_CM, Head, PIN_H_CM, fmt } from "./WimProbe";

const D2R = Math.PI / 180;

@component
export class S7Pins extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    try {
      let ok = true;
      for (const back of [0, 430]) {
        await h.go(0, EYE_CM, back, 0, 0, 3);
        const base = h.screen(0, 0, -HEAD_PIN_CM);
        const top = h.screen(0, PIN_H_CM, -HEAD_PIN_CM);
        const d = HEAD_PIN_CM + back;
        const geomDeg = (Math.atan(EYE_CM / d) - Math.atan((EYE_CM - PIN_H_CM) / d)) / D2R;
        // projection -> degrees: v is linear in tan(angle) on a pinhole camera
        const t = Math.tan(h.cam.fov / 2);
        const projDeg = (Math.atan((base.v - 0.5) * 2 * t) - Math.atan((top.v - 0.5) * 2 * t)) / D2R;
        // the 7 and 10 pins: back row corners, 18 in left / right of the centre line, 3 rows (3 x 10.39 in) behind the head pin
        const p7 = h.screen(-18 * 2.54, 0, -(HEAD_PIN_CM + 3 * 10.39 * 2.54));
        const p10 = h.screen(18 * 2.54, 0, -(HEAD_PIN_CM + 3 * 10.39 * 2.54));
        print(`[S7] ${back === 0 ? "foul line" : "stand 430 cm back"}: head pin base v ${fmt(base.v, 5)} top v ${fmt(top.v, 5)} (u ${fmt(base.u, 4)}), height ${fmt(base.v - top.v, 5)} of frame height = ${fmt(projDeg, 3)} deg (geometry ${fmt(geomDeg, 3)} deg); 7 pin u ${fmt(p7.u, 4)}, 10 pin u ${fmt(p10.u, 4)}; inside ${base.inside && top.inside}, depth ${fmt(base.depth, 1)} cm, far ${h.cam.far}, inRange ${base.inRange && p7.inRange && p10.inRange}`);
        ok = ok && base.inside && top.inside && base.inRange && p7.inRange && p10.inRange;
      }
      expect(ok).toBe(true);
    } finally {
      h.release();
    }
  }
}
