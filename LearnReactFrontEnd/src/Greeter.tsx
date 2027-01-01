import { apiUrl } from './api'

type GreeterProps = {
  name: string
  setName: (name: string) => void
  message: string
  setMessage: (message: string) => void
}

function Greeter(
    {
        name,
        setName,
        message,
        setMessage,
    }: GreeterProps
) {

    async function greet() {
        try {
            const query = new URLSearchParams({ name })
            const response = await fetch(apiUrl(`/greet?${query}`))

            if (!response.ok) throw new Error('Request failed')

            const data: { message: string } = await response.json()
            setMessage(data.message)
        } catch {
            setMessage('Could not get a greeting.')
        }
    }

    return (
        <section className="inputPanel">
            <h1>Greeter</h1>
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
export default Greeter