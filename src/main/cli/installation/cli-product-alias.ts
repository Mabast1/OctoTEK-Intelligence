import { basename, dirname, join } from 'node:path'
import type { CliInstallStatus } from '../../../shared/cli/cli-install-types'
import { CLI_PRODUCT_ALIAS, cliProductAliasFor } from '../../../shared/branding/product-brand'
import { CliPathRegistration } from '../command-paths/cli-path-registration'
import { buildMacPrivilegedSymlinkTransaction } from './cli-command-filesystem-transaction'

/**
 * OctoTEK: registers `octotek` beside the `orca` command, as a second link to the same launcher.
 * Additive only: nothing here changes or removes `orca`, and an alias failure never fails `orca`.
 * Windows ships `octotek.cmd` beside `orca.exe`, so its PATH entry already covers the alias.
 */
export abstract class CliProductAlias extends CliPathRegistration {
  protected productAliasPath(commandPath: string | null): string | null {
    const aliasName = cliProductAliasFor(this.commandName)
    if (
      !aliasName ||
      !commandPath ||
      this.commandPathOverride ||
      (this.platform !== 'darwin' && this.platform !== 'linux') ||
      basename(commandPath) === aliasName
    ) {
      return null
    }
    return join(dirname(commandPath), aliasName)
  }

  // Rides along in the admin prompt `orca` already needs, so registering never asks twice.
  protected override async privilegedCompanionCommand(
    action: 'install' | 'remove',
    commandPath: string,
    launcherPath: string
  ): Promise<string | null> {
    const aliasPath = this.productAliasPath(commandPath)
    if (!aliasPath) {
      return null
    }
    try {
      const inspected = await this.inspectStableSymlink(aliasPath, launcherPath)
      const state = inspected.status.state
      const nothingToDo = action === 'install' ? state === 'installed' : state === 'not_installed'
      if (state === 'conflict' || nothingToDo) {
        return null
      }
      return buildMacPrivilegedSymlinkTransaction({
        action,
        commandPath: aliasPath,
        launcherPath,
        inspected
      })
    } catch (error) {
      warnAlias(aliasPath, error)
      return null
    }
  }

  /** Names a missing `octotek` link beside a registered `orca`; the `orca` state itself is unchanged. */
  protected async withProductAliasStatus(status: CliInstallStatus): Promise<CliInstallStatus> {
    const aliasPath = this.productAliasPath(status.commandPath)
    if (
      !aliasPath ||
      status.state !== 'installed' ||
      status.installMethod !== 'symlink' ||
      !status.launcherPath ||
      this.isLinuxAppImage()
    ) {
      return status
    }
    try {
      const alias = await this.inspectSymlink(aliasPath, status.launcherPath)
      // A user's own `octotek` is theirs: never flag it, never replace it.
      if (alias.state === 'installed' || alias.state === 'conflict') {
        return status
      }
    } catch (error) {
      warnAlias(aliasPath, error)
      return status
    }
    return { ...status, missingAliasPath: aliasPath }
  }

  protected async installProductAlias(status: CliInstallStatus): Promise<void> {
    const aliasPath = this.productAliasPath(status.commandPath)
    if (!aliasPath || !status.launcherPath || status.installMethod !== 'symlink') {
      return
    }
    try {
      const alias = await this.inspectSymlink(aliasPath, status.launcherPath)
      if (alias.state === 'installed' || alias.state === 'conflict') {
        return
      }
      await this.installSymlink(alias)
    } catch (error) {
      warnAlias(aliasPath, error)
    }
  }

  protected async removeProductAlias(status: CliInstallStatus): Promise<void> {
    const aliasPath = this.productAliasPath(status.commandPath)
    if (!aliasPath || !status.launcherPath || status.installMethod !== 'symlink') {
      return
    }
    try {
      const alias = await this.inspectSymlink(aliasPath, status.launcherPath)
      if (alias.state === 'not_installed' || alias.state === 'conflict') {
        return
      }
      await this.removeSymlink(aliasPath)
    } catch (error) {
      warnAlias(aliasPath, error)
    }
  }
}

function warnAlias(aliasPath: string, error: unknown): void {
  console.warn(
    `[cli] Could not update the ${CLI_PRODUCT_ALIAS ?? 'octotek'} command at ${aliasPath}:`,
    error instanceof Error ? error.message : String(error)
  )
}
