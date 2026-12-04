import { describe, expect, it } from 'vitest'
import {
  AVATAR_EDGE,
  AVATAR_SOURCE_MAX_BYTES,
  avatarProblem,
  drawnEdge,
  squareCrop,
} from './avatarImage'

describe('avatarProblem', () => {
  it('accepts a picture', () => {
    expect(avatarProblem({ type: 'image/png', size: 40_000 })).toBeNull()
  })

  it('asks for one when there is none', () => {
    expect(avatarProblem(null)).toBe('Choose a picture.')
  })

  it('refuses what is not a picture, an empty file, and an enormous one', () => {
    expect(avatarProblem({ type: 'application/pdf', size: 10 })).toContain('has to be a picture')
    expect(avatarProblem({ type: 'image/png', size: 0 })).toBe('That file is empty.')
    expect(avatarProblem({ type: 'image/png', size: AVATAR_SOURCE_MAX_BYTES + 1 })).toContain(
      'under 25 MB',
    )
  })
})

describe('squareCrop', () => {
  it('takes the middle of a landscape picture', () => {
    expect(squareCrop(4000, 3000)).toEqual({ x: 500, y: 0, side: 3000 })
  })

  it('takes the middle of a portrait picture', () => {
    expect(squareCrop(1080, 1920)).toEqual({ x: 0, y: 420, side: 1080 })
  })

  it('leaves a square alone', () => {
    expect(squareCrop(512, 512)).toEqual({ x: 0, y: 0, side: 512 })
  })

  it('does not fall over on a picture with no size', () => {
    expect(squareCrop(0, 0)).toEqual({ x: 0, y: 0, side: 0 })
    expect(squareCrop(-5, 10)).toEqual({ x: 0, y: 0, side: 0 })
  })

  it('handles an odd difference without landing off the edge', () => {
    const crop = squareCrop(101, 100)
    expect(crop.side).toBe(100)
    expect(crop.x + crop.side).toBeLessThanOrEqual(101)
  })
})

describe('drawnEdge', () => {
  it('scales a big crop down to the stored size', () => {
    expect(drawnEdge(3000)).toBe(AVATAR_EDGE)
  })

  it('never scales a small picture up', () => {
    expect(drawnEdge(64)).toBe(64)
  })

  it('is nothing when there is nothing to draw', () => {
    expect(drawnEdge(0)).toBe(0)
  })
})
