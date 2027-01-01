import './App.css'
import { useState } from 'react'
import TextArt from './TextArt'
import PrimeChecker from './PrimeChecker'
import PrimeFactors from './PrimeFactors'
import PetriDish from './PetriDish'
import FourierSketch from './FourierSketch'

type Tab = 'text-art' | 'prime-checker' | 'prime-factors' | 'petri-dish' | 'fourier-sketch'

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
        className={activeTab === 'prime-checker' ? 'active' : ''}
        onClick={() => setActiveTab('prime-checker')}
        >Prime Checker
        </button>

        <button
        className={activeTab === 'prime-factors' ? 'active' : ''}
        onClick={() => setActiveTab('prime-factors')}
        >Prime Factors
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
      {activeTab === 'prime-checker' && <PrimeChecker />}
      {activeTab === 'prime-factors' && <PrimeFactors />}
      {activeTab === 'petri-dish' && <PetriDish />}
      {activeTab === 'fourier-sketch' && <FourierSketch />}

    </main>
  )
}

export default App