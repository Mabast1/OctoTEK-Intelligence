// OctoTEK's colleague pictures. Upstream Orca ships 20 mascots under fixed ids that bots store, so the
// ids stay and only their art changes: fifteen ids show the fifteen OctoTEK octopus robots and are the
// ones the picker offers; every other id shows the octopus whose role fits it best, so a colleague made
// before the swap (or from a template) shows an octopus too. The art lives under src/shared/bot-mascots
// and mobile/assets/bot-mascots; the outfits are refitted to each octopus in src/shared/bot-mascots/outfits.

/** The pictures a colleague can pick, in picker order. */
export const OCTOTEK_PICKABLE_MASCOT_IDS = [
  'A1',
  'B1',
  'D1',
  'G1',
  'Q1',
  'T1',
  'H1',
  'H2',
  'J1',
  'K2',
  'M1',
  'N1',
  'E1',
  'F1',
  'I1'
] as const

/** Each pickable picture's character, suggested as a new colleague's name. */
export const OCTOTEK_MASCOT_NAMES: Readonly<Record<string, string>> = {
  A1: 'Pip', // Main assistant and welcoming users
  B1: 'Byte', // Coding and technical help
  D1: 'Nova', // Creative ideas and brainstorming
  G1: 'Orbit', // Research and planning
  Q1: 'Mochi', // Customer support and guidance
  T1: 'Echo', // Communication and voice assistance
  H1: 'Miso',
  H2: 'Nori',
  J1: 'Kiki',
  K2: 'Boba',
  M1: 'Zuzu',
  N1: 'Lumi',
  E1: 'Bosco',
  F1: 'Suds',
  I1: 'Peek'
}

/** The character a picture's name suggestion comes from, for a mascot id; null for any other picture. */
export function octotekMascotName(id: string | null | undefined): string | null {
  return (id && OCTOTEK_MASCOT_NAMES[id]) || null
}

/** Which octopus each other upstream mascot id shows. Not shown in the app. */
export const OCTOTEK_MASCOT_ALIASES = {
  L2: 'Orbit',
  O1: 'Echo',
  P3: 'Orbit',
  R3: 'Mochi',
  S2: 'Echo'
} as const
