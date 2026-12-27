import { useState } from 'react'

function PrimeChecker() {
    const [number, setNumber] = useState('')
    const [message, setMessage] = useState('')

    async function checkPrime() {
        if (number === '') {
            setMessage('Enter a number first.')
            return
        }
        try {
            const query = new URLSearchParams({ num: number })
            const response = await fetch(`/isprime?${query}`)

            if (!response.ok) throw new Error('Request failed')

            const result: {
                isPrime: boolean
                firstFactor: number | null
                secondFactor: number | null
            } = await response.json()
            setMessage(result.isPrime
                ? `${number} is prime.`
                : `${number} is not prime. ${result.firstFactor} and ${result.secondFactor} are factors.`
            )
        } catch {
            setMessage('Could not check the number.')
        }
    }

    return (
        <section className="greeter">
            <h1>Prime Checker</h1>
            <form onSubmit={event => {
                event.preventDefault()
                checkPrime()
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
export default PrimeChecker