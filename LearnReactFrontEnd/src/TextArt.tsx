import { useEffect, useState, type ReactNode } from 'react'
import { apiUrl } from './api'
import './TextArt.css'

type Point = { x: number; y: number }
type Path = { points: Point[]; color: string; width: number; opacity: number }
type Circle = { x: number; y: number; radius: number; color: string; opacity: number }
type Line = { x1: number; y1: number; x2: number; y2: number; color: string; width: number }

type TextArtResponse = {
  normalizedText: string
  seed: string
  palette: string[]
  flow: { paths: Path[] }
  voronoi: { circles: Circle[] }
  branching: { lines: Line[] }
  hilbert: { points: Point[] }
}

function pathData(points: Point[]) {
  return points.map((point, index) =>
    `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
  ).join(' ')
}

function titleFontSize(title: string) {
  if (title.length > 36) return 11
  if (title.length > 24) return 14
  if (title.length > 16) return 17
  return 20
}

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

type PatternName = 'Flow' | 'Voronoi' | 'Branching' | 'Hilbert'

function individualSvg(art: TextArtResponse, pattern: PatternName) {
  const title = escapeXml(art.normalizedText)
  const size = titleFontSize(title)
  const seedNumber = parseInt(art.seed.slice(-4), 16)
  let content = ''

  if (pattern === 'Flow') {
    content = art.palette.slice(1, 4).map((color, index) =>
      `<ellipse cx="${115 + index * 135 + seedNumber % 37}" cy="${150 + (index % 2) * 180 + seedNumber % 29}" rx="${80 + index * 32 + seedNumber % 24}" ry="${55 + index * 28}" fill="${color}" opacity="${0.07 + index * 0.025}"/>`
    ).join('') + art.flow.paths.map(path =>
      `<path d="${pathData(path.points)}" fill="none" stroke="${path.color}" stroke-width="${path.width}" stroke-linecap="round" opacity="${path.opacity}"/>`
    ).join('')
  } else if (pattern === 'Voronoi') {
    content = `<rect width="500" height="500" fill="${art.palette[4]}" opacity="0.12"/>` +
      art.voronoi.circles.map(circle =>
        `<circle cx="${circle.x}" cy="${circle.y}" r="${circle.radius}" fill="${circle.color}" opacity="${circle.opacity}"/>`
      ).join('')
  } else if (pattern === 'Branching') {
    content = `<path d="M0 ${360 + seedNumber % 80} C120 ${220 + seedNumber % 60}, 320 ${460 - seedNumber % 100}, 500 ${280 + seedNumber % 90}" fill="none" stroke="${art.palette[4]}" stroke-width="${22 + seedNumber % 18}" opacity="0.12"/>` +
      art.branching.lines.map(line =>
        `<line x1="${line.x1}" y1="${line.y1}" x2="${line.x2}" y2="${line.y2}" stroke="${line.color}" stroke-width="${line.width}" stroke-linecap="round"/>`
      ).join('')
  } else {
    content = `<path d="${pathData(art.hilbert.points)}" fill="none" stroke="${art.palette[1]}" stroke-width="${1.2 + seedNumber % 4}" stroke-linejoin="round"${seedNumber % 3 === 0 ? ' stroke-dasharray="2 7"' : ''} opacity="0.85"/>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="560" viewBox="0 0 500 560">
    <rect width="500" height="560" fill="#f7f3ea"/>
    <rect width="500" height="500" fill="#fffdfa"/>
    ${content}
    <text x="250" y="535" font-family="Georgia,serif" font-size="${size}" font-style="italic" text-anchor="middle" fill="#28251f">${title}</text>
    <text x="250" y="554" font-family="system-ui,sans-serif" font-size="11" letter-spacing="2" text-anchor="middle" fill="#77716a">${pattern.toUpperCase()}</text>
  </svg>`
}

function Tile({
  pattern,
  art,
  onOpen,
  enlarged = false,
  children,
}: {
  pattern: PatternName
  art: TextArtResponse
  seedNumber: number
  onOpen: (pattern: PatternName) => void
  enlarged?: boolean
  children: ReactNode
}) {
  const open = () => onOpen(pattern)
  return (
    <div
      className={`text-art-card${enlarged ? ' text-art-card-enlarged' : ''}`}
      role={enlarged ? undefined : 'button'}
      tabIndex={enlarged ? undefined : 0}
      aria-label={enlarged ? undefined : `Open ${pattern} artwork`}
      onClick={open}
      onKeyDown={event => {
        if (!enlarged && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          open()
        }
      }}
    >
      <svg viewBox="0 0 500 500" role="presentation">
        {children}
      </svg>
      <figcaption>
        <strong style={{ fontSize: titleFontSize(art.normalizedText) }}>{art.normalizedText}</strong>
        <span>{pattern}</span>
      </figcaption>
    </div>
  )
}

export default function TextArt() {
  const [text, setText] = useState('')
  const [art, setArt] = useState<TextArtResponse | null>(null)
  const [error, setError] = useState('')
  const [selectedPattern, setSelectedPattern] = useState<PatternName | null>(null)
  const seedNumber = art ? parseInt(art.seed.slice(-4), 16) : 0

  useEffect(() => {
    if (!selectedPattern) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedPattern(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selectedPattern])

  async function generate() {
    setError('')
    setSelectedPattern(null)
    try {
      const query = new URLSearchParams({ text })
      const response = await fetch(apiUrl(`/text-art?${query}`))
      if (!response.ok) throw new Error('Request failed')
      setArt(await response.json())
    } catch {
      setArt(null)
      setError('Could not generate artwork.')
    }
  }

  function downloadPattern(pattern: PatternName) {
    if (!art) return
    const blob = new Blob([individualSvg(art, pattern)], {
      type: 'image/svg+xml',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${art.normalizedText || 'text-art'}-${pattern.toLowerCase()}.svg`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <section className="text-art">
      <header className="text-art-heading">
        <div>
          <p className="eyebrow">Deterministic SVG study</p>
          <h1>Text to Art</h1>
        </div>
      </header>

      <form className="text-art-form" onSubmit={event => {
        event.preventDefault()
        generate()
      }}>
        <input
          type="text"
          required
          maxLength={120}
          placeholder="Enter text"
          value={text}
          onChange={event => setText(event.target.value)}
        />
        <button type="submit">Generate</button>
      </form>
      {error && <p role="alert">{error}</p>}

      {art && (
        <>
          <p className="text-art-meta">
            <strong>{art.normalizedText}</strong>
            <span title={art.seed}>Seed: {art.seed.slice(0, 12)}</span>
          </p>
          <div className="text-art-grid" aria-label={`Four abstract artworks generated from ${art.normalizedText}`}>
            <Tile pattern="Flow" art={art} seedNumber={seedNumber} onOpen={setSelectedPattern}>
              <rect width="500" height="500" fill="#fffdfa" />
              {art.palette.slice(1, 4).map((color, index) => (
                <ellipse key={color} cx={115 + index * 135 + seedNumber % 37} cy={150 + (index % 2) * 180 + seedNumber % 29} rx={80 + index * 32 + seedNumber % 24} ry={55 + index * 28} fill={color} opacity={0.07 + index * 0.025} />
              ))}
              {art.flow.paths.map((path, index) => (
                <path key={index} d={pathData(path.points)} fill="none" stroke={path.color} strokeWidth={path.width} strokeLinecap="round" opacity={path.opacity} />
              ))}
            </Tile>

            <Tile pattern="Voronoi" art={art} seedNumber={seedNumber} onOpen={setSelectedPattern}>
              <rect width="500" height="500" fill="#fffdfa" />
              <rect width="500" height="500" fill={art.palette[4]} opacity="0.12" />
              {art.voronoi.circles.map((circle, index) => (
                <circle key={index} cx={circle.x} cy={circle.y} r={circle.radius} fill={circle.color} opacity={circle.opacity} />
              ))}
            </Tile>

            <Tile pattern="Branching" art={art} seedNumber={seedNumber} onOpen={setSelectedPattern}>
              <rect width="500" height="500" fill="#fffdfa" />
              <path d={`M0 ${360 + seedNumber % 80} C120 ${220 + seedNumber % 60}, 320 ${460 - seedNumber % 100}, 500 ${280 + seedNumber % 90}`} fill="none" stroke={art.palette[4]} strokeWidth={22 + seedNumber % 18} opacity="0.12" />
              {art.branching.lines.map((line, index) => (
                <line key={index} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke={line.color} strokeWidth={line.width} strokeLinecap="round" />
              ))}
            </Tile>

            <Tile pattern="Hilbert" art={art} seedNumber={seedNumber} onOpen={setSelectedPattern}>
              <rect width="500" height="500" fill="#fffdfa" />
              <path d={pathData(art.hilbert.points)} fill="none" stroke={art.palette[1]} strokeWidth={1.2 + seedNumber % 4} strokeLinejoin="round" strokeDasharray={seedNumber % 3 === 0 ? '2 7' : undefined} opacity="0.85" />
            </Tile>
          </div>

          {selectedPattern && (
            <div className="text-art-modal-backdrop" role="presentation" onMouseDown={() => setSelectedPattern(null)}>
              <div
                className="text-art-modal"
                role="dialog"
                aria-modal="true"
                aria-label={`${selectedPattern} artwork`}
                onMouseDown={event => event.stopPropagation()}
              >
                <div className="text-art-modal-actions">
                  <button type="button" onClick={() => downloadPattern(selectedPattern)}>Download SVG</button>
                  <button type="button" onClick={() => setSelectedPattern(null)}>Close</button>
                </div>
                <Tile
                  pattern={selectedPattern}
                  art={art}
                  seedNumber={seedNumber}
                  onOpen={() => undefined}
                  enlarged
                >
                  {selectedPattern === 'Flow' && (
                    <>
                      <rect width="500" height="500" fill="#fffdfa" />
                      {art.palette.slice(1, 4).map((color, index) => (
                        <ellipse key={color} cx={115 + index * 135 + seedNumber % 37} cy={150 + (index % 2) * 180 + seedNumber % 29} rx={80 + index * 32 + seedNumber % 24} ry={55 + index * 28} fill={color} opacity={0.07 + index * 0.025} />
                      ))}
                      {art.flow.paths.map((path, index) => (
                        <path key={index} d={pathData(path.points)} fill="none" stroke={path.color} strokeWidth={path.width} strokeLinecap="round" opacity={path.opacity} />
                      ))}
                    </>
                  )}
                  {selectedPattern === 'Voronoi' && (
                    <>
                      <rect width="500" height="500" fill="#fffdfa" />
                      <rect width="500" height="500" fill={art.palette[4]} opacity="0.12" />
                      {art.voronoi.circles.map((circle, index) => (
                        <circle key={index} cx={circle.x} cy={circle.y} r={circle.radius} fill={circle.color} opacity={circle.opacity} />
                      ))}
                    </>
                  )}
                  {selectedPattern === 'Branching' && (
                    <>
                      <rect width="500" height="500" fill="#fffdfa" />
                      <path d={`M0 ${360 + seedNumber % 80} C120 ${220 + seedNumber % 60}, 320 ${460 - seedNumber % 100}, 500 ${280 + seedNumber % 90}`} fill="none" stroke={art.palette[4]} strokeWidth={22 + seedNumber % 18} opacity="0.12" />
                      {art.branching.lines.map((line, index) => (
                        <line key={index} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke={line.color} strokeWidth={line.width} strokeLinecap="round" />
                      ))}
                    </>
                  )}
                  {selectedPattern === 'Hilbert' && (
                    <>
                      <rect width="500" height="500" fill="#fffdfa" />
                      <path d={pathData(art.hilbert.points)} fill="none" stroke={art.palette[1]} strokeWidth={1.2 + seedNumber % 4} strokeLinejoin="round" strokeDasharray={seedNumber % 3 === 0 ? '2 7' : undefined} opacity="0.85" />
                    </>
                  )}
                </Tile>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
