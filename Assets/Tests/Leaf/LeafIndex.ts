// Registers the LEAF scenarios of this project. Preview only.
import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { SmokeScenario } from "./SmokeScenario";
import { S1BoardPlacement } from "./S1BoardPlacement";
import { S2Aim } from "./S2Aim";
import { S3DwellTiming } from "./S3DwellTiming";
import { S4PlannedWalk } from "./S4PlannedWalk";
import { S5OneLook } from "./S5OneLook";
import { S7Pins } from "./S7Pins";
import { C1LeaveAndBoard } from "./C1LeaveAndBoard";
import { C2DwellLock } from "./C2DwellLock";
import { C3ReleaseAndRoll } from "./C3ReleaseAndRoll";
import { C4Reveal } from "./C4Reveal";
import { S8RevealStills } from "./S8RevealStills";
import { C5RoundCard } from "./C5RoundCard";
import { C5bRoundTwo } from "./C5bRoundTwo";
import { S9RoundStills } from "./S9RoundStills";
import { C6Setup } from "./C6Setup";
import { P1CaseSetInLens } from "./P1CaseSetInLens";
import { C7OffView } from "./C7OffView";
import { V1VisualAudit } from "./V1VisualAudit";
import { S10D7Stills } from "./S10D7Stills";
import { C8GhostLine } from "./C8GhostLine";
import { S11D10Stills } from "./S11D10Stills";
import { S12D11Stills } from "./S12D11Stills";
import { S13CentreFrameTime } from "./S13CentreFrameTime";
import { S14FilmTake } from "./S14FilmTake";

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    { id: "s0-smoke", typename: SmokeScenario.getTypeName() },
    { id: "s1-board-placement", typename: S1BoardPlacement.getTypeName() },
    { id: "s2-aim", typename: S2Aim.getTypeName() },
    { id: "s3-dwell-timing", typename: S3DwellTiming.getTypeName() },
    { id: "s4-planned-walk", typename: S4PlannedWalk.getTypeName() },
    { id: "s5-one-look", typename: S5OneLook.getTypeName() },
    { id: "s7-pins", typename: S7Pins.getTypeName() },
    { id: "c1-leave-and-board", typename: C1LeaveAndBoard.getTypeName() },
    { id: "c2-dwell-lock", typename: C2DwellLock.getTypeName() },
    { id: "c3-release-and-roll", typename: C3ReleaseAndRoll.getTypeName() },
    { id: "c4-reveal", typename: C4Reveal.getTypeName() },
    { id: "s8-reveal-stills", typename: S8RevealStills.getTypeName() },
    { id: "c5-round-card", typename: C5RoundCard.getTypeName() },
    { id: "c5b-round-two", typename: C5bRoundTwo.getTypeName() },
    { id: "s9-round-stills", typename: S9RoundStills.getTypeName() },
    { id: "c6-setup", typename: C6Setup.getTypeName() },
    { id: "p1-case-set", typename: P1CaseSetInLens.getTypeName() },
    { id: "c7-off-view", typename: C7OffView.getTypeName() },
    { id: "v1-visual-audit", typename: V1VisualAudit.getTypeName() },
    { id: "s10-d7-stills", typename: S10D7Stills.getTypeName() },
    { id: "c8-ghost-line", typename: C8GhostLine.getTypeName() },
    { id: "s11-d10-stills", typename: S11D10Stills.getTypeName() },
    { id: "s12-d11-stills", typename: S12D11Stills.getTypeName() },
    { id: "s13-centre-frame-time", typename: S13CentreFrameTime.getTypeName() },
    { id: "s14-film-take-v2", typename: S14FilmTake.getTypeName() },
  ];
}
