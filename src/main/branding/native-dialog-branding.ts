// OctoTEK: native dialogs are built from upstream copy in many places (startup failures, recovery, quit prompts).
// Branding them where Electron shows them covers every caller, including ones a later upstream merge adds.
import { dialog, type MessageBoxOptions, type MessageBoxSyncOptions } from 'electron'
import { brandProductCopy } from '../../shared/branding/product-brand'

let installed = false

function brand(text: string): string {
  return brandProductCopy(text, { english: false })
}

function brandOptions<T extends MessageBoxOptions | MessageBoxSyncOptions>(options: T): T {
  return {
    ...options,
    ...(options.title !== undefined ? { title: brand(options.title) } : {}),
    message: brand(options.message),
    ...(options.detail !== undefined ? { detail: brand(options.detail) } : {}),
    ...('checkboxLabel' in options && typeof options.checkboxLabel === 'string'
      ? { checkboxLabel: brand(options.checkboxLabel) }
      : {}),
    ...(options.buttons ? { buttons: options.buttons.map(brand) } : {})
  }
}

// Electron accepts (options) or (window, options); the options are always the last argument.
function withBrandedOptions<A extends unknown[]>(args: A): A {
  const last = args.length - 1
  const options = args[last]
  if (options === null || typeof options !== 'object' || !('message' in options)) {
    return args
  }
  const next = [...args] as A
  next[last] = brandOptions(options as MessageBoxOptions)
  return next
}

/** Brands every message box and error box the main process shows. Safe to call more than once. */
export function installNativeDialogBranding(): void {
  // Tests that mock electron may have no dialog.
  if (installed || !dialog?.showMessageBox) {
    return
  }
  installed = true
  const showMessageBox = dialog.showMessageBox.bind(dialog)
  const showMessageBoxSync = dialog.showMessageBoxSync.bind(dialog)
  const showErrorBox = dialog.showErrorBox.bind(dialog)
  dialog.showMessageBox = ((...args: Parameters<typeof dialog.showMessageBox>) =>
    showMessageBox(...withBrandedOptions(args))) as typeof dialog.showMessageBox
  dialog.showMessageBoxSync = ((...args: Parameters<typeof dialog.showMessageBoxSync>) =>
    showMessageBoxSync(...withBrandedOptions(args))) as typeof dialog.showMessageBoxSync
  dialog.showErrorBox = (title: string, content: string) =>
    showErrorBox(brand(title), brand(content))
}
