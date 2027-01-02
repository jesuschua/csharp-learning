import { useState } from 'react'
import { apiUrl } from './api'
import './PrimeExplorer.css'

type PrimeExplorerResponse = {
  number: number
  isPrime: boolean
  factorization: string
  groups: { prime: number; exponent: number }[]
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

function FactorFormula({ groups }: { groups: PrimeExplorerResponse['groups'] }) {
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
        </div>
      )}
    </section>
  )
}
