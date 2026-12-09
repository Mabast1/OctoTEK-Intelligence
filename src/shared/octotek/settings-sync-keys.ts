import type { GlobalSettings } from '../settings/global-settings-types'

/**
 * Settings that follow a signed-in person to every computer: look and preferences only.
 * Never add paths, shells, accounts, tokens, cookies, env vars, proxy or pairing settings,
 * one-shot migration flags, or anything that names something on this computer.
 */
export const OCTOTEK_SYNCED_SETTING_KEYS = [
  // App look
  'theme',
  'leftSidebarAppearanceMode',
  'leftSidebarTintColor',
  'leftSidebarTintOpacity',
  'appFontFamily',
  'uiLanguage',
  'pluginAppThemeLight',
  'pluginAppThemeDark',
  'reduceVisualEffects',
  'showTitlebarAppName',
  'compactWorktreeCards',
  // Terminal look
  'terminalFontSize',
  'terminalFontFamily',
  'terminalFontWeight',
  'terminalFontWeightBold',
  'terminalLineHeight',
  'terminalLigatures',
  'terminalCursorStyle',
  'terminalCursorBlink',
  'terminalCursorOpacity',
  'terminalThemeDark',
  'terminalThemeLight',
  'terminalUseSeparateLightTheme',
  'terminalCustomThemes',
  'terminalColorOverrides',
  'terminalColorOverridesLight',
  'terminalBoldBrightColors',
  'terminalInactivePaneOpacity',
  'terminalActivePaneOpacity',
  'terminalBackgroundOpacity',
  'terminalMinimumContrastRatio',
  'terminalPaddingX',
  'terminalPaddingY',
  'terminalDividerColorDark',
  'terminalDividerColorLight',
  'terminalDividerThicknessPx',
  // Terminal behavior
  'terminalScrollSensitivity',
  'terminalFastScrollSensitivity',
  'terminalMouseHideWhileTyping',
  'terminalWordSeparator',
  'terminalQuickCommands',
  'terminalRightClickToPaste',
  'terminalFocusFollowsMouse',
  'terminalClipboardOnSelect',
  'terminalCopyTrimsGutter',
  'terminalLinkClickBehavior',
  'terminalShortcutPolicy',
  // Editor
  'editorThemeLight',
  'editorThemeDark',
  'editorFontFamily',
  'editorFontSize',
  'editorFontWeight',
  'editorLineHeight',
  'editorLigatures',
  'editorAutoSave',
  'editorAutoSaveDelayMs',
  'editorMinimapEnabled',
  'editorInlineBlame',
  'editorWordWrap',
  'editorPreviewTabsEnabled',
  'richMarkdownSpellcheckEnabled',
  'markdownDefaultViewMode',
  'markdownReviewToolsEnabled',
  // Diffs and source control
  'diffDefaultView',
  'diffWordWrap',
  'diffShowWhitespace',
  'diffCollapseUnchangedRegions',
  'combinedDiffFileTreeVisibleByDefault',
  'sourceControlViewMode',
  'sourceControlGroupOrder',
  'branchPrefix',
  'branchPrefixCustom',
  'autoRenameBranchFromWork',
  // Layout, tabs and chat
  'rightSidebarOpenByDefault',
  'showTasksButton',
  'showAutomationsButton',
  'showArtifactsButton',
  'showSkillsButton',
  'ctrlTabOrderMode',
  'tabAutoGenerateTitle',
  'confirmClosePinnedTab',
  'nativeChatQueueFollowUps',
  'nativeChatInlineVisuals',
  'nativeChatLinkPreviews',
  'nativeChatComposerSpellcheck',
  'defaultTuiAgent',
  'defaultTaskViewPreset',
  // Notifications
  'notifications'
] as const satisfies readonly (keyof GlobalSettings)[]

export type OctotekSyncedSettingKey = (typeof OCTOTEK_SYNCED_SETTING_KEYS)[number]

const SYNCED = new Set<string>(OCTOTEK_SYNCED_SETTING_KEYS)

export function isOctotekSyncedSettingKey(key: string): key is OctotekSyncedSettingKey {
  return SYNCED.has(key)
}
