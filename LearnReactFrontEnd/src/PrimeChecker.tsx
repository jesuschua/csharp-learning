import { useState } from 'react'

function PrimeChecker() {
    const [name, setName] = useState('')
    const [message, setMessage] = useState('')

    async function greet() {
        try {
            const query = new URLSearchParams({ name })
            const response = await fetch(`/greet?${query}`)

            if (!response.ok) throw new Error('Request failed')

            const data: { message: string } = await response.json()
            setMessage(data.message)
        } catch {
            setMessage('Could not get a greeting.')
        }
    }

    return (
        <section className="greeter">
            <h1>Prime Checker</h1>
            <form onSubmit={event => {
                event.preventDefault()
                greet()
            }}>
                <input
                    placeholder="Your name"
                    value={name}
                    onChange={event => setName(event.target.value)}
                />
                <button type="submit">Submit</button>
            </form>
            <p>{message}</p>

        </section>
    )
}
export default PrimeChecker