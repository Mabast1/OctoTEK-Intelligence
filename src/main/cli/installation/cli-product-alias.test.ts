import { mkdirSync, mkdtempSync, readlinkSync, writeFileSync, existsSync, lstatSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { removeTreeSync } from '../../../shared/file-write/windows-transient-lock-removal'
import BRAND from '../../../shared/branding/brand.json'

// The product command comes from brand.json, so a rename needs no test edit.
const COMMAND = BRAND.cliCommand

// Branding is off under Vitest; load the installer as a real branded run sees it.
async function brandedInstaller() {
  vi.stubEnv('VITEST', '')
  vi.resetModules()
  return (await import('../cli-installer')).CliInstaller
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

function macFixture() {
  const root = mkdtempSync(join(tmpdir(), 'octotek-cli-alias-'))
  const resourcesPath = join(root, 'OctoTEK.app', 'Contents', 'Resources')
  mkdirSync(join(resourcesPath, 'bin'), { recursive: true })
  const launcherPath = join(resourcesPath, 'bin', 'orca')
  writeFileSync(launcherPath, '#!/bin/sh\n', { mode: 0o755 })
  const binDir = join(root, 'usr-local-bin')
  mkdirSync(binDir)
  const options = {
    platform: 'darwin' as const,
    isPackaged: true,
    resourcesPath,
    userDataPath: join(root, 'userData'),
    execPath: join(root, 'OctoTEK'),
    appPath: root,
    homePath: root,
    processPathEnv: '',
    commandPathOverride: null,
    defaultMacCommandPath: join(binDir, 'orca'),
    privilegedRunner: async () => {
      throw new Error('no admin prompt expected')
    }
  }
  return { root, binDir, launcherPath, options }
}

describe('product command beside orca', () => {
  it('adds and removes the product command with orca, and never touches a user-owned one', async () => {
    const CliInstaller = await brandedInstaller()
    const { root, binDir, launcherPath, options } = macFixture()
    try {
      const installer = new CliInstaller(options)
      expect((await installer.install()).state).toBe('installed')
      expect(readlinkSync(join(binDir, 'orca'))).toBe(launcherPath)
      expect(readlinkSync(join(binDir, COMMAND))).toBe(launcherPath)

      await installer.remove()
      expect(existsSync(join(binDir, 'orca'))).toBe(false)
      expect(existsSync(join(binDir, COMMAND))).toBe(false)

      writeFileSync(join(binDir, COMMAND), 'mine\n')
      expect((await installer.install()).state).toBe('installed')
      await installer.remove()
      expect(lstatSync(join(binDir, COMMAND)).isFile()).toBe(true)
    } finally {
      removeTreeSync(root)
    }
  })

  it('offers the product command for an orca registered before it, without changing the orca state', async () => {
    const CliInstaller = await brandedInstaller()
    const { root, binDir, options } = macFixture()
    try {
      const installer = new CliInstaller(options)
      await installer.install()
      removeTreeSync(join(binDir, COMMAND))

      const before = await installer.getStatus()
      expect(before).toMatchObject({
        state: 'installed',
        missingAliasPath: join(binDir, COMMAND)
      })

      const after = await installer.install()
      expect(after.state).toBe('installed')
      expect(after.missingAliasPath).toBeUndefined()
    } finally {
      removeTreeSync(root)
    }
  })
})
