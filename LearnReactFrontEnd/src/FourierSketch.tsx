import { useEffect, useRef, useState } from 'react'
import { apiUrl } from './api'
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

type FourierAnalysisResponse = {
  resampledPoints: Point[]
  coefficients: Array<{
    real: number
    imaginary: number
    frequency: number
    amplitude: number
    phase: number
  }>
  likenesses: number[]
  goodEnoughStep: number | null
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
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
  const [analysisError, setAnalysisError] = useState('')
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

  async function analyseDrawing() {
    if (originalDrawingRef.current.length < 8) return

    setAnalysisError('')
    try {
      const response = await fetch(apiUrl('/fourier-analysis'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points: originalDrawingRef.current,
        }),
      })
      if (!response.ok) throw new Error('Request failed')

      const result: FourierAnalysisResponse = await response.json()
      drawingRef.current = result.resampledPoints
      const calculatedCoefficients: Complex[] = result.coefficients.map(coefficient => ({
        re: coefficient.real,
        im: coefficient.imaginary,
        frequency: coefficient.frequency,
        amplitude: coefficient.amplitude,
        phase: coefficient.phase,
      }))

      setCoefficients(calculatedCoefficients)
      setLikenesses(result.likenesses)
      setIsAnimationPaused(false)
      setIsSequenceStarted(true)
      setIsDetailSequencePlaying(true)
      setGoodEnoughStep(result.goodEnoughStep)
      setMaximumStep(
        result.goodEnoughStep ?? calculatedCoefficients.length,
      )
      setCoefficientCount(1)
      setDrawingStarted(false)
      setHasDrawing(true)
    } catch {
      setCoefficients([])
      setLikenesses([])
      setMaximumStep(1)
      setGoodEnoughStep(null)
      setIsSequenceStarted(false)
      setDrawingStarted(false)
      setHasDrawing(false)
      setAnalysisError('Could not analyze the drawing.')
    }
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
    setAnalysisError('')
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
        </div>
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
      </header>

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
              {analysisError ? (
                <div className="fourier-details-empty" role="alert">{analysisError}</div>
              ) : coefficients.length > 0 ? (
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
