import { useState } from 'react'
import { apiUrl } from './api'
import './PrimeExplorer.css'

type PrimeFactorGroup = { prime: number; exponent: number }

type PrimeExplorerResponse = {
  number: number
  isPrime: boolean
  factorization: string
  groups: PrimeFactorGroup[]
  primeAxis: number[]
  factors: number[]
  tree: unknown
}

const superscripts: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
}

function superscript(value: number) {
  return String(value).split('').map(digit => superscripts[digit]).join('')
}

function FactorFormula({ groups }: { groups: PrimeFactorGroup[] }) {
  return (
    <p className="prime-factor-formula" aria-label="Prime factorization">
      {groups.map((group, index) => (
        <span key={group.prime}>
          {index > 0 && <span className="prime-times"> × </span>}
          <span>{group.prime}</span>
          {group.exponent > 1 && <sup>{superscript(group.exponent)}</sup>}
        </span>
      ))}
    </p>
  )
}

function polar(cx: number, cy: number, radius: number, degrees: number) {
  const radians = (degrees - 90) * Math.PI / 180
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  }
}

function annularArc(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
) {
  const outerStart = polar(cx, cy, outerRadius, startAngle)
  const outerEnd = polar(cx, cy, outerRadius, endAngle)
  const innerEnd = polar(cx, cy, innerRadius, endAngle)
  const innerStart = polar(cx, cy, innerRadius, startAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ')
}

function primeColor(prime: number) {
  if (prime === 2) return '#ff6b57'
  if (prime === 3) return '#f7b84b'
  if (prime === 5) return '#dfd36b'
  if (prime === 7) return '#68c6ad'
  if (prime === 11) return '#62a1ef'
  if (prime === 13) return '#aa86df'
  return `hsl(${((prime * 137.508) % 360).toFixed(1)} 65% 62%)`
}

function PrimeSunburst({ result }: { result: PrimeExplorerResponse }) {
  const cx = 350
  const cy = 350
  const innerRadius = 98
  const outerRadius = 248
  const groups = [...result.groups].sort((a, b) => a.prime - b.prime)
  const weights = groups.map(group => Math.log(group.prime) * group.exponent)
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)

  let cursor = -90
  const sectors = groups.map((group, index) => {
    const weight = weights[index]
    const span = totalWeight > 0 ? weight / totalWeight * 360 : 360 / groups.length
    const start = cursor + 2.5
    const end = cursor + span - 2.5
    cursor += span
    return { group, start, end, middle: (start + end) / 2 }
  })

  return (
    <svg viewBox="0 0 700 700" role="img" aria-label={`Radial factor portrait for ${result.number}`}>
      <defs>
        <radialGradient id="sunburst-background">
          <stop offset="0%" stopColor="#1b2a42" />
          <stop offset="100%" stopColor="#101727" />
        </radialGradient>
        {groups.map(group => (
          <radialGradient key={`glow-${group.prime}`} id={`factor-${group.prime}`} cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor={primeColor(group.prime)} stopOpacity="0.96" />
            <stop offset="100%" stopColor={primeColor(group.prime)} stopOpacity="0.72" />
          </radialGradient>
        ))}
      </defs>

      <rect width="700" height="700" rx="18" fill="url(#sunburst-background)" />

      <circle cx={cx} cy={cy} r="286" fill="none" stroke="#aebbd0" strokeOpacity="0.12" />
      <circle cx={cx} cy={cy} r="248" fill="none" stroke="#aebbd0" strokeOpacity="0.16" />
      {[0, 90, 180, 270].map(angle => {
        const edge = polar(cx, cy, 286, angle)
        const point = polar(cx, cy, 248, angle)
        return (
          <line
            key={angle}
            x1={point.x}
            y1={point.y}
            x2={edge.x}
            y2={edge.y}
            stroke="#aebbd0"
            strokeOpacity="0.12"
          />
        )
      })}

      {sectors.map(({ group, start, end, middle }) => {
        const bandWidth = (outerRadius - innerRadius) / group.exponent

        return (
          <g key={group.prime}>
            {Array.from({ length: group.exponent }, (_, index) => {
              const bandInner = innerRadius + index * bandWidth
              const bandOuter = bandInner + bandWidth - 3
              return (
                <path
                  key={index}
                  d={annularArc(cx, cy, bandInner, bandOuter, start, end)}
                  fill={`url(#factor-${group.prime})`}
                  opacity={0.78 + index * 0.07}
                />
              )
            })}

            <line
              x1={polar(cx, cy, innerRadius - 8, middle).x}
              y1={polar(cx, cy, innerRadius - 8, middle).y}
              x2={polar(cx, cy, outerRadius + 12, middle).x}
              y2={polar(cx, cy, outerRadius + 12, middle).y}
              stroke={primeColor(group.prime)}
              strokeOpacity="0.48"
              strokeWidth="1.5"
            />

            <g transform={`translate(${polar(cx, cy, 270, middle).x} ${polar(cx, cy, 270, middle).y})`}>
              <circle r="23" fill="#101727" stroke={primeColor(group.prime)} strokeWidth="2" />
              <text x="0" y="5" textAnchor="middle" className="sunburst-prime-label">
                {group.prime}
              </text>
            </g>
          </g>
        )
      })}

      <circle cx={cx} cy={cy} r={innerRadius - 12} fill="#101727" stroke="#edf1f7" strokeOpacity="0.18" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={innerRadius - 24} fill="#172238" />
      <text x={cx} y={cy - 22} textAnchor="middle" className="sunburst-center-kicker">NUMBER</text>
      <text x={cx} y={cy + 18} textAnchor="middle" className="sunburst-center-value">
        {result.number}
      </text>

    </svg>
  )
}

export default function PrimeExplorer() {
  const [number, setNumber] = useState('')
  const [result, setResult] = useState<PrimeExplorerResponse | null>(null)
  const [error, setError] = useState('')

  async function explore() {
    setError('')
    try {
      const query = new URLSearchParams({ num: number })
      const response = await fetch(apiUrl(`/prime-explorer?${query}`))
      if (!response.ok) throw new Error('Request failed')
      setResult(await response.json())
    } catch {
      setResult(null)
      setError('Could not factor that number.')
    }
  }

  return (
    <section className="prime-explorer inputPanel">
      <h1>Prime Explorer</h1>
      <form onSubmit={event => {
        event.preventDefault()
        explore()
      }}>
        <input
          type="number"
          required
          step="1"
          min="2"
          max="999999999999999999"
          placeholder="123"
          value={number}
          onChange={event => setNumber(event.target.value)}
        />
        <button type="submit">Explore</button>
      </form>
      {error && <p role="alert">{error}</p>}

      {result && (
        <div className="prime-explorer-result">
          <div className="prime-explorer-summary">
            <div>
              <span className="prime-explorer-label">Prime factorization</span>
              <div className="prime-explorer-equation">
                <strong>{result.number}</strong>
                <span> = </span>
                {result.isPrime
                  ? <strong>{result.number}</strong>
                  : <FactorFormula groups={result.groups} />}
              </div>
            </div>
            <div className={`prime-status${result.isPrime ? ' prime-status-yes' : ''}`}>
              {result.isPrime ? 'Prime' : 'Composite'}
            </div>
          </div>
          <div className="prime-art-panel">
            <div className="prime-art-toolbar">
              <div>
                <span className="prime-explorer-label">Factor sunburst</span>
                <h2>One number, shown as its prime proportions</h2>
              </div>
            </div>
            <div className="prime-art-canvas">
              <PrimeSunburst result={result} />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
