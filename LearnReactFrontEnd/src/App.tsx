import './App.css'
import { useState } from 'react'
import TextArt from './TextArt'
import PrimeExplorer from './PrimeExplorer'
import PetriDish from './PetriDish'
import FourierSketch from './FourierSketch'

type Tab = 'text-art' | 'prime-explorer' | 'petri-dish' | 'fourier-sketch'

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('text-art')

  return (
    <main className='tabs-page'>
      <nav className='tabs'>
        <button
        className={activeTab === 'text-art' ? 'active' : ''}
        onClick={() => setActiveTab('text-art')}
        >
          Text to Art
        </button>
        
        <button
        className={activeTab === 'prime-explorer' ? 'active' : ''}
        onClick={() => setActiveTab('prime-explorer')}
        >Prime Explorer
        </button>

        <button
        className={activeTab === 'petri-dish' ? 'active' : ''}
        onClick={() => setActiveTab('petri-dish')}
        >Petri Dish
        </button>

        <button
        className={activeTab === 'fourier-sketch' ? 'active' : ''}
        onClick={() => setActiveTab('fourier-sketch')}
        >Fourier Sketch
        </button>
      </nav>

      {activeTab === 'text-art' && <TextArt />}
      {activeTab === 'prime-explorer' && <PrimeExplorer />}
      {activeTab === 'petri-dish' && <PetriDish />}
      {activeTab === 'fourier-sketch' && <FourierSketch />}

    </main>
  )
}

export default App