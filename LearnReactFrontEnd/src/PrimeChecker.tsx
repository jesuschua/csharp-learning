import { useState } from 'react'
import { LongNumInputForm } from './CommonComponents'
import { apiUrl } from './api'

function PrimeChecker() {
    const [number, setNumber] = useState('')
    const [message, setMessage] = useState('')

    async function checkPrime() {
        try {
            const query = new URLSearchParams({ num: number })
            const response = await fetch(apiUrl(`/isprime?${query}`))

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
        <section className="inputPanel">
            <h1>Prime Checker</h1>
            <LongNumInputForm
                number={number}
                setNumber={setNumber}
                onSubmit={checkPrime}
            />
            <p>{message}</p>

        </section>
    )
}
export default PrimeChecker