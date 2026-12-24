export default function Laden() {
  return (
    <main className="nc" aria-busy="true">
      <p className="weg-uit-beeld" role="status" data-stil>Even laden</p>
      <div className="wacht" style={{ width: "min(420px, 80%)", height: 40 }} />
      <div className="kpi">{[1, 2, 3, 4].map((n) => <div key={n} className="wacht" style={{ height: 120 }} />)}</div>
      <div className="wacht" style={{ height: 320, marginTop: 14 }} />
    </main>
  )
}
