// OctoTEK's colleague pictures. Upstream Orca ships 20 mascots under fixed ids that bots store, so the
// ids stay and only their art changes: six ids show the six OctoTEK octopus robots and are the ones the
// picker offers; every other id shows the octopus whose role fits it best, so a colleague made before the
// swap (or from a template) shows an octopus too. The art lives under src/shared/bot-mascots and
// mobile/assets/bot-mascots; the outfits are refitted to each octopus in src/shared/bot-mascots/outfits.

/** The six pictures a colleague can pick, in picker order. */
export const OCTOTEK_PICKABLE_MASCOT_IDS = [
  "A1",
  "B1",
  "D1",
  "G1",
  "Q1",
  "T1",
] as const;

/** Which octopus each upstream mascot id now shows, with its role. Not shown in the app. */
export const OCTOTEK_MASCOT_ART = {
  A1: "Pip", // Main assistant and welcoming users
  B1: "Byte", // Coding and technical help
  D1: "Nova", // Creative ideas and brainstorming
  G1: "Orbit", // Research and planning
  Q1: "Mochi", // Customer support and guidance
  T1: "Echo", // Communication and voice assistance
  E1: "Echo",
  F1: "Mochi",
  H1: "Byte",
  H2: "Byte",
  I1: "Echo",
  J1: "Byte",
  K2: "Byte",
  L2: "Orbit",
  M1: "Byte",
  N1: "Byte",
  O1: "Echo",
  P3: "Orbit",
  R3: "Mochi",
  S2: "Echo",
} as const;
