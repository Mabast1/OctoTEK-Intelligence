const { execFileSync } = require('node:child_process')
const { existsSync, readdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const LSREGISTER =
  '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'

/**
 * Local packages in dist/ share the installed app's bundle ID, so macOS lists them as a second
 * OctoTEK. Keep them out of Spotlight, Launchpad and Open With; CI release builds are untouched.
 */
function hideLocalMacBuilds(outDir, env = process.env, platform = process.platform) {
  if (platform !== 'darwin' || env.CI || !existsSync(outDir)) {
    return []
  }
  writeFileSync(join(outDir, '.metadata_never_index'), '')
  for (const entry of readdirSync(outDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('mac')) {
      continue
    }
    for (const name of readdirSync(join(outDir, entry.name))) {
      if (name.endsWith('.app')) {
        try {
          execFileSync(LSREGISTER, ['-u', join(outDir, entry.name, name)], { stdio: 'ignore' })
        } catch {
          // Unregistering is best effort; the never-index marker still hides the build.
        }
      }
    }
  }
  return []
}

module.exports = { hideLocalMacBuilds }
