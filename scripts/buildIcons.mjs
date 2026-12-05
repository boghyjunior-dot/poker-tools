/**
 * The site's icon, drawn once and written out in every shape a browser asks
 * for.
 *
 *     node scripts/buildIcons.mjs
 *
 * The mark is a spade on an indigo tile: the suit says what the site is
 * about at sixteen pixels, where a hand of cards or a wordmark would be mud,
 * and the indigo is the one the bar and the links already use. White on
 * indigo rather than the other way round because a tab strip can be light or
 * dark and this has to survive both.
 *
 * Geometry lives here and nowhere else. The SVG below and the pixels beside
 * it come out of the same numbers, so the icon cannot drift between the one
 * modern browsers read and the one an iPhone pins to a home screen.
 *
 * Why a rasteriser of our own, rather than a library: the shapes are a
 * rounded rectangle, two circles, a triangle and a tapered stem, each of
 * which can be asked "is this point inside you" in one line of arithmetic.
 * Sampling that four by four per pixel is a page of code and no dependency,
 * against pulling in an SVG renderer and a PNG encoder to draw six shapes.
 */

import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC = path.resolve(HERE, '..', 'public')

/** Everything is drawn in a 32-unit square and scaled to the size asked for. */
const BOX = 32

/** indigo-600, the accent the bar and every link already use. */
const TILE = [79, 70, 229]
const PIP = [255, 255, 255]

/** The corner radius of the tile, in design units. */
const RADIUS = 7

/**
 * The spade, as the right half of its outline.
 *
 * It is one curve rather than a lobe here and a stem there: the waist of a
 * spade is concave, and two circles and a trapezoid cannot make that join —
 * they leave the stem hanging below a pair of balls, which is what the first
 * draft of this file did.
 *
 * Four cubics from the apex down to the right of the foot, each
 * `[c1, c2, end]` carrying on from the one before. The left half is this
 * mirrored in x = AXIS, so the thing cannot come out lopsided.
 */
const AXIS = 16
const APEX = { x: AXIS, y: 4.55 }
const RIGHT_HALF = [
  // Down from the point, bulging out into the shoulder of the lobe.
  [{ x: 17.73, y: 9.3 }, { x: 26.15, y: 13.19 }, { x: 26.37, y: 17.51 }],
  // Round the bottom of the lobe and back up under it. It ends heading up
  // and inwards, so the waist meets it in a cusp — which is what a spade
  // has there, not a smooth join.
  [{ x: 26.58, y: 21.18 }, { x: 23.13, y: 23.13 }, { x: 19.24, y: 21.62 }],
  // The stem: down past the narrowest point and out to the foot.
  [{ x: 17.94, y: 23.78 }, { x: 17.4, y: 25.72 }, { x: 19.89, y: 27.45 }],
  // Across the foot to the axis, flat.
  [{ x: 18.59, y: 27.45 }, { x: 17.3, y: 27.45 }, { x: AXIS, y: 27.45 }],
]
// The mark sits in 4.55 of tile on every side — about a seventh. Less and
// the rounded corners crowd it; more and the spade is mud at sixteen pixels.

/** One cubic, flattened into points. Sixteen a curve: smooth past 512px. */
function flatten(p0, [c1, c2, p1], into) {
  for (let i = 1; i <= 16; i++) {
    const t = i / 16
    const u = 1 - t
    into.push({
      x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y,
    })
  }
  return p1
}

/** The whole outline, as one closed polygon, right half then left. */
const SPADE = (() => {
  const right = [APEX]
  let at = APEX
  for (const segment of RIGHT_HALF) at = flatten(at, segment, right)
  // The mirror, walked back up to the apex. The point on the axis and the
  // apex itself are shared, so neither is repeated.
  const left = right
    .slice(1, -1)
    .reverse()
    .map((p) => ({ x: 2 * AXIS - p.x, y: p.y }))
  return right.concat(left)
})()

/** Ray casting: cross the outline an odd number of times and you are in it. */
function inSpade(x, y) {
  let inside = false
  for (let i = 0, j = SPADE.length - 1; i < SPADE.length; j = i++) {
    const a = SPADE[i]
    const b = SPADE[j]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside
    }
  }
  return inside
}

/** Is the point inside a rounded rectangle covering the whole box? */
function inTile(x, y, radius) {
  if (x < 0 || y < 0 || x > BOX || y > BOX) return false
  if (radius <= 0) return true
  const cx = Math.min(Math.max(x, radius), BOX - radius)
  const cy = Math.min(Math.max(y, radius), BOX - radius)
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= radius * radius
}

/**
 * The icon as RGBA pixels.
 *
 * Four by four samples a pixel, which is enough: there are two edges in the
 * whole drawing that are not straight, and both are circles.
 */
function render(size, radius) {
  const data = Buffer.alloc(size * size * 4)
  const samples = 4
  const step = BOX / size / samples
  const offset = step / 2

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let tile = 0
      let pip = 0
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const x = (px * BOX) / size + sx * step + offset
          const y = (py * BOX) / size + sy * step + offset
          if (inTile(x, y, radius)) {
            tile++
            if (inSpade(x, y)) pip++
          }
        }
      }
      const total = samples * samples
      const i = (py * size + px) * 4
      if (tile === 0) continue
      const coverage = tile / total
      const pipShare = pip / tile
      // The pip is composited over the tile first, then the pair is let out
      // to the transparent corner — so a corner pixel fades without the
      // white bleeding past the indigo it sits on.
      for (let channel = 0; channel < 3; channel++) {
        data[i + channel] = Math.round(
          TILE[channel] * (1 - pipShare) + PIP[channel] * pipShare,
        )
      }
      data[i + 3] = Math.round(coverage * 255)
    }
  }
  return data
}

// ------------------------------------------------------------------- PNG --

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, body) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(body.length)
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), body])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(typed))
  return Buffer.concat([length, typed, crc])
}

function png(width, rgba, height = width) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // truecolour with alpha
  // compression, filter and interlace methods: the only ones PNG defines.

  // One filter byte per scanline. Type 0 — none: the drawing is flat colour
  // and compresses to nothing either way.
  const stride = width * 4 + 1
  const raw = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4)
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/**
 * An .ico wrapping one PNG.
 *
 * Every browser since Vista reads a PNG inside an icon file, and the only
 * thing still asking for /favicon.ico is the browser that went looking for
 * it without being told to.
 */
function ico(size, pngBytes) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(1, 4) // one image
  const entry = Buffer.alloc(16)
  entry[0] = size < 256 ? size : 0
  entry[1] = size < 256 ? size : 0
  entry[2] = 0 // colours in palette: none, it is truecolour
  entry[3] = 0 // reserved
  entry.writeUInt16LE(1, 4) // colour planes
  entry.writeUInt16LE(32, 6) // bits per pixel
  entry.writeUInt32LE(pngBytes.length, 8)
  entry.writeUInt32LE(22, 12) // where the image starts
  return Buffer.concat([header, entry, pngBytes])
}

// ------------------------------------------------------------------- SVG --

/**
 * The same outline as a path, so the vector the browser draws and the pixels
 * beside it are the one shape.
 */
function spadePath() {
  const at = (p) => `${+p.x.toFixed(2)} ${+p.y.toFixed(2)}`
  const mirror = (p) => at({ x: 2 * AXIS - p.x, y: p.y })
  const curve = (points) => ` C${points.join(' ')}`

  let d = `M${at(APEX)}`
  for (const [c1, c2, end] of RIGHT_HALF) d += curve([at(c1), at(c2), at(end)])
  // Back up the left side: the same curves reversed and flipped, which is
  // why no second list of numbers can disagree with the first.
  for (let i = RIGHT_HALF.length - 1; i >= 0; i--) {
    const [c1, c2] = RIGHT_HALF[i]
    const start = i === 0 ? APEX : RIGHT_HALF[i - 1][2]
    d += curve([mirror(c2), mirror(c1), mirror(start)])
  }
  return `${d} Z`
}

function svg() {
  return `<!-- Generated by scripts/buildIcons.mjs — do not edit by hand. -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX} ${BOX}" role="img" aria-label="snapper.poker">
  <title>snapper.poker</title>
  <rect width="${BOX}" height="${BOX}" rx="${RADIUS}" fill="rgb(${TILE.join(' ')})"/>
  <path fill="rgb(${PIP.join(' ')})" d="${spadePath()}"/>
</svg>
`
}

// ------------------------------------------------------------------ write --

function out(name, bytes) {
  writeFileSync(path.join(PUBLIC, name), bytes)
  const size = bytes.length < 1024 ? `${bytes.length} B` : `${(bytes.length / 1024).toFixed(1)} kB`
  console.log(`  ${name.padEnd(24)} ${size}`)
}

const sized = (size, radius) => png(size, render(size, radius))

/** Everything in public/ that is the mark. Importable, so it can be checked. */
export { BOX, RADIUS, SPADE, inSpade, render, png, svg, sized }

// Only when run, not when imported.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Drawing the icon:')
  out('favicon.svg', svg())
  // The tab, and whatever asks for /favicon.ico without being told.
  out('favicon.ico', ico(32, sized(32, RADIUS)))
  // iOS pins this to a home screen and rounds it itself, so it goes out
  // square and fully opaque — a transparent corner there comes back black.
  out('apple-touch-icon.png', sized(180, 0))
  // Android, from the manifest.
  out('icon-192.png', sized(192, RADIUS))
  out('icon-512.png', sized(512, RADIUS))
}
