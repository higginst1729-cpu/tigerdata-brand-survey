import { useState, useEffect } from 'react'
import { openEndedQuestions, scales, questionGroups } from '../lib/questions'
import ScaleInput from '../components/ScaleInput'

// Lazy-load supabase to catch env var errors gracefully
let supabasePromise = null
function getSupabase() {
  if (!supabasePromise) {
    supabasePromise = import('../lib/supabase').then(m => m.supabase)
  }
  return supabasePromise
}

const TOTAL_STEPS = 2 + questionGroups.length + 1 + 1 // about + question groups + scales + final

export default function Survey() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [answers, setAnswers] = useState(Array(openEndedQuestions.length).fill(''))
  const [scaleValues, setScaleValues] = useState(Array(scales.length).fill(null))
  const [anythingElse, setAnythingElse] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [envError, setEnvError] = useState(null)

  // Check env vars on mount
  useEffect(() => {
    getSupabase().catch(err => setEnvError(err.message))
  }, [])

  if (envError) {
    return (
      <div className="env-error">
        <h1>Configuration missing</h1>
        <p>{envError}</p>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="confirmation fade-in">
        <h1>Thank you — this is genuinely helpful.</h1>
      </div>
    )
  }

  const progress = ((step + 1) / TOTAL_STEPS) * 100

  function validateAbout() {
    const e = {}
    if (!name.trim()) e.name = 'Name is required'
    if (!role.trim()) e.role = 'Role is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function validateScales() {
    const missing = []
    scaleValues.forEach((v, i) => {
      if (v === null) missing.push(i)
    })
    if (missing.length > 0) {
      setErrors({ scales: missing })
      return false
    }
    setErrors({})
    return true
  }

  // These are computed below, but we need them in next() too
  const scaleStepNum = 1 + questionGroups.length

  function next() {
    if (step === 0) {
      if (!validateAbout()) return
    }
    if (step === scaleStepNum) {
      if (!validateScales()) return
    }
    setErrors({})
    setStep(s => s + 1)
    window.scrollTo(0, 0)
  }

  function back() {
    setErrors({})
    setStep(s => s - 1)
    window.scrollTo(0, 0)
  }

  function setAnswer(idx, value) {
    setAnswers(prev => {
      const copy = [...prev]
      copy[idx] = value
      return copy
    })
  }

  function setScale(idx, value) {
    setScaleValues(prev => {
      const copy = [...prev]
      copy[idx] = value
      return copy
    })
  }

  async function handleSubmit() {
    if (!validateScales()) return

    setSubmitting(true)
    try {
      const supabase = await getSupabase()
      const openEnded = {}
      openEndedQuestions.forEach((q, i) => {
        openEnded[`q${i + 1}`] = answers[i] || ''
      })
      const scalesData = {}
      scales.forEach((s, i) => {
        scalesData[`${s.left.toLowerCase()}_${s.right.toLowerCase()}`] = scaleValues[i]
      })

      const { error } = await supabase.from('responses').insert({
        name: name.trim(),
        role: role.trim(),
        open_ended: openEnded,
        scales: scalesData,
        anything_else: anythingElse.trim() || null,
      })

      if (error) throw error
      setSubmitted(true)
    } catch (err) {
      console.error('Submit error:', err)
      setErrors({ submit: 'Something went wrong. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  // Determine which section we're in
  const aboutStep = 0
  const questionStepStart = 1
  const questionStepEnd = questionStepStart + questionGroups.length - 1
  const scaleStep = questionStepEnd + 1
  const finalStep = scaleStep + 1

  return (
    <div className="survey-container">
      <div className="progress-bar" style={{ width: `${progress}%` }} />

      {step === aboutStep && (
        <div className="fade-in" key="about">
          <p className="section-label">Section 1</p>
          <h1 className="section-title">About you</h1>
          <p className="section-subtitle">Just the basics — so I know who said what.</p>

          <div className="field-group">
            <label className="field-label" htmlFor="name">Full name</label>
            <input
              id="name"
              className={`field-input${errors.name ? ' error' : ''}`}
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="role">Role / Title</label>
            <input
              id="role"
              className={`field-input${errors.role ? ' error' : ''}`}
              type="text"
              value={role}
              onChange={e => setRole(e.target.value)}
              placeholder="What you do"
            />
            {errors.role && <p className="field-error">{errors.role}</p>}
          </div>

          <div className="btn-row">
            <button className="btn btn-primary" onClick={next}>Continue</button>
          </div>
        </div>
      )}

      {step >= questionStepStart && step <= questionStepEnd && (
        <div className="fade-in" key={`q-group-${step}`}>
          <p className="section-label">Section 2</p>
          <h1 className="section-title">Brand perception</h1>
          {step === questionStepStart && (
            <p className="intro-copy">
              No right answers here — I'm looking for your honest instincts. Your perspective is more useful to me than the polished version.
            </p>
          )}

          {questionGroups[step - questionStepStart].map(qIdx => (
            <div className="question-card" key={qIdx}>
              <p className="question-text">{openEndedQuestions[qIdx]}</p>
              <textarea
                className="field-input"
                value={answers[qIdx]}
                onChange={e => setAnswer(qIdx, e.target.value)}
                placeholder="Type your thoughts here..."
              />
            </div>
          ))}

          <div className="btn-row">
            <button className="btn btn-secondary" onClick={back}>Back</button>
            <button className="btn btn-primary" onClick={next}>Continue</button>
          </div>
        </div>
      )}

      {step === scaleStep && (
        <div className="fade-in" key="scales">
          <p className="section-label">Section 3</p>
          <h1 className="section-title">Brand tensions</h1>
          <p className="intro-copy">
            For each of the following, mark where you feel TigerData's brand should land. There's no right answer — this is about instinct and direction.
          </p>

          {errors.scales && (
            <p className="field-error" style={{ marginBottom: 20 }}>
              Please make a selection for all scales. {errors.scales.length} remaining.
            </p>
          )}

          {scales.map((scale, i) => (
            <ScaleInput
              key={i}
              left={scale.left}
              right={scale.right}
              value={scaleValues[i]}
              onChange={v => setScale(i, v)}
              hasError={errors.scales?.includes(i)}
            />
          ))}

          <div className="btn-row">
            <button className="btn btn-secondary" onClick={back}>Back</button>
            <button className="btn btn-primary" onClick={next}>Continue</button>
          </div>
        </div>
      )}

      {step === finalStep && (
        <div className="fade-in" key="final">
          <p className="section-label">Section 4</p>
          <h1 className="section-title">One last thing</h1>

          <div className="question-card">
            <p className="question-text">Anything else you want me to know as I get started?</p>
            <textarea
              className="field-input"
              value={anythingElse}
              onChange={e => setAnythingElse(e.target.value)}
              placeholder="Optional — but I'm listening."
              style={{ minHeight: 160 }}
            />
          </div>

          {errors.submit && <p className="field-error">{errors.submit}</p>}

          <div className="btn-row">
            <button className="btn btn-secondary" onClick={back}>Back</button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
