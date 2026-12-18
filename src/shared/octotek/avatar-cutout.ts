// A colleague picture's character, taken off the plain background it was drawn on: the area that reaches
// the picture's edge, grown pixel by pixel while the color stays close, plus enclosed pockets of exactly
// that color. The edge is softened and the background's tint taken out of it, so no colored fringe is
// left. A picture whose edge isn't plain (a photo of a room), or whose character is the background's own
// color, is left whole. Runs in the app when a picture is set, and in a call tile's page for a picture
// sent without its layers, so it is one self-contained function: no imports, nothing from outside it.

export type AvatarCutout =
  | { mode: 'clear' }
  | { mode: 'whole' }
  | { mode: 'cut'; box: { x: number; y: number; w: number; h: number } }

/** Cuts `data` (RGBA, `w` by `h`) in place when its background is plain. */
export function cutAvatarBackground(data: Uint8ClampedArray, w: number, h: number): AvatarCutout {
  const n = w * h
  const dist = (a: number, c: number[]): number => {
    const dr = data[a]! - c[0]!
    const dg = data[a + 1]! - c[1]!
    const db = data[a + 2]! - c[2]!
    return Math.sqrt(dr * dr + dg * dg + db * db)
  }
  // The edge: how much is already clear, and the color most of the rest shares.
  const edge: number[] = []
  for (let x = 0; x < w; x += 2) {
    edge.push(x, (h - 1) * w + x)
  }
  for (let y = 0; y < h; y += 2) {
    edge.push(y * w, y * w + w - 1)
  }
  let clear = 0
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  let best: { n: number; r: number; g: number; b: number } | null = null
  for (const at of edge) {
    const p = at * 4
    if (data[p + 3]! < 16) {
      clear++
      continue
    }
    const key = ((data[p]! >> 4) << 8) | ((data[p + 1]! >> 4) << 4) | (data[p + 2]! >> 4)
    const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    buckets.set(key, bucket)
    bucket.n++
    bucket.r += data[p]!
    bucket.g += data[p + 1]!
    bucket.b += data[p + 2]!
    if (!best || bucket.n > best.n) {
      best = bucket
    }
  }
  if (!best) {
    return { mode: 'clear' }
  }
  const bg = [best.r / best.n, best.g / best.n, best.b / best.n]
  let close = 0
  for (const at of edge) {
    if (data[at * 4 + 3]! >= 16 && dist(at * 4, bg) < 34) {
      close++
    }
  }
  if (clear + close < edge.length * 0.85) {
    return { mode: 'whole' }
  }
  if (clear >= edge.length * 0.85) {
    return { mode: 'clear' }
  }
  // Grow the background in from the edge: near its color, and smooth from pixel to pixel.
  const NEAR = 30
  const STEP = 18
  const mask = new Uint8Array(n)
  const stack: number[] = []
  const isBg = (q: number): boolean => data[q * 4 + 3]! < 16 || dist(q * 4, bg) < NEAR
  for (const at of edge) {
    if (!mask[at] && isBg(at)) {
      mask[at] = 1
      stack.push(at)
    }
  }
  while (stack.length) {
    const p = stack.pop()!
    const px = p % w
    const a0 = p * 4
    for (const q of [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q < 0 || q >= n || mask[q]) {
        continue
      }
      const qa = q * 4
      const smooth =
        Math.abs(data[qa]! - data[a0]!) +
          Math.abs(data[qa + 1]! - data[a0 + 1]!) +
          Math.abs(data[qa + 2]! - data[a0 + 2]!) <
        STEP
      if (data[qa + 3]! < 16 || (isBg(q) && (data[a0 + 3]! < 16 || smooth))) {
        mask[q] = 1
        stack.push(q)
      }
    }
  }
  // Enclosed pockets of the very same color, big enough to be background showing through.
  const seen = new Uint8Array(n)
  const pocket: number[] = []
  for (let p = 0; p < n; p++) {
    if (mask[p] || seen[p] || data[p * 4 + 3]! < 16 || dist(p * 4, bg) >= 5) {
      continue
    }
    pocket.length = 0
    stack.push(p)
    seen[p] = 1
    while (stack.length) {
      const c = stack.pop()!
      const cx = c % w
      pocket.push(c)
      for (const d of [cx > 0 ? c - 1 : -1, cx < w - 1 ? c + 1 : -1, c - w, c + w]) {
        if (
          d >= 0 &&
          d < n &&
          !seen[d] &&
          !mask[d] &&
          data[d * 4 + 3]! >= 16 &&
          dist(d * 4, bg) < 5
        ) {
          seen[d] = 1
          stack.push(d)
        }
      }
    }
    if (pocket.length >= n * 0.004) {
      for (const c of pocket) {
        mask[c] = 1
      }
    }
  }
  // A character the same color as its background would be cut away with it: keep it whole instead.
  let inner = 0
  let gone = 0
  for (let y = Math.round(h * 0.25); y < h * 0.75; y += 2) {
    for (let x = Math.round(w * 0.3); x < w * 0.7; x += 2) {
      inner++
      gone += mask[y * w + x]!
    }
  }
  if (gone > inner * 0.06) {
    return { mode: 'whole' }
  }
  // Along the border, partly clear by how close the color is, then softened with its neighbors.
  const alpha = new Float32Array(n)
  for (let p = 0; p < n; p++) {
    if (mask[p]) {
      continue
    }
    let a = data[p * 4 + 3]! / 255
    const px = p % w
    let touch = false
    for (let oy = -1; oy <= 1 && !touch; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const q = p + oy * w + ox
        if ((ox || oy) && q >= 0 && q < n && Math.abs((q % w) - px) <= 1 && mask[q]) {
          touch = true
          break
        }
      }
    }
    if (touch) {
      a *= Math.max(0, Math.min(1, (dist(p * 4, bg) - 10) / (NEAR * 1.8)))
    }
    alpha[p] = a
  }
  let kept = 0
  let top = h
  let bottom = 0
  let left = w
  let right = 0
  for (let p = 0; p < n; p++) {
    const px = p % w
    let sum = 0
    let count = 0
    let mixed = false
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const q = p + oy * w + ox
        if (q < 0 || q >= n || Math.abs((q % w) - px) > 1) {
          continue
        }
        sum += alpha[q]!
        count++
        mixed ||= mask[q] !== mask[p]
      }
    }
    const s = mixed ? Math.min(alpha[p]!, sum / count) * 0.35 + alpha[p]! * 0.65 : alpha[p]!
    const o = p * 4
    if (s > 0 && s < 1) {
      for (let ch = 0; ch < 3; ch++) {
        data[o + ch] = Math.max(0, Math.min(255, (data[o + ch]! - (1 - s) * bg[ch]!) / s))
      }
    }
    data[o + 3] = Math.round(s * 255)
    if (s > 0.5) {
      kept++
      const py = (p - px) / w
      top = Math.min(top, py)
      bottom = Math.max(bottom, py)
      left = Math.min(left, px)
      right = Math.max(right, px)
    }
  }
  if (kept < n * 0.04) {
    return { mode: 'whole' }
  }
  return {
    mode: 'cut',
    box: { x: left / w, y: top / h, w: (right - left + 1) / w, h: (bottom - top + 1) / h }
  }
}
