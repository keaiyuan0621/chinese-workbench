import { useState } from 'react'
import { AI_TUTOR_ROLES, isAiTutorsUiEnabled } from '../../lib/aiTutors.js'
import AiTutorMascot from './AiTutorMascot.jsx'
import './ai-tutors.css'

function helloLines(text) {
  const value = String(text ?? '').trim()
  const idx = value.lastIndexOf('，')
  if (idx < 0) return [value]
  return [value.slice(0, idx), value.slice(idx + 1)].filter(Boolean)
}

export default function HomeTutorSentry({ role, onAsk, paused = false }) {
  const item = AI_TUTOR_ROLES[role]
  const [gesture, setGesture] = useState(0)
  if (!isAiTutorsUiEnabled() || !item) return null

  function handleAsk() {
    setGesture((n) => n + 1)
    onAsk?.(item.id)
  }

  return (
    <button
      type="button"
      className={`home-tutors-sentry home-tutors-sentry--${item.id}${paused ? ' is-paused' : ''}`}
      onClick={handleAsk}
      aria-label={`问问${item.name}这一章怎么入门`}
    >
      <span className="home-tutors-sentry-hello" aria-hidden="true">
        {helloLines(item.hello).map((line) => (
          <span key={line} className="home-tutors-sentry-hello-line">
            {line}
          </span>
        ))}
      </span>
      <AiTutorMascot role={item.id} pose="sentry" alive={!paused} gesture={gesture} />
      <span className="home-tutors-sentry-copy">
        <span className="home-tutors-sentry-name">{item.name}</span>
      </span>
    </button>
  )
}
