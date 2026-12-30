import { useEffect, useRef } from 'react'
import { startPetriSimulation } from './petriSimulation'
import './PetriDish.css'

export default function PetriDish() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!root.current) throw new Error('Petri dish container is unavailable')
    return startPetriSimulation(root.current)
  }, [])

  return (
    <div className="petri-dish" ref={root}>
      <header className="petri-head">
        <h1>Petri Dish</h1>
        <nav className="petri-playback" aria-label="Playback">
          <button className="petri-primary" id="toggle">▶ Start</button>
          <button id="reset">New dish</button>
          <select aria-label="Growth speed" id="pace" defaultValue="3">
            <option value="1">Very slow</option>
            <option value="2">Slow</option>
            <option value="3">Normal</option>
            <option value="4">Fast</option>
            <option value="5">Very fast</option>
          </select>
        </nav>
      </header>
      <section className="petri-stage">
        <div className="petri-canvas-wrap">
          <canvas id="dish" aria-label="Competing fungal colonies" />
        </div>
        <div className="petri-status">
          <span id="state" /><span id="clock" /><span id="remaining" />
        </div>
        <p className="petri-hint">The ring marks the feeding area; the glow extends beyond it.</p>
      </section>
      <details id="options">
        <summary>Dish options</summary>
        <div className="petri-legend" id="legend" />
        <div className="petri-tools">
          Place
          <button id="spores" aria-pressed="true">Spore</button>
          <button id="feed" aria-pressed="false">Food</button>
          <button id="save">Save PNG</button>
        </div>
        <div className="petri-setup">
          <label>Strains<input type="number" id="strains" min="2" max="4" defaultValue="4" /></label>
          <label>Spores<input type="number" id="density" min="4" max="50" defaultValue="10" /></label>
          <label>Food patches<input type="number" id="patches" min="0" max="12" defaultValue="4" /></label>
          <label>Food per patch
            <select id="nutrient" defaultValue="3">
              <option value="1">500</option><option value="2">1,000</option>
              <option value="3">1,500</option><option value="4">2,000</option>
              <option value="5">2,500</option>
            </select>
          </label>
          <label>Interaction
            <select id="behaviour" defaultValue="territory">
              <option value="territory">Territorial</option>
              <option value="inhibit">Inhibition</option>
              <option value="neutral">Neutral</option>
            </select>
          </label>
        </div>
      </details>
    </div>
  )
}
