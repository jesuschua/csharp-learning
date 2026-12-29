import { useState } from 'react'

function PrimeFactors() {
    const [number, setNumber] = useState('')
    const [message, setMessage] = useState('')

    async function getPrimeFactors() {
        if (number === '') {
            setMessage('Enter a number first.')
            return
        }
        try {
            const query = new URLSearchParams({ num: number })
            const response = await fetch(`/prime-factors?${query}`)

            if (!response.ok) throw new Error('Request failed')

            const result = await response.json()
            const formatted_result = result.join(', ')
            setMessage(`Prime factors: [${formatted_result}]`);
        } catch {
            setMessage('Could not check the number.')
        }
    }

    return (
        <section className="greeter">
            <h1>Prime Factors</h1>
            <form onSubmit={event => {
                event.preventDefault()
                getPrimeFactors()
            }}>
                <input
                    type="number"
                    step="1"
                    placeholder="Enter a number"
                    value={number}
                    onChange={event => setNumber(event.target.value)}
                />
                <button type="submit">Submit</button>
            </form>
            <p>{message}</p>

        </section>
    )
}
export default PrimeFactors