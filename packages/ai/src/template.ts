import type { ColonyEvent } from "@underfolk/domain";
import type { Narrative, NarrativeProvider, NarrativeRequest } from "./provider.js";

/**
 * Deterministic template narration built only from recorded events.
 * Used as the fallback when LLM providers are unavailable, over budget,
 * fail validation or time out. Never attributes human emotions as facts.
 */
export class TemplateProvider implements NarrativeProvider {
  readonly name = "template";

  summarize(request: NarrativeRequest): Promise<Narrative> {
    const counts = new Map<ColonyEvent["type"], number>();
    for (const event of request.events) {
      counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
    }

    const parts: string[] = [];
    const dug = counts.get("cellDug") ?? 0;
    if (dug > 0) parts.push(`the workers excavated ${dug} new cell${dug === 1 ? "" : "s"}`);
    const delivered = counts.get("foodDelivered") ?? 0;
    if (delivered > 0)
      parts.push(`${delivered} food unit${delivered === 1 ? "" : "s"} reached the nest stores`);
    const discovered = counts.get("foodDiscovered") ?? 0;
    if (discovered > 0)
      parts.push(`foragers discovered ${discovered} food source${discovered === 1 ? "" : "s"}`);
    const placed = counts.get("resourcePlaced") ?? 0;
    if (placed > 0) parts.push(`visitors added ${placed} resource${placed === 1 ? "" : "s"}`);
    const born = counts.get("antBorn") ?? 0;
    if (born > 0) parts.push(`${born} new worker${born === 1 ? "" : "s"} emerged`);
    const died = counts.get("antDied") ?? 0;
    if (died > 0) parts.push(`${died} worker${died === 1 ? "" : "s"} reached the end of their life`);
    const eggs = counts.get("eggLaid") ?? 0;
    if (eggs > 0) parts.push(`the queen laid ${eggs} egg${eggs === 1 ? "" : "s"}`);

    const text =
      parts.length === 0
        ? "No significant activity was recorded in this period."
        : `Since your last visit, ${parts.join(", ")}.`;

    return Promise.resolve({
      text,
      sourceEventIds: request.events.map((e) => e.id),
      provider: this.name,
    });
  }
}
