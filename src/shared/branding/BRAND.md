# Product name: one setting

`brand.json` in this folder is the only place the product name lives. To rename the app:

1. Edit `productName` (and `cliCommand`) in `brand.json`. `trademark` ("™") follows the name in everything people read (PRODUCT_DISPLAY_NAME); it never goes into ids, file or bundle names, paths, folders or commands.
   Add the old name to `previousProductNames`.
2. Run `pnpm brand:agent-docs` so skill guides agents read use the new name, then regenerate skill bundles.
3. Run `pnpm verify:octotek-visible-orca` and the unit tests.

Everything else reads it: the app UI (`product-brand.ts`), the Mac/Windows build
(`config/electron-builder.config.cjs`, helper app display names, permission prompts), the release
workflow, the CLI command, agent text, the phone app (`mobile/app.config.js`) and the
`octotek-cloud` workers.

## Never follows the name (frozen in `product-brand.ts`)

- `APP_STORAGE_NAME` ("OctoTEK"): package.json `productName`, the Electron app name, the settings
  folder (`Application Support/OctoTEK`, `%APPDATA%\OctoTEK`) and the macOS Keychain key
  "OctoTEK Safe Storage". Changing it would lose every setting and saved sign-in.
- Bundle ids (`io.octotek.app`, helper and mobile ids) and the signing certificate.
- Helper app file names inside the bundle ("OctoTEK Agents.app", "OctoTEK Computer Use.app",
  "OctoTEK Menu Bar.app"): running agent terminals and the launcher find each other by these paths.
  Their visible names (menus, permission prompts) follow the product name.
- Upstream identifiers: the `orca` command, `~/.orca`, `ORCA_*`, `orca://`, `[Orca: …]` labels.
- Company hosts: octotek.io, portal.octotek.io, share.octotek.io.
