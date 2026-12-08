import type { NativeImage } from 'electron'
import { MAX_REPO_ICON_UPLOAD_BYTES } from '../../shared/repository/appearance/repo-icon'
import { detectImageFileSignature } from '../../shared/file-content/image-file-signature'
import { readRasterImageDimensions } from '../../shared/file-preview/raster-image-dimensions'
import { decodeIco, isIcoBuffer } from './repo-icon-ico'

/** Repo logos are drawn at 16-40px; 128px keeps them crisp on 2x screens. */
const NORMALIZED_ICON_SIDE = 128
// Refuse decode-bomb dimensions before the native decoder sees them.
const MAX_DECODE_SIDE = 4096

export type NormalizedRepoIconImage = { mimeType: 'image/png' | 'image/webp'; bytes: Buffer }

type NativeImageFactory = {
  createFromBuffer: (buffer: Buffer) => NativeImage
  createFromBitmap: (buffer: Buffer, options: { width: number; height: number }) => NativeImage
}

// Loaded lazily so plain PNG/WebP detection never needs Electron.
async function nativeImageModule(): Promise<NativeImageFactory> {
  return (await import('electron')).nativeImage
}

async function shrinkToPng(bytes: Buffer): Promise<NormalizedRepoIconImage | null> {
  const dimensions = readRasterImageDimensions(bytes)
  if (!dimensions || dimensions.width > MAX_DECODE_SIDE || dimensions.height > MAX_DECODE_SIDE) {
    return null
  }
  const image = (await nativeImageModule()).createFromBuffer(bytes)
  if (image.isEmpty()) {
    return null
  }
  const { width, height } = image.getSize()
  const scale = NORMALIZED_ICON_SIDE / Math.max(width, height)
  const resized =
    scale < 1
      ? image.resize({
          width: Math.max(1, Math.round(width * scale)),
          height: Math.max(1, Math.round(height * scale)),
          quality: 'best'
        })
      : image
  const png = resized.toPNG()
  return png.length > 0 && png.length <= MAX_REPO_ICON_UPLOAD_BYTES
    ? { mimeType: 'image/png', bytes: png }
    : null
}

/** Turns a repo's favicon/logo file (PNG, WebP, JPEG or ICO) into a small PNG or WebP the icon can store. */
export async function normalizeRepoIconImage(
  buffer: Buffer
): Promise<NormalizedRepoIconImage | null> {
  if (isIcoBuffer(buffer)) {
    const decoded = decodeIco(buffer)
    if (!decoded) {
      return null
    }
    if (decoded.kind === 'png') {
      return normalizeRepoIconImage(decoded.bytes)
    }
    const png = (await nativeImageModule())
      .createFromBitmap(decoded.bgra, { width: decoded.width, height: decoded.height })
      .toPNG()
    return png.length > 0 ? { mimeType: 'image/png', bytes: png } : null
  }

  const signature = detectImageFileSignature(buffer)
  if (signature?.mimeType === 'image/png' || signature?.mimeType === 'image/webp') {
    if (buffer.length <= MAX_REPO_ICON_UPLOAD_BYTES) {
      return { mimeType: signature.mimeType, bytes: buffer }
    }
    // Electron's native decoder reads PNG and JPEG on every platform, but not WebP.
    return signature.mimeType === 'image/png' ? shrinkToPng(buffer) : null
  }
  return signature?.mimeType === 'image/jpeg' ? shrinkToPng(buffer) : null
}
