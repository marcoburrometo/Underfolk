import type { NarrativeProvider } from "./provider.js";
import { DisabledProvider } from "./disabled.js";
import { TemplateProvider } from "./template.js";

export type ProviderKind = "disabled" | "template" | "gemini" | "local";

/**
 * Server-side factory. The `gemini` and `local` adapters are planned for M6;
 * until then they resolve to the deterministic template fallback so enabling
 * them never changes the simulation. API keys stay server-side only.
 */
export function createNarrativeProvider(kind: ProviderKind): NarrativeProvider {
  switch (kind) {
    case "disabled":
      return new DisabledProvider();
    case "template":
      return new TemplateProvider();
    case "gemini":
    case "local":
      // M6: real adapters with schema validation, timeout, token budget and
      // per-window caching. Fallback keeps the product functional meanwhile.
      return new TemplateProvider();
  }
}
