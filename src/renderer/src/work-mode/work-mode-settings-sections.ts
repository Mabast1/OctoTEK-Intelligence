// Settings panes that only configure git: branch naming and Git AI Author, and
// worktree cleanup. Simple mode hides them; Developer mode shows everything.
const GIT_SETTINGS_SECTION_IDS = new Set(['git', 'workspace-cleanup'])

export function withoutGitSettingsSectionsUnless<T extends { id: string }>(
  showGit: boolean,
  sections: T[]
): T[] {
  return showGit
    ? sections
    : sections.filter((section) => !GIT_SETTINGS_SECTION_IDS.has(section.id))
}
