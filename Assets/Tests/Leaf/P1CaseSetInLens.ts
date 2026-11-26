// p1 (the brief's port check, inside the Lens): the rule the Lens runs
// (Scripts/Spare/SpareCauses.ts diagnose, with the Lens's own JavaScript
// engine, not node) on every row of the case table the Lens carries
// (SpareCasesData.ts: the 776 reference cases, generated from cases.json).
// Each label must equal the reference's lens_says, and no negative control may
// be blamed. This is also the mutation check's LEAF side: with the rule broken
// in any of the six ways of the Python set, this scenario must FAIL.
// Preview only. It moves nothing and draws nothing.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { CASES } from "../../Scripts/Spare/SpareCasesData";
import { diagnose } from "../../Scripts/Spare/SpareCauses";

@component
export class P1CaseSetInLens extends Scenario {
  async run(): Promise<void> {
    let model = 0, modelOk = 0, human = 0, humanOk = 0, blamed = 0;
    const bad: string[] = [];
    const humanDiffers: string[] = [];
    const labels: { [l: string]: number } = {};
    const t0 = getTime();
    for (const row of CASES) {
      const rh = row[3].split("-").map((x) => parseInt(x, 10));
      const dg = diagnose(rh, row[4], row[5], row[6], { expected_drift: row[9], reported_made: row[10] });
      const kind = dg.label.indexOf("MIXED") === 0 ? "MIXED" : dg.label;
      labels[kind] = (labels[kind] || 0) + 1;
      const ok = dg.label === row[8];
      if (row[11] === "MODEL") {
        model++;
        if (ok) modelOk++;
      } else {
        human++;
        if (ok) humanOk++;
      }
      if (!ok && bad.length < 6) bad.push(`${row[0]} ${row[8]}->${dg.label}`);
      // a MODEL case built as "made" or "no clear cause" must never be given a cause (the negative controls).
      // The 7 human cases are listed, not counted: there the case set itself says the rule will differ from the
      // truth (e.g. a device bias read as drift), and the first run of this scenario wrongly counted one of them here.
      if ((row[7] === "MADE" || row[7] === "UNSURE") && dg.label !== "MADE" && dg.label !== "UNSURE") {
        if (row[11] === "MODEL") blamed++;
        else humanDiffers.push(`${row[0]} built ${row[7]}, rule says ${dg.label} (as the case set states: ${row[8]})`);
      }
    }
    const fails = model - modelOk + (human - humanOk);
    print(`[P1] rule in the Lens on ${CASES.length} cases: model ${modelOk}/${model}, needs-a-bowler ${human} (the rule gives the label the case set recorded for it on ${humanOk}/${human}; no person has checked them), fails ${fails}, model made-or-unsure cases given a cause ${blamed}`);
    print(`[P1] human cases where the rule differs from how the case was built (listed, not counted): ${humanDiffers.length ? humanDiffers.join("; ") : "none"}`);
    print(`[P1] labels ${Object.keys(labels).sort().map((k) => k + " " + labels[k]).join(", ")}; ${((getTime() - t0) * 1000).toFixed(0)} ms${bad.length ? "; e.g. " + bad.join(", ") : ""}`);
    expect(CASES.length).toBe(776);
    expect(fails).toBe(0);
    expect(blamed).toBe(0);
  }
}
