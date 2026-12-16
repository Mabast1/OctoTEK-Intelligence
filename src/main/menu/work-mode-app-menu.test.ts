import { describe, expect, it } from 'vitest'
import { withoutDeveloperMenuItems } from './work-mode-app-menu'

describe('withoutDeveloperMenuItems', () => {
  const view = {
    label: 'View',
    submenu: [
      { label: 'Zoom In' },
      { type: 'separator' as const },
      { id: 'worktree.palette', label: 'Open Worktree Palette' },
      { type: 'separator' as const },
      { label: 'Toggle Full Screen' },
      { type: 'separator' as const },
      { id: 'appearance.showTasksButton', label: 'Show Tasks Button' }
    ]
  }

  it('keeps the menu as is in developer mode', () => {
    expect(withoutDeveloperMenuItems([view], { simpleMode: false })).toEqual([view])
  })

  it('drops worktree and task items in simple mode without leaving stray separators', () => {
    const [simpleView] = withoutDeveloperMenuItems([view], { simpleMode: true })
    expect(simpleView.submenu).toEqual([
      { label: 'Zoom In' },
      { type: 'separator' },
      { label: 'Toggle Full Screen' }
    ])
  })
})
