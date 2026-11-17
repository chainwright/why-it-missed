// S0: LEAF smoke test. Asserts only that LEAF can run a scenario in the
// Lens Studio PREVIEW on this project (Lens Studio 5.23.2, LEAF 2.0.2,
// Interaction Kit 2.0.0). Preview only: never dispatched on a device.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";

@component
export class SmokeScenario extends Scenario {
  async run(): Promise<void> {
    expect(1 + 1).toBe(2);
    expect(true).toBeTruthy();
    print("[S0] smoke assertions done");
  }
}
