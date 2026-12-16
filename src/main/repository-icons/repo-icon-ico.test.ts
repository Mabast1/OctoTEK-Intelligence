import { describe, expect, it } from 'vitest'
import { decodeIco } from './repo-icon-ico'

function icoWith(entries: { width: number; bitCount: number; data: Buffer }[]): Buffer {
  const header = Buffer.from([0, 0, 1, 0, entries.length, 0])
  const directory = Buffer.alloc(entries.length * 16)
  let offset = header.length + directory.length
  entries.forEach((entry, index) => {
    const at = index * 16
    directory[at] = entry.width % 256
    directory[at + 1] = entry.width % 256
    directory.writeUInt16LE(1, at + 4)
    directory.writeUInt16LE(entry.bitCount, at + 6)
    directory.writeUInt32LE(entry.data.length, at + 8)
    directory.writeUInt32LE(offset, at + 12)
    offset += entry.data.length
  })
  return Buffer.concat([header, directory, ...entries.map((entry) => entry.data)])
}

/** A 2x2 24-bit DIB: bottom row red, top row blue, top-left masked transparent. */
function dib24(): Buffer {
  const header = Buffer.alloc(40)
  header.writeUInt32LE(40, 0)
  header.writeInt32LE(2, 4)
  header.writeInt32LE(4, 8)
  header.writeUInt16LE(1, 12)
  header.writeUInt16LE(24, 14)
  // Rows padded to 4 bytes, stored bottom-up: red row then blue row.
  const pixels = Buffer.from([0, 0, 255, 0, 0, 255, 0, 0, 255, 0, 0, 255, 0, 0, 0, 0])
  // AND mask rows (bottom-up), 4 bytes each: bottom row opaque, top row first pixel transparent.
  const mask = Buffer.from([0, 0, 0, 0, 0x80, 0, 0, 0])
  return Buffer.concat([header, pixels, mask])
}

describe('decodeIco', () => {
  it('returns the embedded PNG of the largest entry', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
    const decoded = decodeIco(
      icoWith([
        { width: 16, bitCount: 24, data: dib24() },
        { width: 256, bitCount: 32, data: png }
      ])
    )
    expect(decoded).toEqual({ kind: 'png', bytes: png })
  })

  it('decodes a bottom-up BMP entry with its transparency mask into premultiplied BGRA', () => {
    const decoded = decodeIco(icoWith([{ width: 2, bitCount: 24, data: dib24() }]))
    expect(decoded).toMatchObject({ kind: 'bitmap', width: 2, height: 2 })
    expect([...(decoded as { bgra: Buffer }).bgra]).toEqual([
      0, 0, 0, 0, 255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 255, 255
    ])
  })

  it('rejects entries that point past the end of the file', () => {
    const ico = icoWith([{ width: 16, bitCount: 32, data: dib24() }])
    expect(decodeIco(ico.subarray(0, -10))).toBeNull()
    expect(decodeIco(Buffer.from('not an icon'))).toBeNull()
  })
})
