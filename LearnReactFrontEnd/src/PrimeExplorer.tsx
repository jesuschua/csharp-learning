import { useState } from 'react'
import { apiUrl } from './api'
import './PrimeExplorer.css'

type PrimeFactorTree = {
  value: number
  isPrime: boolean
  left: PrimeFactorTree | null
  right: PrimeFactorTree | null
}

type PrimeExplorerResponse = {
  number: number
  isPrime: boolean
  factorization: string
  groups: { prime: number; exponent: number }[]
  tree: PrimeFactorTree
}

const superscripts: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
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

type TreeLayoutNode = {
  node: PrimeFactorTree
  x: number
  y: number
  depth: number
  children: TreeLayoutNode[]
}

function layoutTree(root: PrimeFactorTree) {
  const nodes: TreeLayoutNode[] = []
  const edges: { x1: number; y1: number; x2: number; y2: number; label: string }[] = []
  let leafIndex = 0
  let maxDepth = 0

  function place(node: PrimeFactorTree, depth: number): TreeLayoutNode {
    maxDepth = Math.max(maxDepth, depth)
    const positionedChildren = node.left && node.right
      ? [place(node.left, depth + 1), place(node.right, depth + 1)]
      : []

    let x: number
    if (positionedChildren.length === 2) {
      x = (positionedChildren[0].x + positionedChildren[1].x) / 2
    } else if (positionedChildren.length === 0) {
      x = ++leafIndex * 100
    } else {
      x = positionedChildren[0].x
    }

    const positioned: TreeLayoutNode = { node, x, y: 55 + depth * 105, depth, children: positionedChildren }
    nodes.push(positioned)
    for (const child of positionedChildren) {
      edges.push({
        x1: positioned.x,
        y1: positioned.y,
        x2: child.x,
        y2: child.y,
        label: child === positionedChildren[0]
          ? `${child.node.value}`
          : `${child.node.value}`,
      })
    }
    return positioned
  }

  place(root, 0)
  const width = Math.max(720, leafIndex * 100 + 120)

  for (const edge of edges) {
    edge.x1 += (width - leafIndex * 100 - 120) / 2
    edge.x2 += (width - leafIndex * 100 - 120) / 2
  }
  for (const positioned of nodes) {
    positioned.x += (width - leafIndex * 100 - 120) / 2
  }

  return { nodes, edges, width, height: 70 + maxDepth * 105 }
}

function FactorTreeSvg({ root }: { root: PrimeFactorTree }) {
  const layout = layoutTree(root)

  return (
    <svg
      className="prime-factor-tree"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      style={{ width: `${layout.width}px`, height: `${layout.height}px` }}
      role="img"
      aria-label="Prime factorization tree"
    >
      {layout.edges.map((edge, index) => (
        <g key={index}>
          <line
            x1={edge.x1}
            y1={edge.y1 + 20}
            x2={edge.x2}
            y2={edge.y2 - 20}
            className="prime-tree-edge"
          />
          <text
            x={(edge.x1 + edge.x2) / 2}
            y={(edge.y1 + edge.y2) / 2}
            className="prime-tree-edge-label"
            textAnchor="middle"
          >
            {edge.label}
          </text>
        </g>
      ))}
      {layout.nodes.map(positioned => (
        <g
          key={`${positioned.node.value}-${positioned.depth}-${positioned.x}`}
          transform={`translate(${positioned.x} ${positioned.y})`}
        >
          <rect
            x="-39"
            y="-20"
            width="78"
            height="40"
            rx="20"
            className={positioned.node.isPrime ? 'prime-tree-svg-node leaf' : 'prime-tree-svg-node'}
          />
          <text y="6" className="prime-tree-svg-value" textAnchor="middle">
            {positioned.node.value}
          </text>
        </g>
      ))}
    </svg>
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

          <div className="prime-tree-panel">
            <h2>Factorization tree</h2>
            <div className="prime-tree-scroll">
              <FactorTreeSvg root={result.tree} />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
