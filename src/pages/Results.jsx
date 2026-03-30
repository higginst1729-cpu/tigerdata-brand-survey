import { useState, useEffect } from 'react'
import { openEndedQuestions, scales } from '../lib/questions'

let supabasePromise = null
function getSupabase() {
  if (!supabasePromise) {
    supabasePromise = import('../lib/supabase').then(m => m.supabase)
  }
  return supabasePromise
}

const RESULTS_PASSWORD = import.meta.env.VITE_RESULTS_PASSWORD || ''

function getInitials(name) {
  return name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function getScaleKey(scale) {
  return `${scale.left.toLowerCase()}_${scale.right.toLowerCase()}`
}

function downloadCSV(responses) {
  const headers = [
    'Name',
    'Role',
    'Timestamp',
    ...openEndedQuestions.map((q, i) => `Q${i + 1}: ${q.slice(0, 60)}`),
    ...scales.map(s => `${s.left} - ${s.right}`),
    'Anything Else',
  ]

  const rows = responses.map(r => {
    const oe = r.open_ended || {}
    const sc = r.scales || {}
    return [
      r.name,
      r.role,
      r.created_at,
      ...openEndedQuestions.map((_, i) => oe[`q${i + 1}`] || ''),
      ...scales.map(s => sc[getScaleKey(s)] ?? ''),
      r.anything_else || '',
    ]
  })

  const escape = v => `"${String(v).replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n')

  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tigerdata-brand-survey-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function Results() {
  const [authed, setAuthed] = useState(!RESULTS_PASSWORD)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [responses, setResponses] = useState(null)
  const [loading, setLoading] = useState(false)
  const [envError, setEnvError] = useState(null)

  function checkPassword() {
    if (password === RESULTS_PASSWORD) {
      setAuthed(true)
      setPasswordError('')
    } else {
      setPasswordError('Incorrect password')
    }
  }

  useEffect(() => {
    if (!authed) return
    setLoading(true)
    getSupabase()
      .then(supabase =>
        supabase
          .from('responses')
          .select('*')
          .order('created_at', { ascending: true })
      )
      .then(({ data, error }) => {
        if (error) throw error
        setResponses(data || [])
      })
      .catch(err => {
        console.error(err)
        setEnvError(err.message)
      })
      .finally(() => setLoading(false))
  }, [authed])

  if (envError) {
    return (
      <div className="env-error">
        <h1>Configuration error</h1>
        <p>{envError}</p>
      </div>
    )
  }

  if (!authed) {
    return (
      <div className="password-gate">
        <h1>Results</h1>
        <p className="section-subtitle" style={{ marginBottom: 24 }}>Enter the password to view responses.</p>
        {passwordError && <p className="error-msg">{passwordError}</p>}
        <input
          className="field-input"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && checkPassword()}
          placeholder="Password"
          autoFocus
        />
        <button className="btn btn-primary" onClick={checkPassword}>
          View results
        </button>
      </div>
    )
  }

  if (loading || !responses) {
    return <div className="loading">Loading responses...</div>
  }

  if (responses.length === 0) {
    return (
      <div className="confirmation">
        <h1>No responses yet</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Check back once people start filling out the survey.</p>
      </div>
    )
  }

  return (
    <div className="results-container">
      <div className="results-header">
        <h1>Survey Results</h1>
        <p className="results-count">{responses.length} response{responses.length !== 1 ? 's' : ''}</p>
        <button
          className="btn btn-secondary download-btn"
          onClick={() => downloadCSV(responses)}
        >
          Download CSV
        </button>
      </div>

      {/* Scale spectrums */}
      <div style={{ marginBottom: 64 }}>
        <p className="section-label">Brand tensions</p>
        {scales.map((scale, si) => {
          const key = getScaleKey(scale)
          const values = responses
            .map(r => r.scales?.[key])
            .filter(v => v != null)
          const avg = values.length > 0
            ? values.reduce((a, b) => a + b, 0) / values.length
            : null

          return (
            <div className="spectrum-section" key={si}>
              <div className="spectrum-title">
                <span className="spectrum-pole">{scale.left}</span>
                <span className="spectrum-pole">{scale.right}</span>
              </div>
              <div className="spectrum-track">
                {responses.map((r, ri) => {
                  const v = r.scales?.[key]
                  if (v == null) return null
                  const pct = ((v - 1) / 6) * 100
                  return (
                    <div
                      key={ri}
                      className="spectrum-dot"
                      style={{ left: `${pct}%` }}
                      title={`${r.name} (${v}/7)`}
                    >
                      {getInitials(r.name)}
                    </div>
                  )
                })}
                {avg != null && (
                  <div
                    className="spectrum-avg"
                    style={{ left: `${((avg - 1) / 6) * 100}%` }}
                  >
                    <span className="spectrum-avg-label">avg {avg.toFixed(1)}</span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Open-ended responses */}
      <div style={{ marginBottom: 64 }}>
        <p className="section-label">Open-ended responses</p>
        {openEndedQuestions.map((q, qi) => {
          const responsesWithAnswer = responses.filter(
            r => r.open_ended?.[`q${qi + 1}`]?.trim()
          )
          if (responsesWithAnswer.length === 0) return null
          return (
            <div className="responses-section" key={qi}>
              <h3>{q}</h3>
              {responsesWithAnswer.map((r, ri) => (
                <div className="response-card" key={ri}>
                  <p className="response-meta">{r.name} &middot; {r.role}</p>
                  <p className="response-text">{r.open_ended[`q${qi + 1}`]}</p>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      {/* Anything else */}
      {responses.some(r => r.anything_else?.trim()) && (
        <div>
          <p className="section-label">Anything else</p>
          <div className="responses-section">
            <h3>Anything else you want me to know as I get started?</h3>
            {responses
              .filter(r => r.anything_else?.trim())
              .map((r, ri) => (
                <div className="response-card" key={ri}>
                  <p className="response-meta">{r.name} &middot; {r.role}</p>
                  <p className="response-text">{r.anything_else}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
