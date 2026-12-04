/**
 * Getting a screenshot ready to store.
 *
 * A phone screenshot is routinely four or five megabytes of PNG, and what
 * has to be legible in it is a line of text: a tournament name, a finishing
 * place, a prize. So before it is uploaded it is scaled down to something a
 * person can still read and encoded as WebP, which takes a typical one from
 * megabytes to a couple of hundred kilobytes.
 *
 * Redrawing it through a canvas has a second effect that matters as much.
 * Only the pixels survive: whatever the original file carried besides them —
 * a camera model, a timestamp, a location when it was a photo of a screen —
 * is not in what gets stored.
 *
 * The arithmetic and the checks are pure and tested. The encoding needs a
 * browser, so it is kept to one function at the bottom.
 */

/** What the bucket accepts. Repeated in the SQL, which is what enforces it. */
export const PROOF_TYPES = ['image/webp', 'image/jpeg', 'image/png'] as const

/** The bucket's limit. Also in the SQL. */
export const PROOF_MAX_BYTES = 3 * 1024 * 1024

/** The most that will be read off disk at all, before any scaling. */
export const PROOF_SOURCE_MAX_BYTES = 25 * 1024 * 1024

/** Longest edge after scaling: enough to read a lobby table at full width. */
export const PROOF_MAX_EDGE = 1600

export interface PreparedProof {
  blob: Blob
  extension: 'webp' | 'jpg' | 'png'
  contentType: (typeof PROOF_TYPES)[number]
}

/**
 * Why a chosen file cannot be used, or null if it can.
 *
 * Checked before anything is decoded. The type here is whatever the browser
 * says it is, which is a courtesy check for the player and no kind of
 * security — the bucket has its own list.
 */
export function proofProblem(file: { type: string; size: number } | null): string | null {
  if (file === null) return 'Add a screenshot of the result as proof.'
  if (!file.type.startsWith('image/')) return 'The proof has to be a picture: a screenshot or a photo.'
  if (file.size === 0) return 'That file is empty.'
  if (file.size > PROOF_SOURCE_MAX_BYTES) return 'That picture is too large. Use one under 25 MB.'
  return null
}

/**
 * The size to draw at: inside `max` on the longest edge, same shape.
 *
 * Never scaled up — a small screenshot enlarged is the same information in a
 * bigger file.
 */
export function fitWithin(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  if (!(width > 0) || !(height > 0) || !(max > 0)) return { width: 0, height: 0 }
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** The file extension that goes with what the browser actually produced. */
export function extensionFor(contentType: string): PreparedProof['extension'] | null {
  if (contentType === 'image/webp') return 'webp'
  if (contentType === 'image/jpeg') return 'jpg'
  if (contentType === 'image/png') return 'png'
  return null
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality)
  })
}

/**
 * Scale and encode a chosen picture.
 *
 * WebP where the browser can write it and JPEG where it cannot: a browser
 * asked for a format it does not encode quietly hands back a PNG instead,
 * which is why the type is read off the result rather than assumed.
 *
 * Throws an `Error` whose message is a sentence for the player.
 */
export async function prepareProof(file: File): Promise<PreparedProof> {
  const problem = proofProblem(file)
  if (problem !== null) throw new Error(problem)

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That picture could not be opened. Try a PNG or a JPEG.')
  }

  try {
    // Tried at two sizes and falling quality. A screenshot is flat colour
    // and text, so the first attempt is the one that nearly always lands.
    for (const edge of [PROOF_MAX_EDGE, 1200, 900]) {
      const size = fitWithin(bitmap.width, bitmap.height, edge)
      if (size.width === 0) break
      const canvas = document.createElement('canvas')
      canvas.width = size.width
      canvas.height = size.height
      const context = canvas.getContext('2d')
      if (context === null) break
      context.drawImage(bitmap, 0, 0, size.width, size.height)

      for (const [type, quality] of [
        ['image/webp', 0.85],
        ['image/jpeg', 0.85],
        ['image/jpeg', 0.7],
      ] as const) {
        const blob = await encode(canvas, type, quality)
        if (blob === null) continue
        const extension = extensionFor(blob.type)
        if (extension === null || blob.size > PROOF_MAX_BYTES) continue
        return { blob, extension, contentType: blob.type as PreparedProof['contentType'] }
      }
    }
  } finally {
    bitmap.close()
  }

  throw new Error('That picture could not be made small enough to store. Try a tighter screenshot.')
}
