/**
 * Role model from the plan. Founders own recognition and page management,
 * never individual ants, privacy toggles or direct commands to the colony.
 */
export type Role = "anonymous" | "authenticated" | "founder" | "moderator";

export type Permission =
  | "observe"
  | "contributeResource"
  | "followColony"
  | "reportAbuse"
  | "editColonyPage"
  | "manageAttribution"
  | "moderate";

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  anonymous: ["observe"],
  authenticated: ["observe", "contributeResource", "followColony", "reportAbuse"],
  founder: [
    "observe",
    "contributeResource",
    "followColony",
    "reportAbuse",
    "editColonyPage",
    "manageAttribution",
  ],
  moderator: [
    "observe",
    "contributeResource",
    "followColony",
    "reportAbuse",
    "editColonyPage",
    "manageAttribution",
    "moderate",
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
