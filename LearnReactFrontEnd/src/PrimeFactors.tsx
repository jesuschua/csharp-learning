import { useState } from 'react'
import { LongNumInputForm } from './CommonComponents'
import { apiUrl } from './api'

function PrimeFactors() {
    const [number, setNumber] = useState('')
    const [message, setMessage] = useState('')

    async function getPrimeFactors() {
        try {
            const query = new URLSearchParams({ num: number })
            const response = await fetch(apiUrl(`/prime-factors?${query}`))

            if (!response.ok) throw new Error('Request failed')

            const result = await response.json()
            const formatted_result = result.join(', ')
            setMessage(`Prime factors: [${formatted_result}]`);
        } catch {
            setMessage('Could not check the number.')
        }
    }

    return (
        <section className="inputPanel">
            <h1>Prime Factors</h1>
            <LongNumInputForm
                number={number}
                setNumber={setNumber}
                onSubmit={getPrimeFactors}
            />
            <p>{message}</p>

        </section>
    )
}
export default PrimeFactors