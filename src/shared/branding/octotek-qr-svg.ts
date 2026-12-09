import { OCTOTEK_LOGO_PATH, OCTOTEK_LOGO_VIEWBOX } from './octotek-logo'

// OctoTEK: branded QR code. Rounded charcoal modules, rounded finder eyes, and the octopus on a
// pink tile in the middle. Built for error correction level Q (25% recovery) or higher, so the logo, which
// covers about 5% of the code, leaves plenty of margin for phone cameras.

const INK = '#2A2530'
const TILE = '#F24E6E'
const PAPER = '#FFFFFF'

export const OCTOTEK_QR_QUIET_ZONE_MODULES = 3
// Share of the code's width the logo tile may cover (about 5% of the area).
const LOGO_SHARE = 0.22

export type QrModules = {
  size: number
  get: (row: number, col: number) => boolean | number
}

function isFinderModule(size: number, row: number, col: number): boolean {
  const inBand = (v: number, start: number): boolean => v >= start && v < start + 7
  return (
    (inBand(row, 0) && inBand(col, 0)) ||
    (inBand(row, 0) && inBand(col, size - 7)) ||
    (inBand(row, size - 7) && inBand(col, 0))
  )
}

// Odd module count so the hole sits on the center module.
export function logoHoleModules(size: number): number {
  let hole = Math.round(size * LOGO_SHARE)
  if (hole % 2 === 0) {
    hole += 1
  }
  return Math.max(5, hole)
}

function finderEye(x: number, y: number): string {
  // 7x7 ring, then a 3x3 center, both rounded. Units are modules.
  return (
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="${INK}" stroke-width="1"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="${INK}"/>`
  )
}

export function renderOctotekQrSvg(modules: QrModules): string {
  const { size } = modules
  const quiet = OCTOTEK_QR_QUIET_ZONE_MODULES
  const total = size + quiet * 2
  const hole = logoHoleModules(size)
  const holeStart = (size - hole) / 2
  const inHole = (row: number, col: number): boolean =>
    row >= holeStart && row < holeStart + hole && col >= holeStart && col < holeStart + hole

  const dots: string[] = []
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (!modules.get(row, col) || isFinderModule(size, row, col) || inHole(row, col)) {
        continue
      }
      // A slightly inset rounded square reads as a dot but keeps the module's full footprint.
      dots.push(`M${col + 0.06} ${row + 0.06}h0.88v0.88h-0.88z`)
    }
  }

  // Logo tile: pink rounded square, white octopus centered with padding.
  const tilePad = 0.5
  const tileX = holeStart + tilePad
  const tileSize = hole - tilePad * 2
  const logoHeight = tileSize * 0.68
  const logoScale = logoHeight / OCTOTEK_LOGO_VIEWBOX.height
  const logoWidth = OCTOTEK_LOGO_VIEWBOX.width * logoScale
  const logoX = tileX + (tileSize - logoWidth) / 2
  const logoY = tileX + (tileSize - logoHeight) / 2

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-quiet} ${-quiet} ${total} ${total}" shape-rendering="geometricPrecision">`,
    `<rect x="${-quiet}" y="${-quiet}" width="${total}" height="${total}" rx="${quiet * 0.9}" fill="${PAPER}"/>`,
    `<path d="${dots.join('')}" fill="${INK}" stroke="${INK}" stroke-width="0.12" stroke-linejoin="round"/>`,
    finderEye(0, 0),
    finderEye(size - 7, 0),
    finderEye(0, size - 7),
    `<rect x="${tileX}" y="${tileX}" width="${tileSize}" height="${tileSize}" rx="${tileSize * 0.24}" fill="${TILE}"/>`,
    `<path transform="translate(${logoX} ${logoY}) scale(${logoScale})" fill="#FFFFFF" fill-rule="evenodd" d="${OCTOTEK_LOGO_PATH}"/>`,
    '</svg>'
  ]
  return parts.join('')
}
