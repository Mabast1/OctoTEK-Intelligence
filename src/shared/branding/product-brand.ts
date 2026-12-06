import { isCatalogObject } from '../i18n/i18n-catalog-object'

/** The name people see for this fork; upstream copy says "Orca" and is rewritten at display time. */
export const PRODUCT_NAME = 'OctoTEK'

/** Electron userData folder: package.json productName, so CLI and offline hooks must use the same name. */
export const USER_DATA_FOLDER_NAME = PRODUCT_NAME

// Nested helper bundles keep their upstream names on disk, so copy naming them must match.
const UPSTREAM_NAME = /\bOrca\b(?! (?:Computer Use|Menu Bar|Agents)\b)/g

/** Rewrites the upstream product name in display copy; leaves `orca` commands, paths and schemes alone. */
export function brandProductCopy(text: string): string {
  return text.includes('Orca') ? text.replace(UPSTREAM_NAME, PRODUCT_NAME) : text
}

/** Applies brandProductCopy to every string in a nested i18n catalog. */
export function brandProductCatalog(catalog: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(catalog).map(([key, value]) => [key, brandCatalogValue(value)])
  )
}

function brandCatalogValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return brandProductCopy(value)
  }
  if (Array.isArray(value)) {
    return value.map(brandCatalogValue)
  }
  if (isCatalogObject(value)) {
    return brandProductCatalog(value)
  }
  return value
}

/** GitHub owner/repo whose releases feed this build's updater, so upstream Orca builds never install over it. */
export const RELEASE_REPOSITORY = 'Mabast1/orca'
export const RELEASE_REPOSITORY_URL = `https://github.com/${RELEASE_REPOSITORY}`
