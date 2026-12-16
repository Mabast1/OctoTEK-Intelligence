// Menu items that only make sense with git worktrees and the task board; Simple mode leaves them out.
export const DEVELOPER_ONLY_MENU_ITEM_IDS = new Set([
  'worktree.palette',
  'appearance.showTasksButton'
])

/** Drops developer-only items (and separators they leave doubled or dangling) in Simple mode. */
export function withoutDeveloperMenuItems(
  template: Electron.MenuItemConstructorOptions[],
  mode: { simpleMode?: boolean }
): Electron.MenuItemConstructorOptions[] {
  if (mode.simpleMode !== true) {
    return template
  }
  const kept = template
    .filter((item) => !(item.id && DEVELOPER_ONLY_MENU_ITEM_IDS.has(item.id)))
    .map((item) =>
      Array.isArray(item.submenu)
        ? { ...item, submenu: withoutDeveloperMenuItems(item.submenu, mode) }
        : item
    )
  return kept.filter((item, index) => {
    if (item.type !== 'separator') {
      return true
    }
    const previous = kept[index - 1]
    return index > 0 && index < kept.length - 1 && previous?.type !== 'separator'
  })
}
