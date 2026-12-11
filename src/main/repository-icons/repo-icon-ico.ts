// Decodes Windows .ico files (favicon.ico) without native help so every platform reads them alike.

export type DecodedIcoImage =
  | { kind: 'png'; bytes: Buffer }
  /** Premultiplied BGRA rows, top-down, ready for nativeImage.createFromBitmap. */
  | { kind: 'bitmap'; bgra: Buffer; width: number; height: number }

type IcoEntry = { width: number; height: number; bitCount: number; size: number; offset: number }

const ICO_HEADER_BYTES = 6
const ICO_ENTRY_BYTES = 16
const MAX_ICO_ENTRIES = 64
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function isIcoBuffer(buffer: Uint8Array): boolean {
  return (
    buffer.length >= ICO_HEADER_BYTES &&
    buffer[0] === 0 &&
    buffer[1] === 0 &&
    buffer[2] === 1 &&
    buffer[3] === 0 &&
    buffer[4] + buffer[5] * 256 > 0
  )
}

function readEntries(buffer: Buffer): IcoEntry[] {
  const count = Math.min(buffer.readUInt16LE(4), MAX_ICO_ENTRIES)
  const entries: IcoEntry[] = []
  for (let index = 0; index < count; index++) {
    const at = ICO_HEADER_BYTES + index * ICO_ENTRY_BYTES
    if (at + ICO_ENTRY_BYTES > buffer.length) {
      break
    }
    const size = buffer.readUInt32LE(at + 8)
    const offset = buffer.readUInt32LE(at + 12)
    if (size === 0 || offset + size > buffer.length) {
      continue
    }
    entries.push({
      width: buffer[at] || 256,
      height: buffer[at + 1] || 256,
      bitCount: buffer.readUInt16LE(at + 6),
      size,
      offset
    })
  }
  return entries
}

/** Largest image wins; equal sizes prefer more color depth. */
function bestEntry(entries: IcoEntry[]): IcoEntry | null {
  return entries.reduce<IcoEntry | null>((best, entry) => {
    if (!best) {
      return entry
    }
    const area = entry.width * entry.height
    const bestArea = best.width * best.height
    return area > bestArea || (area === bestArea && entry.bitCount > best.bitCount) ? entry : best
  }, null)
}

function decodeDib(dib: Buffer): DecodedIcoImage | null {
  if (dib.length < 40) {
    return null
  }
  const headerSize = dib.readUInt32LE(0)
  const width = dib.readInt32LE(4)
  // ICO DIBs store the color rows and the AND mask rows, so the height is doubled.
  const height = Math.abs(dib.readInt32LE(8)) / 2
  const bitCount = dib.readUInt16LE(14)
  const compression = dib.readUInt32LE(16)
  if (
    headerSize < 40 ||
    width <= 0 ||
    width > 256 ||
    !Number.isInteger(height) ||
    height <= 0 ||
    height > 256 ||
    compression !== 0 ||
    ![1, 4, 8, 24, 32].includes(bitCount)
  ) {
    return null
  }
  const paletteCount = bitCount <= 8 ? dib.readUInt32LE(32) || 1 << bitCount : 0
  const paletteOffset = headerSize
  const pixelOffset = paletteOffset + paletteCount * 4
  const rowBytes = Math.floor((width * bitCount + 31) / 32) * 4
  const maskOffset = pixelOffset + rowBytes * height
  const maskRowBytes = Math.floor((width + 31) / 32) * 4
  const hasMask = maskOffset + maskRowBytes * height <= dib.length
  if (maskOffset > dib.length) {
    return null
  }

  const bgra = Buffer.alloc(width * height * 4)
  let anyAlpha = false
  for (let y = 0; y < height; y++) {
    // DIB rows are stored bottom-up.
    const row = pixelOffset + (height - 1 - y) * rowBytes
    for (let x = 0; x < width; x++) {
      const out = (y * width + x) * 4
      if (bitCount === 32) {
        dib.copy(bgra, out, row + x * 4, row + x * 4 + 4)
        anyAlpha ||= bgra[out + 3] !== 0
        continue
      }
      if (bitCount === 24) {
        dib.copy(bgra, out, row + x * 3, row + x * 3 + 3)
      } else {
        const bit = x * bitCount
        const byte = dib[row + (bit >> 3)]
        const shift = 8 - bitCount - (bit & 7)
        const paletteIndex = (byte >> shift) & ((1 << bitCount) - 1)
        const color = paletteOffset + Math.min(paletteIndex, paletteCount - 1) * 4
        dib.copy(bgra, out, color, color + 3)
      }
      bgra[out + 3] = 255
    }
  }

  // 32-bit icons with an empty alpha channel, and all lower depths, take transparency from the AND mask.
  if (hasMask && (bitCount < 32 || !anyAlpha)) {
    for (let y = 0; y < height; y++) {
      const row = maskOffset + (height - 1 - y) * maskRowBytes
      for (let x = 0; x < width; x++) {
        const transparent = (dib[row + (x >> 3)] >> (7 - (x & 7))) & 1
        bgra[(y * width + x) * 4 + 3] = transparent ? 0 : 255
      }
    }
  } else if (bitCount === 32 && !anyAlpha) {
    for (let index = 3; index < bgra.length; index += 4) {
      bgra[index] = 255
    }
  }

  for (let index = 0; index < bgra.length; index += 4) {
    const alpha = bgra[index + 3]
    if (alpha !== 255) {
      bgra[index] = Math.round((bgra[index] * alpha) / 255)
      bgra[index + 1] = Math.round((bgra[index + 1] * alpha) / 255)
      bgra[index + 2] = Math.round((bgra[index + 2] * alpha) / 255)
    }
  }
  return { kind: 'bitmap', bgra, width, height }
}

/** The largest image in an .ico, as its embedded PNG or as a decoded bitmap. */
export function decodeIco(buffer: Buffer): DecodedIcoImage | null {
  if (!isIcoBuffer(buffer)) {
    return null
  }
  const entry = bestEntry(readEntries(buffer))
  if (!entry) {
    return null
  }
  const image = buffer.subarray(entry.offset, entry.offset + entry.size)
  if (image.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    return { kind: 'png', bytes: Buffer.from(image) }
  }
  return decodeDib(image)
}
