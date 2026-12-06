import { useEffect, useState } from 'react'
import { motion, useDragControls } from 'framer-motion'
import { AI_TUTOR_ROLES, askAiTutor, buildTopicPayload, isAiTutorsUiEnabled } from '../../lib/aiTutors.js'
import { useStudentFocusLock } from '../student/studentChrome.jsx'
import AiTutorMascot from './AiTutorMascot.jsx'
import './ai-tutors.css'

const DESKTOP = '(min-width: 1024px)'

function emptyThread() {
  return { messages: [], error: '', last: null }
}

function SafeText({ text }) {
  const blocks = String(text ?? '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
  if (!blocks.length) return null
  return (
    <div className="ai-tutors-prose">
      {blocks.map((block, index) => (
        <p key={index} className="whitespace-pre-wrap">
          {block}
        </p>
      ))}
    </div>
  )
}

function useDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP).matches)
  useEffect(() => {
    const media = window.matchMedia(DESKTOP)
    const update = () => setDesktop(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return desktop
}

export default function HomeTutorSheet({ role: requestedRole, topic, onRoleChange, onClose, preview = false }) {
  const enabled = isAiTutorsUiEnabled()
  const desktop = useDesktop()
  const drag = useDragControls()
  useStudentFocusLock(true)
  const role = requestedRole === 'zhizhu' ? 'zhizhu' : 'jianwei'

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  if (!enabled) return null

  return (
    <HomeTutorLayer desktop={desktop} drag={drag} role={role} onClose={onClose}>
      <HomeTutorChat
        key={topic?.chapter || '现代汉语'}
        role={role}
        topic={topic}
        preview={preview}
        onRoleChange={onRoleChange}
        onClose={onClose}
      />
    </HomeTutorLayer>
  )
}

function HomeTutorLayer({ desktop, drag, role, onClose, children }) {
  return (
    <motion.div
      className={`home-tutors-layer fixed inset-0 z-40 ${desktop ? 'flex justify-end' : ''}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button type="button" aria-label="关闭提问" className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-tutor-title"
        drag={desktop ? false : 'y'}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.45 }}
        onDragEnd={(_, info) => {
          if (!desktop && (info.offset.y > 90 || info.velocity.y > 700)) onClose()
        }}
        initial={desktop ? { x: 36, opacity: 0.6 } : { y: '100%' }}
        animate={desktop ? { x: 0, opacity: 1 } : { y: 0 }}
        exit={desktop ? { x: 28, opacity: 0 } : { y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
        className={
          desktop
            ? `home-tutors-sheet relative z-10 flex h-full w-full max-w-md flex-col overflow-hidden ai-tutors-card ai-tutors-card--${role}`
            : `home-tutors-sheet absolute inset-x-0 bottom-0 z-10 flex max-h-[min(88vh,36rem)] flex-col overflow-hidden rounded-t-2xl ai-tutors-card ai-tutors-card--${role}`
        }
      >
        {!desktop && (
          <div
            className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-3 active:cursor-grabbing"
            onPointerDown={(event) => drag.start(event)}
          >
            <span className="h-1.5 w-12 rounded-full bg-gold/80" />
          </div>
        )}
        {children}
      </motion.div>
    </motion.div>
  )
}

function HomeTutorChat({ role, topic, onRoleChange, onClose, preview = false }) {
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [gesture, setGesture] = useState(1)
  const [threads, setThreads] = useState({
    jianwei: emptyThread(),
    zhizhu: emptyThread(),
  })
  const current = AI_TUTOR_ROLES[role]
  const thread = threads[role] ?? emptyThread()
  const canAsk = Boolean(topic?.chapter) && !pending
  const chapterLabel = topic?.chapterNo ? `${topic.chapterNo} ${topic.chapter}` : topic?.chapter || '现代汉语'
  if (!current) return null

  function chooseRole(next) {
    if (pending || next === role) return
    setGesture((n) => n + 1)
    onRoleChange?.(next)
  }

  async function send({ message = '', history, retryLast = false } = {}) {
    if (pending) return
    setGesture((n) => n + 1)
    const requestedRole = role
    const fromThread = threads[requestedRole] ?? emptyThread()
    const last = retryLast ? fromThread.last : null
    const nextHistory = last?.history ?? history ?? fromThread.messages
    const nextMessage = last ? last.message : message
    const payload =
      last?.payload ??
      buildTopicPayload(topic, {
        role: requestedRole,
        message: nextMessage,
        history: nextHistory,
      })
    setPending(true)
    setThreads((prev) => ({
      ...prev,
      [requestedRole]: {
        ...prev[requestedRole],
        error: '',
        last: { payload, history: nextHistory, message: nextMessage },
      },
    }))
    const result = await askAiTutor(payload, { preview })
    setPending(false)
    if (!result.ok) {
      setThreads((prev) => ({
        ...prev,
        [requestedRole]: { ...prev[requestedRole], error: result.message },
      }))
      return
    }
    const shownUser = String(nextMessage ?? '').trim()
    setThreads((prev) => ({
      ...prev,
      [requestedRole]: {
        error: '',
        last: { payload, history: nextHistory, message: nextMessage },
        messages: [
          ...nextHistory,
          ...(shownUser ? [{ role: 'user', content: shownUser }] : []),
          { role: 'assistant', content: result.content },
        ],
      },
    }))
    if (shownUser && requestedRole === role) setDraft('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!canAsk) return
    const message = draft.trim()
    if (!message && thread.messages.length) return
    send({ message, history: thread.messages })
  }

  return (
    <>
        <header className="ai-tutors-head">
          <div className="ai-tutors-identity">
            <AiTutorMascot key={role} role={role} pose="hero" alive busy={pending} gesture={gesture} />
            <div>
              <div id="home-tutor-title" className="ai-tutors-name">
                正在问{current.name}
              </div>
              <p className="ai-tutors-duty">
                {current.sentryHint} · {chapterLabel}
              </p>
            </div>
          </div>
          <button type="button" className="ai-tutors-close" onClick={onClose}>
            收起
          </button>
        </header>

        <div className="ai-tutors-roles" role="tablist" aria-label="选择提问角色">
          {Object.values(AI_TUTOR_ROLES).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={role === item.id}
              disabled={pending}
              className="ai-tutors-role"
              onClick={() => chooseRole(item.id)}
            >
              <AiTutorMascot role={item.id} className="ai-tutors-figure--tiny" />
              {item.name}
            </button>
          ))}
        </div>

        <div className="ai-tutors-thread min-h-0 flex-1 overflow-y-auto">
          {thread.messages.map((item, index) => (
            <div key={`${item.role}-${index}`} className={`ai-tutors-bubble ai-tutors-bubble--${item.role}`}>
              {item.role === 'assistant' && <AiTutorMascot role={role} className="ai-tutors-figure--tiny" />}
              <SafeText text={item.content} />
            </div>
          ))}
          {pending && <p className="ai-tutors-status">{current.homeLoadingLabel}</p>}
          {thread.error && (
            <div className="ai-tutors-error" role="alert">
              <span>{thread.error}</span>
              <button type="button" onClick={() => send({ retryLast: true })} disabled={pending}>
                重试
              </button>
            </div>
          )}
          {!thread.messages.length && !pending && !thread.error && (
            <button type="button" className="ai-tutors-start" disabled={!canAsk} onClick={() => send({ history: [] })}>
              {current.homeStartLabel}
            </button>
          )}
        </div>

        <form className="ai-tutors-composer pb-[max(1rem,env(safe-area-inset-bottom))]" onSubmit={handleSubmit}>
          <input
            type="text"
            value={draft}
            maxLength={1000}
            disabled={pending}
            placeholder={current.homeAskLabel}
            onChange={(event) => setDraft(event.target.value)}
            aria-label={`向${current.name}提问`}
          />
          <button type="submit" disabled={!canAsk || (!draft.trim() && thread.messages.length > 0)}>
            提问
          </button>
        </form>
    </>
  )
}
