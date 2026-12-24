"use client"

export default function Fout({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="nc">
      <h1>Dit scherm kon niet laden</h1>
      <p className="dim" style={{ marginTop: 12 }}>Er is niets kwijt. Kijk of je internet hebt en probeer het opnieuw.</p>
      <p style={{ marginTop: 22 }}><button type="button" className="knop vol" onClick={() => retry()}>Opnieuw proberen</button></p>
    </main>
  )
}
