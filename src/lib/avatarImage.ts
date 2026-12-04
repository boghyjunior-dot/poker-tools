/**
 * Getting a chosen picture ready to be somebody's face.
 *
 * Same shape as `proofImage.ts` and for the same two reasons: a photo off a
 * phone is megabytes, and redrawing it through a canvas keeps only the
 * pixels — the camera model, the timestamp and the location that a photo
 * carries do not end up in a public bucket.
 *
 * The difference is the crop. An avatar is drawn in a circle at 24, 40 and
 * 56 pixels across, so a square is cut from the middle before scaling
 * rather than letting a tall photo be squeezed by the layout. That also
 * takes a 4000x3000 photo to about twelve kilobytes, which is what makes a
 * table of forty faces cheap to draw.
 *
 * The arithmetic is pure and tested. The encoding needs a browser, so it is
 * kept to the one function at the bottom.
 */

import { extensionFor } from './proofImage'

/** What the bucket accepts. Repeated in the SQL, which is what enforces it. */
export const AVATAR_TYPES = ['image/webp', 'image/jpeg', 'image/png'] as const

/** The bucket's limit. Also in the SQL. */
export const AVATAR_MAX_BYTES = 512 * 1024

/** The most that will be read off disk at all, before any scaling. */
export const AVATAR_SOURCE_MAX_BYTES = 25 * 1024 * 1024

/** The side of the stored square. Twice the largest size it is drawn at. */
export const AVATAR_EDGE = 256

export interface PreparedAvatar {
  blob: Blob
  extension: 'webp' | 'jpg' | 'png'
  contentType: (typeof AVATAR_TYPES)[number]
}

/**
 * Why a chosen file cannot be used, or null if it can.
 *
 * The type is whatever the browser says it is, which is a courtesy to the
 * player and no kind of security — the bucket has its own list.
 */
export function avatarProblem(file: { type: string; size: number } | null): string | null {
  if (file === null) return 'Choose a picture.'
  if (!file.type.startsWith('image/')) return 'That has to be a picture: a PNG, a JPEG or a WebP.'
  if (file.size === 0) return 'That file is empty.'
  if (file.size > AVATAR_SOURCE_MAX_BYTES) return 'That picture is too large. Use one under 25 MB.'
  return null
}

/**
 * The square to cut, taken from the middle of the picture.
 *
 * The middle rather than the top because a photo of a person is usually
 * framed with them in it, and because the alternative — guessing where a
 * face is — is a much bigger thing to get wrong than a haircut.
 */
export function squareCrop(
  width: number,
  height: number,
): { x: number; y: number; side: number } {
  if (!(width > 0) || !(height > 0)) return { x: 0, y: 0, side: 0 }
  const side = Math.min(width, height)
  return {
    x: Math.round((width - side) / 2),
    y: Math.round((height - side) / 2),
    side,
  }
}

/** The side to draw at: never larger than the square we cut. */
export function drawnEdge(side: number, max = AVATAR_EDGE): number {
  if (!(side > 0) || !(max > 0)) return 0
  return Math.max(1, Math.min(side, max))
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality)
  })
}

/**
 * Crop, scale and encode a chosen picture.
 *
 * WebP where the browser can write it and JPEG where it cannot: a browser
 * asked for a format it does not encode quietly hands back a PNG, which is
 * why the type is read off the result rather than assumed.
 *
 * Throws an `Error` whose message is a sentence for the player.
 */
export async function prepareAvatar(file: File): Promise<PreparedAvatar> {
  const problem = avatarProblem(file)
  if (problem !== null) throw new Error(problem)

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That picture could not be opened. Try a PNG or a JPEG.')
  }

  try {
    const crop = squareCrop(bitmap.width, bitmap.height)
    const edge = drawnEdge(crop.side)
    if (edge === 0) throw new Error('That picture could not be opened. Try a PNG or a JPEG.')

    const canvas = document.createElement('canvas')
    canvas.width = edge
    canvas.height = edge
    const context = canvas.getContext('2d')
    if (context === null) {
      throw new Error('That picture could not be prepared in this browser.')
    }
    context.drawImage(bitmap, crop.x, crop.y, crop.side, crop.side, 0, 0, edge, edge)

    for (const [type, quality] of [
      ['image/webp', 0.9],
      ['image/jpeg', 0.9],
      ['image/jpeg', 0.75],
    ] as const) {
      const blob = await encode(canvas, type, quality)
      if (blob === null) continue
      const extension = extensionFor(blob.type)
      if (extension === null || blob.size > AVATAR_MAX_BYTES) continue
      return { blob, extension, contentType: blob.type as PreparedAvatar['contentType'] }
    }
  } finally {
    bitmap.close()
  }

  throw new Error('That picture could not be made small enough to store. Try another one.')
}
