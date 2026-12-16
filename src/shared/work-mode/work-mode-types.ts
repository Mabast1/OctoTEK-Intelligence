/** Simple leads with chat, files and colleagues and hides git chrome; developer is the full app. */
export type WorkMode = 'simple' | 'developer'

export type WorkRoleId =
  | 'developer'
  | 'engineering'
  | 'design'
  | 'sales'
  | 'finance'
  | 'it'
  | 'other'

/** Starter colleague sets a role can offer (PINTELLA-16 fills these in). */
export type WorkRoleColleaguePackId = 'engineering' | 'design' | 'sales' | 'finance' | 'it'

export type WorkModeSettings = {
  /** The person's answer to "What kind of work do you do?". Absent until asked. */
  workRole?: WorkRoleId
  /** Absent means developer, so existing installs keep the full app. */
  workMode?: WorkMode
}
