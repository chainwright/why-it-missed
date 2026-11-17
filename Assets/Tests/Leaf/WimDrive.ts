// Session 6: drive a planted case through the Lens like the demo autopilot:
// plant by id (flow.plantCase -> SpareRound.plantCase), then start pose ->
// hold -> walk to the case's foul board at the foul line -> stop, the heading
// set so the aim board is the case's aim (Flow/Autopilot.ts poseAt). Every
// Lens update is audited (FrameAudit: the c1 allow-list until the reveal).
// Records what the test needs from each frame. Preview only.

import { FrameAudit, camLocal, ownAim, ownBoard } from "./WimAudit";
import type { HandK } from "./WimAudit";
import { poseAt, HOLD_S, WALK_S, START_Z_CM, yawToAim, EYE_Y_CM, PITCH_DEG } from "../../Scripts/Flow/Autopilot";
import { LaneBuilder } from "../../Scripts/Lane/LaneBuilder";
import { boardToX } from "../../Scripts/Lane/LaneLayout";

export interface DriveRun {
  id: string;
  hand: HandK;
  leave: number[];
  start: number;
  aim: number;
  foul: number;
  /** own numbers read from the camera at the lock / release frames */
  ownStart: number;
  ownAim: number;
  ownFoul: number;
  locked: boolean;
  releases: number;
  /** Lens time the head first stood still at the stop pose, and of the release */
  stopT: number;
  releaseT: number;
  maxDt: number;
  /** ball samples (lane-local) during ROLLING, in order */
  ball: { t: number; x: number; y: number; z: number }[];
  /** Lens time the roll ended (last ROLLING frame) and the reveal started */
  revealT: number;
  /** phases seen, in order, collapsed */
  phases: string[];
  /** own: Lens time the final still window began (the first frame from which every later frame up to the
   *  release stays within 1.5 cm of it: the dwell lock's band, the brief's "stand still"); NaN if none */
  stillFromT: number;
  /** the camera on every frame after the lock (lane-local x, z) */
  track: { t: number; x: number; z: number }[];
}

export async function driveCase(a: FrameAudit, id: string, walkThrough: boolean = false, maxS: number = 9, afterRevealS: number = 1.6): Promise<DriveRun> {
  const h = a.h;
  const flow = h.main.flow;
  // "deal:start:aim:foul" drives the leave already dealt (flow.deal) with these numbers;
  // "round:Cxxx" plants case Cxxx on the leave already dealt in the round (flow.plantRoundCase: the roll counts
  // in the round); otherwise plant case `id` outside the rounds
  let p = null as ReturnType<typeof flow.plantCase>;
  if (id.indexOf("deal:") === 0) {
    const n = id.substring(5).split(":").map(Number);
    p = { hand: flow.state.hand, leave: flow.state.leave.slice(), rhLeave: flow.state.rhLeave.slice(), start: n[0], aim: n[1], foul: n[2],
      expected: "", expectedDrift: 0, reportedMade: null };
  } else if (id.indexOf("round:") === 0) {
    p = flow.plantRoundCase(id.substring(6));
  } else {
    p = flow.plantCase(id);
  }
  if (!p) throw new Error("no case " + id);
  const hand = p.hand as HandK;
  const lb = LaneBuilder.instance as LaneBuilder;
  const run: DriveRun = {
    id: id, hand: hand, leave: p.leave.slice(), start: p.start, aim: p.aim, foul: p.foul,
    ownStart: NaN, ownAim: NaN, ownFoul: NaN, locked: false, releases: 0, stopT: NaN, releaseT: NaN, maxDt: 0,
    ball: [], revealT: NaN, phases: [], stillFromT: NaN, track: [],
  };
  const rc0 = flow.state.rollCount;
  await a.frame();
  const t0 = h.state.time;
  let prev = t0;
  let lastPhase = "";
  while (h.state.time - t0 < maxS) {
    const t = h.state.time - t0;
    if (walkThrough && t >= HOLD_S) {
      // keep walking at the same pace through the zone to 60 cm past the line, then stand there
      const v = START_Z_CM / WALK_S;
      const z = Math.max(START_Z_CM - v * (t - HOLD_S), -60);
      const xs = boardToX(p.start, hand);
      h.set(xs, EYE_Y_CM, z, yawToAim(xs, START_Z_CM, p.aim, hand), PITCH_DEG);
    } else {
      const q = poseAt(hand, p.start, p.aim, p.foul, t);
      h.set(q.x, q.y, q.z, q.yawDeg, q.pitchDeg);
    }
    await a.frame();
    run.maxDt = Math.max(run.maxDt, h.state.time - prev);
    prev = h.state.time;
    const f = flow.state;
    if (f.phase === "LOCKED") {
      const c = camLocal(h);
      run.track.push({ t: h.state.time, x: c.x, z: c.z });
    }
    if (f.phase !== lastPhase) {
      run.phases.push(f.phase);
      lastPhase = f.phase;
      if (f.phase === "LOCKED") {
        run.locked = true;
        run.ownStart = ownBoard(camLocal(h).x, hand);
        run.ownAim = ownAim(h, hand);
      }
      if (f.phase === "ROLLING") {
        run.releaseT = h.state.time;
        run.ownFoul = ownBoard(camLocal(h).x, hand);
        const c = camLocal(h);
        run.track.push({ t: h.state.time, x: c.x, z: c.z });
        // own still window: walk back from the release frame while every frame stays within 1.5 cm of the candidate start
        let k = run.track.length - 1;
        while (k > 0) {
          const s0 = run.track[k - 1];
          const ok = run.track.slice(k - 1).every((q) => Math.hypot(q.x - s0.x, q.z - s0.z) <= 1.5);
          if (!ok) break;
          k--;
        }
        run.stillFromT = run.track[k].t;
      }
      if (f.phase === "REVEAL") run.revealT = h.state.time;
    }
    if (!walkThrough && isNaN(run.stopT) && Math.abs(camLocal(h).z) < 1e-3) run.stopT = h.state.time;
    if (f.phase === "ROLLING" && lb.ball && lb.ball.enabled) {
      const bp = lb.ball.getTransform().getLocalPosition();
      run.ball.push({ t: h.state.time, x: bp.x, y: bp.y, z: bp.z });
    }
    if (f.phase === "REVEAL" && h.state.time - run.revealT > afterRevealS) break;
    if (walkThrough && t > HOLD_S + WALK_S + 2.0) break;
  }
  run.releases = flow.state.rollCount - rc0;
  return run;
}
