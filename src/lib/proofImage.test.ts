import { describe, expect, it } from 'vitest'
import {
  PROOF_MAX_EDGE,
  PROOF_SOURCE_MAX_BYTES,
  extensionFor,
  fitWithin,
  proofProblem,
} from './proofImage'

describe('the size a screenshot is drawn at', () => {
  it('brings the longest edge down to the limit, whichever edge that is', () => {
    expect(fitWithin(3200, 1800, 1600)).toEqual({ width: 1600, height: 900 })
    expect(fitWithin(1170, 2532, 1600)).toEqual({ width: 739, height: 1600 })
  })

  it('never scales a small one up', () => {
    expect(fitWithin(800, 600, PROOF_MAX_EDGE)).toEqual({ width: 800, height: 600 })
  })

  it('keeps the shape', () => {
    const { width, height } = fitWithin(4000, 3000, 1600)
    expect(width / height).toBeCloseTo(4 / 3, 2)
  })

  it('never rounds an edge away to nothing', () => {
    expect(fitWithin(10_000, 2, 1600)).toEqual({ width: 1600, height: 1 })
  })

  it('gives nothing for something that has no size', () => {
    expect(fitWithin(0, 100, 1600)).toEqual({ width: 0, height: 0 })
    expect(fitWithin(Number.NaN, 100, 1600)).toEqual({ width: 0, height: 0 })
    expect(fitWithin(100, 100, 0)).toEqual({ width: 0, height: 0 })
  })
})

describe('whether a chosen file will do', () => {
  it('passes a picture', () => {
    expect(proofProblem({ type: 'image/png', size: 4_000_000 })).toBeNull()
    // A format the bucket will not take is still fine here: it is re-encoded.
    expect(proofProblem({ type: 'image/heic', size: 2_000_000 })).toBeNull()
  })

  it('asks for one when there is none', () => {
    expect(proofProblem(null)).not.toBeNull()
  })

  it('refuses what is not a picture', () => {
    expect(proofProblem({ type: 'application/pdf', size: 1000 })).not.toBeNull()
    expect(proofProblem({ type: '', size: 1000 })).not.toBeNull()
  })

  it('refuses an empty file and an enormous one', () => {
    expect(proofProblem({ type: 'image/png', size: 0 })).not.toBeNull()
    expect(proofProblem({ type: 'image/png', size: PROOF_SOURCE_MAX_BYTES + 1 })).not.toBeNull()
    expect(proofProblem({ type: 'image/png', size: PROOF_SOURCE_MAX_BYTES })).toBeNull()
  })
})

describe('the extension a stored file gets', () => {
  it('goes by what the browser actually produced', () => {
    expect(extensionFor('image/webp')).toBe('webp')
    expect(extensionFor('image/jpeg')).toBe('jpg')
    expect(extensionFor('image/png')).toBe('png')
  })

  it('has none for a type the bucket would refuse', () => {
    expect(extensionFor('image/svg+xml')).toBeNull()
    expect(extensionFor('')).toBeNull()
  })
})
