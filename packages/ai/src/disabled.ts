import type { Narrative, NarrativeProvider, NarrativeRequest } from "./provider.js";

/** Default provider: narration off, simulation unaffected. */
export class DisabledProvider implements NarrativeProvider {
  readonly name = "disabled";

  summarize(_request: NarrativeRequest): Promise<Narrative> {
    return Promise.resolve({
      text: "",
      sourceEventIds: [],
      provider: this.name,
    });
  }
}
