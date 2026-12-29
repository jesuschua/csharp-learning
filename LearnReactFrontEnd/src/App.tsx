import './App.css'
import { useState } from 'react'
import Greeter from './Greeter'
import PrimeChecker from './PrimeChecker'

type Tab = 'greeter' | 'prime-checker'

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('greeter')
  const [greeterName, setGreeterName] = useState('')
  const [greeterMessage, setGreeterMessage] = useState('')

  return (
    <main className="tabs-page">
      <nav className='tabs'>
        <button
        className={activeTab === 'greeter' ? 'active' : ''}
        onClick={() => setActiveTab('greeter')}
        >
          Greeter
        </button>
        
        <button
        className={activeTab === 'prime-checker' ? 'active' : ''}
        onClick={() => setActiveTab('prime-checker')}
        >Prime Checker
        </button>
      </nav>

      {activeTab === 'greeter' && <Greeter 
        name={greeterName}
        setName={setGreeterName}
        message={greeterMessage}
        setMessage={setGreeterMessage}
        />}
      {activeTab === 'prime-checker' && <PrimeChecker />}

    </main>
  )
}

export default App