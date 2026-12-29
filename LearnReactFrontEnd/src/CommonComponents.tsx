// import { useState } from 'react'

export function LongNumInputForm({ number, setNumber, onSubmit }: {
    number: string
    setNumber: (value: string) => void
    onSubmit: () => void
}) {
    return (
        <form onSubmit={event => {
            event.preventDefault()
            onSubmit()
        }}>
            <input
                type="number"
                required
                step="1"
                min="1"
                max="999999999999999999"
                placeholder="123"
                value={number}
                onChange={event => setNumber(event.target.value)}
            />
            <button type="submit">Submit</button>
        </form>
    )
}