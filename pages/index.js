import { useState } from 'react'

export default function Home() {
  const [seed, setSeed] = useState('')
  const [loading, setLoading] = useState(false)
  const [keywords, setKeywords] = useState([])
  const [selected, setSelected] = useState(new Set())
  const [scoring, setScoring] = useState(false)
  const [error, setError] = useState(null)

  const findKeywords = async () => {
    if (!seed.trim()) return
    setLoading(true)
    setError(null)
    setKeywords([])
    setSelected(new Set())
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seed: seed.trim() }),
      })
      const data = await res.json()
      if (data.error) {
        setError(data.error)
      } else {
        setKeywords(data.keywords.map(k => ({ ...k, opportunityScore: null, topDomains: null })))
      }
    } catch {
      setError('Something went wrong fetching keywords.')
    } finally {
      setLoading(false)
    }
  }

  const toggleSelected = (kw) => {
    const next = new Set(selected)
    if (next.has(kw)) next.delete(kw)
    else next.add(kw)
    setSelected(next)
  }

  const selectAll = () => {
    setSelected(new Set(keywords.map(k => k.keyword)))
  }

  const clearSelection = () => setSelected(new Set())

  const checkDR = async () => {
    if (selected.size === 0) return
    setScoring(true)
    setError(null)
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: [...selected] }),
      })
      const data = await res.json()
      if (data.error) {
        setError(data.error)
      } else {
        const scoreMap = new Map(data.results.map(r => [r.keyword, r]))
        setKeywords(prev =>
          prev.map(k =>
            scoreMap.has(k.keyword)
              ? { ...k, ...scoreMap.get(k.keyword) }
              : k
          )
        )
      }
    } catch {
      setError('Something went wrong checking domain ratings.')
    } finally {
      setScoring(false)
    }
  }

  const styles = {
    page: { minHeight: '100vh', background: '#0e0c08', color: '#e8dcc0', fontFamily: 'system-ui, sans-serif', padding: '2rem 1.5rem' },
    container: { maxWidth: '960px', margin: '0 auto' },
    h1: { fontSize: '1.8rem', fontWeight: 700, marginBottom: '0.5rem' },
    sub: { color: '#8a7a5a', marginBottom: '2rem', fontSize: '0.95rem' },
    searchRow: { display: 'flex', gap: '0.6rem', marginBottom: '1.5rem' },
    input: { flex: 1, padding: '0.75rem 1rem', fontSize: '1rem', background: '#1a1510', border: '1px solid #3a2e1a', borderRadius: '8px', color: '#f0e4c8' },
    button: { padding: '0.75rem 1.25rem', background: '#c8a86a', color: '#0e0c08', border: 'none', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' },
    buttonSecondary: { padding: '0.6rem 1rem', background: '#1e1a0e', color: '#c8b890', border: '1px solid #302818', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' },
    error: { color: '#e08a7a', marginBottom: '1rem' },
    table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' },
    th: { textAlign: 'left', padding: '0.6rem', borderBottom: '2px solid #251e10', color: '#c8a86a', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' },
    td: { padding: '0.6rem', borderBottom: '1px solid #1e1810' },
    actionsRow: { display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '1rem' },
  }

  const scoreColor = (score) => {
    if (score === null || score === undefined) return '#5a4e38'
    if (score >= 70) return '#8dba8a'
    if (score >= 40) return '#c8a86a'
    return '#e08a7a'
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.h1}>Keyword Opportunity Tool</h1>
        <p style={styles.sub}>
          Enter a seed keyword, pull real search volume from DataForSEO, then check the
          weakest top-3-ranking domain's Ahrefs DR to spot low-competition opportunities.
        </p>

        <div style={styles.searchRow}>
          <input
            style={styles.input}
            type="text"
            value={seed}
            onChange={e => setSeed(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && findKeywords()}
            placeholder="Enter a seed keyword (e.g. rhyming dictionary)"
          />
          <button style={styles.button} onClick={findKeywords} disabled={loading}>
            {loading ? 'Searching...' : 'Find Keywords'}
          </button>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        {keywords.length > 0 && (
          <>
            <div style={styles.actionsRow}>
              <button style={styles.buttonSecondary} onClick={selectAll}>Select All</button>
              <button style={styles.buttonSecondary} onClick={clearSelection}>Clear Selection</button>
              <button
                style={{ ...styles.button, opacity: selected.size === 0 || scoring ? 0.5 : 1 }}
                onClick={checkDR}
                disabled={selected.size === 0 || scoring}
              >
                {scoring ? 'Checking DR...' : `Check DR (${selected.size} selected)`}
              </button>
            </div>

            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}></th>
                  <th style={styles.th}>Keyword</th>
                  <th style={styles.th}>Volume</th>
                  <th style={styles.th}>CPC</th>
                  <th style={styles.th}>Competition</th>
                  <th style={styles.th}>Lowest Top-3 DR</th>
                  <th style={styles.th}>Opportunity Score</th>
                </tr>
              </thead>
              <tbody>
                {keywords.map(k => (
                  <tr key={k.keyword}>
                    <td style={styles.td}>
                      <input
                        type="checkbox"
                        checked={selected.has(k.keyword)}
                        onChange={() => toggleSelected(k.keyword)}
                      />
                    </td>
                    <td style={styles.td}>{k.keyword}</td>
                    <td style={styles.td}>{k.volume ?? '—'}</td>
                    <td style={styles.td}>{k.cpc ? `$${k.cpc.toFixed(2)}` : '—'}</td>
                    <td style={styles.td}>{k.competition ?? '—'}</td>
                    <td style={styles.td}>{k.lowestDR ?? '—'}</td>
                    <td style={{ ...styles.td, color: scoreColor(k.opportunityScore), fontWeight: 700 }}>
                      {k.opportunityScore ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  )
}
