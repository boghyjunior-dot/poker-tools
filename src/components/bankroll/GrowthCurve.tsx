/**
 * Growth per tournament against buy-in.
 *
 * The one picture that makes Kelly worth having on this page. The shape is
 * the argument: a long gentle climb, a flat top, and then a cliff. It says
 * without a sentence that playing under the optimum costs you very little
 * and playing over it costs you everything, which is the opposite of how
 * buy-in advice is usually given.
 *
 * Both halves are drawn on one scale — the curve is generated out to the
 * point where the loss is as deep as the peak is high — so there is no
 * clipping and no stretched axis making the cliff look worse than it is.
 */

import type { KellyResult } from '../../lib/kelly'

const WIDTH = 640
const HEIGHT = 182
const PAD = { left: 8, right: 8, top: 12, bottom: 34 }

/**
 * How close two marker labels may sit before one drops to a second row.
 *
 * Needed rather than nice: a player whose buy-in is near the optimum — which
 * is the player the panel is trying to produce — would otherwise have
 * "fastest $21" and "yours $22" printed through each other.
 */
const LABEL_WIDTH = 78

interface Marker {
  /** Keyed on this rather than the label: two short labels could translate
   *  to the same word, and React would then drop one of the lines. */
  id: string
  buyIn: number
  label: string
  colour: string
  dashed?: boolean
}

export function GrowthCurve({
  result,
  currentBuyIn,
  labels,
}: {
  result: KellyResult
  currentBuyIn: number
  labels: {
    half: string
    kelly: string
    stops: string
    yours: string
    grows: string
    shrinks: string
  }
}) {
  const points = result.curve
  const maxBuyIn = points[points.length - 1]?.buyIn ?? 0
  const peak = result.full.growth
  if (!(maxBuyIn > 0) || !(peak > 0)) return null

  const plotW = WIDTH - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const x = (buyIn: number) => PAD.left + (buyIn / maxBuyIn) * plotW
  // The domain is [-peak, +peak] by construction, so zero sits in the middle.
  const y = (growth: number) => PAD.top + ((peak - growth) / (2 * peak)) * plotH
  const zeroY = y(0)

  const path = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.buyIn).toFixed(1)} ${y(point.growth).toFixed(1)}`)
    .join(' ')

  // Shaded only where the roll actually grows, so the eye finds the playable
  // band before it reads a single number.
  const winning = points.filter((point) => point.growth >= 0)
  const area =
    winning.length > 1
      ? `M${x(winning[0].buyIn).toFixed(1)} ${zeroY.toFixed(1)} ` +
        winning.map((p) => `L${x(p.buyIn).toFixed(1)} ${y(p.growth).toFixed(1)}`).join(' ') +
        ` L${x(winning[winning.length - 1].buyIn).toFixed(1)} ${zeroY.toFixed(1)} Z`
      : ''

  // One line per card above, in the card's own colour. The curve itself is
  // left neutral so it does not claim one of those three meanings.
  const markers: Marker[] = [
    { id: 'half', buyIn: result.half.buyIn, label: labels.half, colour: '#34d399' },
    { id: 'full', buyIn: result.full.buyIn, label: labels.kelly, colour: '#818cf8' },
    { id: 'stops', buyIn: result.zeroGrowth.buyIn, label: labels.stops, colour: '#fb7185' },
  ]
  if (currentBuyIn > 0 && currentBuyIn <= maxBuyIn) {
    markers.push({ id: 'yours', buyIn: currentBuyIn, label: labels.yours, colour: '#fbbf24', dashed: true })
  }

  // Left to right, dropping a label to the second row when it would print
  // through the one before it.
  const ordered = [...markers].sort((a, b) => a.buyIn - b.buyIn)
  const lastOnRow = [-Infinity, -Infinity]
  const placed = ordered.map((marker) => {
    const at = x(marker.buyIn)
    const row = at - lastOnRow[0] >= LABEL_WIDTH ? 0 : 1
    lastOnRow[row] = at
    return { marker, at, row }
  })

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${labels.grows} / ${labels.shrinks}`}
    >
      {area && <path d={area} fill="#34d399" opacity="0.10" />}

      <line
        x1={PAD.left}
        x2={WIDTH - PAD.right}
        y1={zeroY}
        y2={zeroY}
        stroke="#475569"
        strokeWidth="1"
      />
      <text x={PAD.left} y={zeroY - 5} className="fill-slate-400 text-[9px]">
        {labels.grows}
      </text>
      <text x={PAD.left} y={zeroY + 12} className="fill-slate-600 text-[9px]">
        {labels.shrinks}
      </text>

      <path d={path} fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round" />

      {placed.map(({ marker, at, row }) => (
        <g key={marker.id}>
          <line
            x1={at}
            x2={at}
            y1={PAD.top}
            y2={HEIGHT - PAD.bottom + 2 + row * 11}
            stroke={marker.colour}
            strokeWidth="1"
            strokeDasharray={marker.dashed ? '3 3' : undefined}
            opacity="0.7"
          />
          <text
            x={Math.min(WIDTH - PAD.right - 2, Math.max(PAD.left, at))}
            y={HEIGHT - 19 + row * 11}
            textAnchor={at > WIDTH - 90 ? 'end' : at < 60 ? 'start' : 'middle'}
            fill={marker.colour}
            className="text-[10px]"
          >
            {marker.label} ${Math.round(marker.buyIn)}
          </text>
        </g>
      ))}
    </svg>
  )
}
