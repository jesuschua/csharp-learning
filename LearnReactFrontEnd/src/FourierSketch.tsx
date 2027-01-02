import { useEffect, useRef, useState } from 'react'
import './FourierSketch.css'

type Point = {
  x: number
  y: number
}

type Complex = {
  re: number
  im: number
  frequency: number
  amplitude: number
  phase: number
}

const SAMPLE_COUNT = 128

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function resampleByLength(points: Point[], count: number): Point[] {
  if (points.length < 2) return points

  const lengths = [0]
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]))
  }

  const totalLength = lengths[lengths.length - 1]
  if (totalLength === 0) return Array(count).fill(points[0])

  const result: Point[] = []
  let segment = 1

  for (let i = 0; i < count; i++) {
    const target = (i / count) * totalLength
    while (segment < lengths.length - 1 && lengths[segment] < target) segment++

    const start = points[segment - 1]
    const end = points[segment]
    const span = lengths[segment] - lengths[segment - 1]
    const fraction = span === 0 ? 0 : (target - lengths[segment - 1]) / span

    result.push({
      x: start.x + (end.x - start.x) * fraction,
      y: start.y + (end.y - start.y) * fraction,
    })
  }

  return result
}

function createOpenStrokeExtension(points: Point[]): Point[] {
  return [...points, ...[...points].reverse()]
}

function calculateFourier(points: Point[]): Complex[] {
  const xs = points.map(point => point.x)
  const ys = points.map(point => point.y)
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2
  const centerY = (Math.min(...ys) + Math.max(...ys)) / 2

  const coefficients: Complex[] = []

  for (let frequency = -(points.length / 2); frequency < points.length / 2; frequency++) {
    let re = 0
    let im = 0

    for (let n = 0; n < points.length; n++) {
      const angle = (2 * Math.PI * frequency * n) / points.length
      const x = points[n].x - centerX
      const y = points[n].y - centerY
      re += x * Math.cos(angle) + y * Math.sin(angle)
      im += -x * Math.sin(angle) + y * Math.cos(angle)
    }

    re /= points.length
    im /= points.length

    coefficients.push({
      re,
      im,
      frequency,
      amplitude: Math.hypot(re, im),
      phase: Math.atan2(im, re),
    })
  }

  return coefficients.sort((a, b) => b.amplitude - a.amplitude)
}

function calculateLikeness(
  coefficients: Complex[],
  coefficientCount: number,
  targetPoints: Point[],
): number {
  if (coefficients.length === 0) return 0
  if (targetPoints.length < 2) return 0

  const periodicTarget = createOpenStrokeExtension(targetPoints)
  const xs = periodicTarget.map(point => point.x)
  const ys = periodicTarget.map(point => point.y)
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2
  const centerY = (Math.min(...ys) + Math.max(...ys)) / 2
  const width = Math.max(...xs) - Math.min(...xs)
  const height = Math.max(...ys) - Math.min(...ys)
  const characteristicLength = Math.max(Math.hypot(width, height), 1)

  const kept = coefficients.slice(0, coefficientCount)
  const reconstructedPoints: Point[] = []

  for (let index = 0; index < 240; index++) {
    const time = index / 240
    let reconstructedX = 0
    let reconstructedY = 0

    for (const coefficient of kept) {
      const angle =
        2 * Math.PI * coefficient.frequency * time +
        coefficient.phase
      reconstructedX += coefficient.amplitude * Math.cos(angle)
      reconstructedY += coefficient.amplitude * Math.sin(angle)
    }

    reconstructedPoints.push({
      x: reconstructedX,
      y: reconstructedY,
    })
  }

  const targetNormalized = periodicTarget.map(point => ({
    x: (point.x - centerX) / characteristicLength,
    y: (point.y - centerY) / characteristicLength,
  }))
  const reconstructionNormalized = reconstructedPoints.map(point => ({
    x: point.x / characteristicLength,
    y: point.y / characteristicLength,
  }))

  const gridSize = 96
  const gridOffset = gridSize / 2
  const gridScale = gridSize * 0.42

  function rasterize(points: Point[]): Set<number> {
    const cells = new Set<number>()

    for (let index = 1; index < points.length; index++) {
      const startX = points[index - 1].x * gridScale + gridOffset
      const startY = points[index - 1].y * gridScale + gridOffset
      const endX = points[index].x * gridScale + gridOffset
      const endY = points[index].y * gridScale + gridOffset
      const steps = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(endX - startX), Math.abs(endY - startY))),
      )

      for (let step = 0; step <= steps; step++) {
        const fraction = step / steps
        const x = Math.round(startX + (endX - startX) * fraction)
        const y = Math.round(startY + (endY - startY) * fraction)

        if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) continue

        for (let row = -1; row <= 1; row++) {
          for (let column = -1; column <= 1; column++) {
            const pixelX = x + column
            const pixelY = y + row
            if (
              pixelX >= 0 &&
              pixelY >= 0 &&
              pixelX < gridSize &&
              pixelY < gridSize
            ) {
              cells.add(pixelY * gridSize + pixelX)
            }
          }
        }
      }
    }

    return cells
  }

  const targetCells = rasterize(targetNormalized)
  const reconstructionCells = rasterize(reconstructionNormalized)
  let overlap = 0

  for (const cell of targetCells) {
    if (reconstructionCells.has(cell)) overlap++
  }

  if (targetCells.size === 0 || reconstructionCells.size === 0) return 0

  const diceSimilarity =
    (2 * overlap) / (targetCells.size + reconstructionCells.size)

  return Math.min(100, Math.max(0, diceSimilarity * 100))
}

export default function FourierSketch() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const approximationRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef<Point[]>([])
  const originalDrawingRef = useRef<Point[]>([])
  const drawingRef2 = useRef(false)
  const sketchAnimationRef = useRef<number | null>(null)
  const approximationAnimationRef = useRef<number | null>(null)
  const phaseRef = useRef(0)

  const [coefficientCount, setCoefficientCount] = useState(1)
  const [isDetailSequencePlaying, setIsDetailSequencePlaying] = useState(false)
  const [coefficients, setCoefficients] = useState<Complex[]>([])
  const [drawingStarted, setDrawingStarted] = useState(false)
  const [hasDrawing, setHasDrawing] = useState(false)
  const [likenesses, setLikenesses] = useState<number[]>([])
  const [maximumStep, setMaximumStep] = useState(1)
  const [goodEnoughStep, setGoodEnoughStep] = useState<number | null>(null)
  const [isAnimationPaused, setIsAnimationPaused] = useState(false)
  const [isSequenceStarted, setIsSequenceStarted] = useState(false)
  const likeness = likenesses[coefficientCount - 1] ?? 0

  useEffect(() => {
    function resizeCanvases() {
      for (const canvas of [canvasRef.current, approximationRef.current]) {
        if (!canvas) continue
        const rect = canvas.getBoundingClientRect()
        const dpr = window.devicePixelRatio || 1
        canvas.width = rect.width * dpr
        canvas.height = rect.height * dpr
      }
    }

    resizeCanvases()
    window.addEventListener('resize', resizeCanvases)
    return () => window.removeEventListener('resize', resizeCanvases)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    function draw() {
      if (!canvas || !context) return
      const dpr = window.devicePixelRatio || 1
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)

      const writtenPoints = originalDrawingRef.current.length > 1
        ? originalDrawingRef.current
        : drawingRef.current
      if (writtenPoints.length > 1) {
        context.strokeStyle = 'rgba(130, 145, 170, 0.42)'
        context.lineWidth = 2
        context.beginPath()
        context.moveTo(writtenPoints[0].x, writtenPoints[0].y)
        for (const point of writtenPoints.slice(1)) {
          context.lineTo(point.x, point.y)
        }
        context.stroke()
      }
      sketchAnimationRef.current = requestAnimationFrame(draw)
    }

    sketchAnimationRef.current = requestAnimationFrame(draw)
    return () => {
      if (sketchAnimationRef.current !== null) cancelAnimationFrame(sketchAnimationRef.current)
    }
  }, [])

  useEffect(() => {
    const canvas = approximationRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    function draw() {
      if (!canvas || !context) return
      const dpr = window.devicePixelRatio || 1
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)

      if (coefficients.length > 0) {
        const kept = coefficients.slice(0, coefficientCount)
        const reconstructedPoints: Point[] = []

        for (let sample = 0; sample <= 240; sample++) {
          const sampleTime = (sample / 240) * 0.5
          let x = 0
          let y = 0
          for (const coefficient of kept) {
            const angle = 2 * Math.PI * coefficient.frequency * sampleTime + coefficient.phase
            x += coefficient.amplitude * Math.cos(angle)
            y += coefficient.amplitude * Math.sin(angle)
          }
          reconstructedPoints.push({ x, y })
        }

        const xs = reconstructedPoints.map(point => point.x)
        const ys = reconstructedPoints.map(point => point.y)
        const minX = Math.min(...xs)
        const maxX = Math.max(...xs)
        const minY = Math.min(...ys)
        const maxY = Math.max(...ys)
        const scale = Math.min(
          (canvas.clientWidth * 0.82) / Math.max(maxX - minX, 1),
          (canvas.clientHeight * 0.82) / Math.max(maxY - minY, 1),
        )
        const centerX = (canvas.clientWidth - (minX + maxX) * scale) / 2
        const centerY = (canvas.clientHeight - (minY + maxY) * scale) / 2

        context.beginPath()
        context.strokeStyle = '#ff4f87'
        context.lineWidth = 3
        const visibleSampleCount = Math.max(
          1,
          Math.floor(phaseRef.current * reconstructedPoints.length),
        )
        for (let i = 0; i < visibleSampleCount; i++) {
          const x = reconstructedPoints[i].x * scale + centerX
          const y = reconstructedPoints[i].y * scale + centerY
          if (i === 0) context.moveTo(x, y)
          else context.lineTo(x, y)
        }
        context.stroke()

        let x = centerX
        let y = centerY
        context.strokeStyle = 'rgba(86, 126, 255, 0.48)'
        context.lineWidth = 1
        for (const coefficient of kept) {
          const previousX = x
          const previousY = y
          const angle =
            2 * Math.PI * coefficient.frequency * phaseRef.current * 0.5 +
            coefficient.phase
          x += coefficient.amplitude * scale * Math.cos(angle)
          y += coefficient.amplitude * scale * Math.sin(angle)
          context.beginPath()
          context.arc(previousX, previousY, coefficient.amplitude * scale, 0, 2 * Math.PI)
          context.stroke()
          context.beginPath()
          context.moveTo(previousX, previousY)
          context.lineTo(x, y)
          context.stroke()
        }
        context.beginPath()
        context.fillStyle = '#ff4f87'
        context.arc(x, y, 5, 0, 2 * Math.PI)
        context.fill()
      }

      if (isSequenceStarted && !isAnimationPaused) {
        phaseRef.current += isDetailSequencePlaying ? 1 / 180 : 1 / 240
        if (phaseRef.current >= 1) {
          phaseRef.current = 0
          if (isDetailSequencePlaying) {
            setCoefficientCount(current => {
              if (current >= maximumStep) return maximumStep
              return current + 1
            })
          }
        }
      }
      approximationAnimationRef.current = requestAnimationFrame(draw)
    }

    approximationAnimationRef.current = requestAnimationFrame(draw)
    return () => {
      if (approximationAnimationRef.current !== null) {
        cancelAnimationFrame(approximationAnimationRef.current)
      }
    }
  }, [
    coefficients,
    coefficientCount,
    isDetailSequencePlaying,
    isAnimationPaused,
    isSequenceStarted,
    maximumStep,
  ])

  function canvasPoint(event: React.PointerEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef2.current = true
    drawingRef.current = [canvasPoint(event)]
    originalDrawingRef.current = []
    setCoefficients([])
    setDrawingStarted(true)
    setHasDrawing(false)
  }

  function continueDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef2.current) return
    const nextPoint = canvasPoint(event)
    const previousPoint = drawingRef.current[drawingRef.current.length - 1]

    if (!previousPoint || distance(previousPoint, nextPoint) > 2) {
      drawingRef.current.push(nextPoint)
    }
  }

  function stopDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef2.current) return
    drawingRef2.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    if (drawingRef.current.length < 8) {
      drawingRef.current = []
      setDrawingStarted(false)
      setHasDrawing(false)
      return
    }

    originalDrawingRef.current = [...drawingRef.current]
    analyseDrawing()
  }

  function analyseDrawing() {
    if (originalDrawingRef.current.length < 8) return

    const resampled = resampleByLength(originalDrawingRef.current, SAMPLE_COUNT)
    drawingRef.current = resampled
    const calculatedCoefficients = calculateFourier(
      createOpenStrokeExtension(resampled),
    )
    const calculatedLikenesses = Array.from(
      { length: calculatedCoefficients.length },
      (_, index) =>
      calculateLikeness(
        calculatedCoefficients,
        index + 1,
        resampled,
      ),
    )
    const resolvedStep = calculatedLikenesses.findIndex(likeness => likeness > 95)

    setCoefficients(calculatedCoefficients)
    setLikenesses(calculatedLikenesses)
    setIsAnimationPaused(false)
    setIsSequenceStarted(true)
    setIsDetailSequencePlaying(true)
    setGoodEnoughStep(resolvedStep === -1 ? null : resolvedStep + 1)
    setMaximumStep(
      resolvedStep === -1
        ? calculatedCoefficients.length
        : resolvedStep + 1,
    )
    setCoefficientCount(1)
    setCoefficientCount(1)
    setDrawingStarted(false)
    setHasDrawing(true)
  }

  function toggleSequence() {
    if (!hasDrawing) return

    if (!isSequenceStarted) {
      phaseRef.current = 0
      setCoefficientCount(1)
      setIsDetailSequencePlaying(true)
      setIsAnimationPaused(false)
      setIsSequenceStarted(true)
      return
    }

    setIsAnimationPaused(current => !current)
  }

  function restartSequence() {
    if (!hasDrawing) return
    phaseRef.current = 0
    setCoefficientCount(1)
    setIsDetailSequencePlaying(true)
    setIsAnimationPaused(false)
    setIsSequenceStarted(true)
  }

  function clearDrawing() {
    drawingRef.current = []
    originalDrawingRef.current = []
    setCoefficients([])
    setLikenesses([])
    setMaximumStep(1)
    setGoodEnoughStep(null)
    setIsAnimationPaused(false)
    setIsSequenceStarted(false)
    setIsDetailSequencePlaying(false)
    setCoefficientCount(1)
    setDrawingStarted(false)
    setHasDrawing(false)
  }

  return (
    <section className="fourier-page">
      <header className="fourier-heading tab-heading">
        <div>
          <h1>Fourier sketch</h1>
        </header>
        <div className="fourier-heading-actions">
          <button
            type="button"
            onClick={toggleSequence}
            disabled={!hasDrawing}
          >
            {!isSequenceStarted
              ? 'Start'
              : isAnimationPaused
                ? 'Play'
                : 'Pause'}
          </button>
          <button
            type="button"
            onClick={restartSequence}
            disabled={!hasDrawing}
          >
            Restart
          </button>
          <button type="button" onClick={clearDrawing} disabled={!hasDrawing && !drawingStarted}>
            Clear
          </button>
        </div>
      </div>

      <div className="fourier-layout">
        <div className="fourier-canvases">
          <section className="fourier-canvas-panel">
            <h2>Sketch</h2>
            <canvas
              ref={canvasRef}
              className="fourier-canvas"
              onPointerDown={startDrawing}
              onPointerMove={continueDrawing}
              onPointerUp={stopDrawing}
              onPointerCancel={stopDrawing}
              aria-label="Freehand drawing canvas"
            />
          </section>

          <section className="fourier-canvas-panel">
            <h2>Approximation</h2>
            <canvas
              ref={approximationRef}
              className="fourier-canvas fourier-canvas-read-only approximation-canvas"
              aria-label="Animated Fourier approximation"
            />
          </section>

          <section className="fourier-details-section" aria-label="Fourier details">
            <h2>Fourier details</h2>
            <div className="fourier-details-panel">
              {coefficients.length > 0 ? (
                <>
                {goodEnoughStep !== null && (
                  <div className="good-enough-estimate">
                    <span>Estimated good likeness (95%)</span>
                    <strong>{goodEnoughStep} terms</strong>
                  </div>
                )}
                <div className="series-detail">
                  <span>Terms included</span>
                  <strong>{coefficientCount} / {maximumStep}</strong>
                  <div className="sequence-progress" aria-label={`Step ${coefficientCount} of ${maximumStep}`}>
                    <span style={{ width: `${(coefficientCount / maximumStep) * 100}%` }} />
                  </div>
                </div>
                <div className="likeness-detail">
                  <div>
                    <span>Likeness</span>
                    <strong>{likeness.toFixed(1)}%</strong>
                  </div>
                  <div
                    className="likeness-progress"
                    role="progressbar"
                    aria-label="Fourier likeness"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={likeness}
                  >
                    <span style={{ width: `${likeness}%` }} />
                  </div>
                </div>
                </>
              ) : (
                <div className="fourier-details-empty">Draw a stroke to calculate Fourier details.</div>
              )}
            </div>
          </section>
        </div>
      </div>

      <section className="series-equation-section" aria-label="Fourier terms">
        <h2>Terms</h2>
        {coefficients.length > 0 ? (
          <div className="series-equation">
            z(t) = c<sub>0</sub>
            {coefficients.slice(0, coefficientCount).map(coefficient => (
              <span key={coefficient.frequency} className="series-term">
                {' + '}c<sub>{coefficient.frequency >= 0 ? '+' : ''}{coefficient.frequency}</sub>
                e<sup>i2π{coefficient.frequency >= 0 ? '+' : ''}{coefficient.frequency}t</sup>
              </span>
            ))}
          </div>
        ) : null}
      </section>
    </section>
  )
}
