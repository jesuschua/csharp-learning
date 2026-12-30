import { useEffect, useRef } from 'react'
import { startPetriSimulation } from './petriSimulation'
import './PetriDish.css'

export default function PetriDish() {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!root.current) throw new Error('Petri dish container is unavailable')
    return startPetriSimulation(root.current)
  }, [])

  return (
    <section className="petri-dish inputPanel" ref={root}>
      <h1>Petri Dish</h1>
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
      <p>The food glow fades at the edge of the feeding area.</p>
    </section>
  )
}
