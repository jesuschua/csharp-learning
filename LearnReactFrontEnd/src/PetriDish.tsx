import { useEffect, useRef, useState } from 'react'
import { startPetriSimulation } from './petriSimulation'
import './PetriDish.css'

export default function PetriDish() {
  const root = useRef<HTMLElement>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    if (!root.current) throw new Error('Petri dish container is unavailable')
    return startPetriSimulation(root.current)
  }, [])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === root.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const toggleFullscreen = async () => {
    if (document.fullscreenElement === root.current) {
      await document.exitFullscreen()
    } else if (root.current?.requestFullscreen) {
      await root.current.requestFullscreen()
    }
  }

  return (
    <section className="petri-dish" ref={root}>
      <header className="tab-heading">
        <h1>Petri Dish</h1>
      </header>
      <nav className="petri-playback" aria-label="Playback">
        <button id="toggle">▶ Start</button>
        <button id="reset">New dish</button>
        <select aria-label="Growth speed" id="pace" defaultValue="3">
          <option value="1">Very slow</option>
          <option value="2">Slow</option>
          <option value="3">Normal</option>
          <option value="4">Fast</option>
          <option value="5">Very fast</option>
        </select>
      </nav>
      <canvas id="dish" aria-label="Competing fungal colonies" />
      <p className="petri-status">
        <span id="state" /><span id="clock" /><span id="remaining" />
      </p>
      <div className="petri-fullscreen-controls">
        <button
          className="petri-fullscreen-button"
          type="button"
          onClick={toggleFullscreen}
          disabled={!document.fullscreenEnabled}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
          aria-pressed={isFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
        >
          {isFullscreen ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 4v5H4M15 4v5h5M20 15h-5v5M9 20v-5H4" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
            </svg>
          )}
        </button>
      </div>
    </section>
  )
}
