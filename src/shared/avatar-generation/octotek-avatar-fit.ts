// OctoTEK: a generated octopus is placed like the built-in ones: no background, the same visual size
// (sqrt of its bounding box area) and centered, so it sits beside them in the picker and sidebar.

/** sqrt(w * h) of every built-in octopus's opaque bounds, as a share of the canvas side. */
export const OCTOPUS_SIZE_SHARE = 0.8125
/** A tall or wide octopus still keeps a small margin on every side. */
const MAX_EXTENT_SHARE = 0.96
// Image tools leave a faint haze of near-clear specks around the character; anything this clear goes.
const SOLID_ALPHA = 24
// Color distance (0..441) under which a pixel counts as the flat background, and the soft edge past it.
const BACKGROUND_TOLERANCE = 28
const EDGE_SOFTNESS = 28

export type PixelBounds = { left: number; top: number; width: number; height: number }

function distance(data: Uint8ClampedArray, index: number, rgb: readonly number[]): number {
  const dr = data[index] - rgb[0]
  const dg = data[index + 1] - rgb[1]
  const db = data[index + 2] - rgb[2]
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

/** The border's color when the image has an opaque, nearly flat background, else null. */
function flatBorderColor(data: Uint8ClampedArray, size: number): number[] | null {
  const border: number[] = []
  for (let i = 0; i < size; i += 1) {
    border.push(i, (size - 1) * size + i, i * size, i * size + size - 1)
  }
  const sum = [0, 0, 0]
  for (const pixel of border) {
    if (data[pixel * 4 + 3] < 250) {
      return null
    }
    sum[0] += data[pixel * 4]
    sum[1] += data[pixel * 4 + 1]
    sum[2] += data[pixel * 4 + 2]
  }
  const mean = sum.map((value) => value / border.length)
  const flat = border.filter((pixel) => distance(data, pixel * 4, mean) <= BACKGROUND_TOLERANCE)
  // A few border pixels may touch the character (a tentacle tip); most must be background.
  return flat.length >= border.length * 0.9 ? mean : null
}

/**
 * Clears a flat opaque background in place, flooding in from the edges so the character's own
 * matching colors (an ivory shell inside its outline) are kept. Returns whether anything changed.
 */
export function clearFlatBackground(data: Uint8ClampedArray, size: number): boolean {
  const background = flatBorderColor(data, size)
  if (!background) {
    return false
  }
  const seen = new Uint8Array(size * size)
  const stack: number[] = []
  const visit = (pixel: number): void => {
    if (seen[pixel]) {
      return
    }
    seen[pixel] = 1
    const away = distance(data, pixel * 4, background)
    if (away > BACKGROUND_TOLERANCE + EDGE_SOFTNESS) {
      return
    }
    if (away <= BACKGROUND_TOLERANCE) {
      data[pixel * 4 + 3] = 0
      stack.push(pixel)
      return
    }
    // The anti-aliased rim: partly see-through, and not flooded past.
    const keep = Math.max((away - BACKGROUND_TOLERANCE) / EDGE_SOFTNESS, 0.05)
    // Takes the background's share out of the rim's color, so no light halo shows on dark themes.
    for (let channel = 0; channel < 3; channel += 1) {
      const index = pixel * 4 + channel
      data[index] = (data[index] - background[channel] * (1 - keep)) / keep
    }
    data[pixel * 4 + 3] = Math.round(data[pixel * 4 + 3] * keep)
  }
  for (let i = 0; i < size; i += 1) {
    visit(i)
    visit((size - 1) * size + i)
    visit(i * size)
    visit(i * size + size - 1)
  }
  while (stack.length > 0) {
    const pixel = stack.pop() as number
    const x = pixel % size
    if (x > 0) {
      visit(pixel - 1)
    }
    if (x < size - 1) {
      visit(pixel + 1)
    }
    if (pixel >= size) {
      visit(pixel - size)
    }
    if (pixel < size * (size - 1)) {
      visit(pixel + size)
    }
  }
  return true
}

/** Clears the near-clear haze so no specks show and the bounds hug the character itself. */
export function clearFaintHaze(data: Uint8ClampedArray): void {
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] <= SOLID_ALPHA) {
      data[index] = 0
    }
  }
}

/** Whether the corners are see-through, as in a picture with real transparency. */
export function hasTransparentCorners(data: Uint8ClampedArray, size: number): boolean {
  const corners = [0, size - 1, size * (size - 1), size * size - 1]
  return corners.every((pixel) => data[pixel * 4 + 3] < SOLID_ALPHA)
}

/** The box around every solid pixel, or null for an empty picture. */
export function solidBounds(data: Uint8ClampedArray, size: number): PixelBounds | null {
  let left = size
  let top = size
  let right = -1
  let bottom = -1
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (data[(y * size + x) * 4 + 3] > SOLID_ALPHA) {
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 }
}

/** Where to draw `bounds` on a `size` canvas so it matches the built-in octopi. */
export function octopusPlacement(
  bounds: PixelBounds,
  size: number
): { scale: number; x: number; y: number } {
  const byArea = (OCTOPUS_SIZE_SHARE * size) / Math.sqrt(bounds.width * bounds.height)
  const byExtent = (MAX_EXTENT_SHARE * size) / Math.max(bounds.width, bounds.height)
  const scale = Math.min(byArea, byExtent)
  return {
    scale,
    x: (size - bounds.width * scale) / 2 - bounds.left * scale,
    y: (size - bounds.height * scale) / 2 - bounds.top * scale
  }
}
