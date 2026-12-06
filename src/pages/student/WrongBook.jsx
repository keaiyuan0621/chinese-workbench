import { motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AiTutorPanel from '../../components/ai-tutors/AiTutorPanel.jsx'
import CollectionCalendar from '../../components/student/CollectionCalendar.jsx'
import {
  assemblePracticeHistory,
  createPracticeSession,
  fetchChapterByKnowledgePoint,
  fetchLatestAnswer,
  fetchPracticeAnswerMarks,
  fetchPracticeSessionRows,
  fetchQuestionPointIds,
  fetchWrongBook,
  isAbortError,
} from '../../lib/api.js'
import { useAuth } from '../../lib/auth-context.js'
import {
  COLLECTION_GRAINS,
  dateFromKey,
  dayKey,
  formatClock,
  formatDay,
  formatMonthDay,
  groupByGrain,
  sessionStatus,
} from '../../lib/collectionTime.js'
import { zhError } from '../../lib/errors.js'
import { practiceTitle, questionChapterName, sessionNeedsQuestionChapters } from '../../lib/practiceTitle.js'
import { practiceSessionPath } from '../../lib/studentNav.js'
import { formatStudentAnswer, shuffle } from '../../lib/practice.js'

const RETRY_LIMIT = 20
const PANELS = [
  { id: 'history', label: '练习记录' },
  { id: 'wrong', label: '错题' },
]

function stemPreview(stem) {
  const text = String(stem ?? '').replace(/\s+/g, ' ').trim()
  return text.length > 42 ? `${text.slice(0, 42)}…` : text
}

function toggleSet(setter, key) {
  setter((prev) => {
    const next = new Set(prev)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })
}

function statusBadge(session) {
  const status = sessionStatus(session)
  if (status === 'wrong') {
    return { label: `含 ${session.wrong} 道错题`, className: 'bg-coral-100 text-coral-600' }
  }
  if (status === 'perfect') return { label: '全对', className: 'bg-mint-100 text-mint-600' }
  if (status === 'blank') return { label: '未作答', className: 'bg-gray-100 text-gray-500' }
  if (status === 'pending') return { label: '待批改', className: 'bg-sky-100 text-sky-700' }
  return null
}

function historyTime(session) {
  return session.created_at
}

function wrongTime(item) {
  return item.last_wrong_at || item.question?.created_at
}

function retryName(grain) {
  if (grain === 'week') return '重练这一周'
  if (grain === 'month') return '重练这个月'
  if (grain === 'year') return '重练这一年'
  return '重练这一天的错题'
}

export default function WrongBook() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [sessions, setSessions] = useState(null)
  const [wrongItems, setWrongItems] = useState(null)
  const [answersByQuestion, setAnswersByQuestion] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [retrying, setRetrying] = useState(false)
  const [panel, setPanel] = useState('history')
  const [time, setTime] = useState({
    history: { grain: 'day', day: null },
    wrong: { grain: 'day', day: null },
  })
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState(() => new Set())
  const [openMonths, setOpenMonths] = useState(() => new Set())
  const [openWrong, setOpenWrong] = useState(() => new Set())

  const load = useCallback(async (signal) => {
    if (!user) return
    const titled = (session, chapterOf = {}, questionChapter = {}) => ({
      ...session,
      title: practiceTitle(session.config ?? {}, {
        chapterOf,
        questionChapters: (session.question_ids ?? []).map((id) => questionChapter[id]).filter(Boolean),
      }),
    })
    try {
      // 列表先用练习本身。整库题目和全部作答正文不在这里拉，避免占住连接让回顾一直转圈。
      const rowsPromise = fetchPracticeSessionRows(user.id, signal)
      const marksPromise = fetchPracticeAnswerMarks(user.id, signal)
      const wrongsPromise = fetchWrongBook(user.id, { signal })
      const chapterPromise = fetchChapterByKnowledgePoint(signal)
      const [rows, chapterOf] = await Promise.all([rowsPromise, chapterPromise])
      if (signal.aborted) return
      const pending = rows.map((session) => ({
        ...session,
        total: Array.isArray(session.question_ids) ? session.question_ids.length : 0,
        correct: null,
        wrong: 0,
        answered: null,
        pct: null,
        perfect: false,
        title: sessionNeedsQuestionChapters(session.config ?? {})
          ? ''
          : practiceTitle(session.config ?? {}, { chapterOf }),
      }))
      setSessions(pending)
      setError('')
      const [marks, wrongs] = await Promise.all([marksPromise, wrongsPromise])
      if (signal.aborted) return
      const history = assemblePracticeHistory(rows, marks)
      const missingIds = history.flatMap((session) =>
        sessionNeedsQuestionChapters(session.config ?? {}) ? (session.question_ids ?? []) : [],
      )
      const pointRows = missingIds.length ? await fetchQuestionPointIds(missingIds, signal) : []
      if (signal.aborted) return
      const questionChapter = {}
      for (const row of pointRows) {
        const name = chapterOf[row.knowledge_point_id]
        if (name) questionChapter[row.id] = name
      }
      setSessions(history.map((session) => titled(session, chapterOf, questionChapter)))
      setWrongItems(wrongs.filter((item) => item.question?.stem && !item.mastered).map((item) => ({
        ...item,
        chapter: questionChapterName(item.question, chapterOf),
      })))
    } catch (err) {
      if (signal.aborted || isAbortError(err)) return
      setSessions([])
      setWrongItems([])
      setError(zhError(err, '做题记录加载失败，请刷新重试'))
    }
  }, [user])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 2500)
    return () => clearTimeout(timer)
  }, [notice])

  const current = time[panel]
  const listReady = panel === 'history' ? sessions !== null : wrongItems !== null
  const source = panel === 'history' ? (sessions ?? []) : (wrongItems ?? [])
  const timeOf = panel === 'history' ? historyTime : wrongTime

  const marked = useMemo(() => new Set(source.map((item) => dayKey(timeOf(item)))), [source, timeOf])

  const visible = useMemo(() => {
    if (!current.day) return source
    return source.filter((item) => dayKey(timeOf(item)) === current.day)
  }, [source, current.day, timeOf])

  const groups = useMemo(
    () => groupByGrain(visible, timeOf, current.grain),
    [visible, timeOf, current.grain],
  )

  function choosePanel(next) {
    setPanel(next)
    setCalendarOpen(false)
    setOpenGroups(new Set())
    setOpenMonths(new Set())
  }

  function chooseGrain(grain) {
    setTime((prev) => ({ ...prev, [panel]: { grain, day: null } }))
    setOpenGroups(new Set())
    setOpenMonths(new Set())
  }

  function chooseDay(day) {
    setTime((prev) => ({ ...prev, [panel]: { grain: 'day', day } }))
    setCalendarOpen(false)
    setOpenGroups(new Set())
    setOpenMonths(new Set())
  }

  function clearDay() {
    setTime((prev) => ({ ...prev, [panel]: { ...prev[panel], day: null } }))
  }

  async function retry(items) {
    if (!user || !items.length) return
    setRetrying(true)
    try {
      const picked = shuffle(items).slice(0, RETRY_LIMIT)
      const ids = picked.map((item) => item.question_id)
      const session = await createPracticeSession(
        user.id,
        { source: 'wrong_book', return_to: '/student/wrong-book', count: ids.length },
        ids,
      )
      navigate(practiceSessionPath(session.id, { from: 'wrong-book' }), {
        state: {
          questions: picked.map((item) => item.question).filter((question) => question?.id && question.stem),
          questionIds: ids,
          from: '/student/wrong-book',
        },
      })
    } catch (err) {
      setNotice(zhError(err, '创建练习失败，请稍后再试'))
      setRetrying(false)
    }
  }

  function toggleWrong(item) {
    const opening = !openWrong.has(item.id)
    setOpenWrong((prev) => {
      const next = new Set(prev)
      if (next.has(item.id)) next.delete(item.id)
      else next.add(item.id)
      return next
    })
    if (!opening || answersByQuestion[item.question_id] || !user) return
    fetchLatestAnswer(user.id, item.question_id)
      .then((row) => {
        if (!row) return
        setAnswersByQuestion((prev) => ({ ...prev, [item.question_id]: row }))
      })
      .catch(() => {})
  }

  function openReview(session) {
    navigate(practiceSessionPath(session.id, { review: true, from: 'wrong-book' }), {
      state: { from: 'history', questionIds: session.question_ids },
    })
  }

  const dayFiltered = Boolean(current.day)
  const retryItems = dayFiltered ? visible : (wrongItems ?? [])
  const retryLabel = dayFiltered ? '重练这一天的错题' : '一键重练所有错题'
  const emptyText = panel === 'history'
    ? (dayFiltered ? '这一天没有练习' : '还没有练习记录，先去做一套题吧')
    : (dayFiltered ? '这一天没有错题' : '还没有错题')

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl text-ink">我的题集</h1>
          <p className="mt-1 text-sm text-gray-500">
            {panel === 'history' ? '按练习开始的时间回顾整套题' : '同一道错题只留一行，选好时间再回顾'}
          </p>
        </div>
        {panel === 'wrong' && (
          <motion.button
            type="button"
            onClick={() => retry(retryItems)}
            disabled={retrying || wrongItems == null || retryItems.length === 0}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex h-12 items-center justify-center rounded-full bg-mint-500 px-6 text-base font-semibold text-white shadow-md shadow-mint-100 hover:bg-mint-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {retrying ? '正在生成…' : retryLabel}
          </motion.button>
        )}
      </header>

      <div role="tablist" aria-label="题集分类" className="flex flex-wrap gap-2">
        {PANELS.map((item) => {
          const on = panel === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => choosePanel(item.id)}
              className={`inline-flex min-h-11 items-center rounded-full px-5 text-base font-semibold ${
                on ? 'bg-lavender-700 text-white ring-1 ring-lavender-700' : 'bg-white text-gray-600 ring-1 ring-gray-200'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="时间刻度" className="flex rounded-full bg-white p-1 ring-1 ring-gold/70">
          {COLLECTION_GRAINS.map((item) => {
            const on = current.grain === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => chooseGrain(item.id)}
                className={`min-h-10 min-w-10 rounded-full px-3 text-sm font-semibold ${
                  on ? 'bg-lavender-700 text-white' : 'text-ink/70'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          aria-expanded={calendarOpen}
          onClick={() => setCalendarOpen(true)}
          className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-medium text-ink ring-1 ring-gold"
        >
          选择日期
        </button>
        {current.day && (
          <button
            type="button"
            onClick={clearDay}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-peach px-4 text-sm font-medium text-ink"
          >
            {formatDay(dateFromKey(current.day))}
            <span aria-hidden="true">×</span>
            <span className="sr-only">关掉这个日期</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-student-sm bg-mint-50 px-4 py-2.5 text-sm text-mint-600 ring-1 ring-mint-100">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-student bg-coral-50 px-5 py-4 text-sm text-coral-600 ring-1 ring-coral-100">
          {error}
        </div>
      )}

      {!listReady && !error && (
        <div className="space-y-4">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-student bg-white/70" />
          ))}
        </div>
      )}

      {listReady && groups.length === 0 && !error && (
        <div className="rounded-student bg-white px-6 py-12 text-center ring-1 ring-gray-100">
          <p className="text-gray-500">{emptyText}</p>
        </div>
      )}

      {listReady && panel === 'history' && (
        <CollectionList
          groups={groups}
          grain={current.grain}
          openGroups={openGroups}
          openMonths={openMonths}
          onToggleGroup={(key) => toggleSet(setOpenGroups, key)}
          onToggleMonth={(key) => toggleSet(setOpenMonths, key)}
          timeOf={timeOf}
          renderItems={(items, showDay) => items.map((session) => (
            <SessionRow key={session.id} session={session} showDay={showDay} onOpen={() => openReview(session)} />
          ))}
        />
      )}

      {listReady && panel === 'wrong' && (
        <CollectionList
          groups={groups}
          grain={current.grain}
          openGroups={openGroups}
          openMonths={openMonths}
          onToggleGroup={(key) => toggleSet(setOpenGroups, key)}
          onToggleMonth={(key) => toggleSet(setOpenMonths, key)}
          timeOf={timeOf}
          onRetry={retry}
          retrying={retrying}
          renderItems={(items, showDay) => items.map((item) => (
            <WrongRow
              key={item.id}
              item={item}
              showDay={showDay}
              open={openWrong.has(item.id)}
              onToggle={() => toggleWrong(item)}
              answer={answersByQuestion[item.question_id]}
            />
          ))}
        />
      )}

      {calendarOpen && (
        <CollectionCalendar
          marked={marked}
          selectedKey={current.day}
          onPick={chooseDay}
          onClose={() => setCalendarOpen(false)}
        />
      )}
    </div>
  )
}

function CollectionList({
  groups,
  grain,
  openGroups,
  openMonths,
  onToggleGroup,
  onToggleMonth,
  timeOf,
  renderItems,
  onRetry,
  retrying = false,
}) {
  if (grain === 'day') {
    return (
      <div className="space-y-6">
        {groups.map((group) => (
          <section key={group.key} className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink/60">{group.label}</h2>
            <ul className="space-y-3">{renderItems(group.items, false)}</ul>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {groups.map((group) => {
        const open = openGroups.has(group.key)
        const months = grain === 'year' ? groupByGrain(group.items, timeOf, 'month') : []
        return (
          <section key={group.key} className="rounded-student bg-white">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => onToggleGroup(group.key)}
              className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
            >
              <span className="font-semibold text-ink">{group.label}</span>
              <span className="text-sm text-gray-500">
                {group.items.length} {onRetry ? '道' : '次练习'}
                <span className="ml-2 text-ink/45">{open ? '收起' : '展开'}</span>
              </span>
            </button>
            {open && grain !== 'year' && (
              <div className="space-y-3 border-t border-gold/40 px-4 py-4 sm:px-5">
                {onRetry && (
                  <PeriodRetry label={retryName(grain)} disabled={retrying} onClick={() => onRetry(group.items)} />
                )}
                <ul className="space-y-3">{renderItems(group.items, true)}</ul>
              </div>
            )}
            {open && grain === 'year' && (
              <div className="space-y-3 border-t border-gold/40 px-4 py-4 sm:px-5">
                {onRetry && (
                  <PeriodRetry label={retryName('year')} disabled={retrying} onClick={() => onRetry(group.items)} />
                )}
                {months.map((month) => {
                  const monthOpen = openMonths.has(month.key)
                  return (
                    <div key={month.key} className="rounded-student-sm bg-paper">
                      <button
                        type="button"
                        aria-expanded={monthOpen}
                        onClick={() => onToggleMonth(month.key)}
                        className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
                      >
                        <span className="font-medium text-ink">{month.label}</span>
                        <span className="text-sm text-gray-500">
                          {month.items.length} {onRetry ? '道' : '次练习'}
                          <span className="ml-2 text-ink/45">{monthOpen ? '收起' : '展开'}</span>
                        </span>
                      </button>
                      {monthOpen && (
                        <div className="space-y-3 border-t border-gold/30 px-3 py-3">
                          {onRetry && (
                            <PeriodRetry label="重练这个月" disabled={retrying} onClick={() => onRetry(month.items)} />
                          )}
                          <ul className="space-y-3">{renderItems(month.items, true)}</ul>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

function PeriodRetry({ label, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="text-sm font-semibold text-mint-600 disabled:opacity-50"
    >
      {label}
    </button>
  )
}

function SessionRow({ session, showDay, onOpen }) {
  const badge = statusBadge(session)
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full flex-col gap-3 rounded-student bg-white px-4 py-5 text-left ring-1 ring-gray-100 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      >
        <div>
          <p className="text-lg font-semibold text-ink">{session.title}</p>
          <p className="mt-1 text-sm text-gray-500">
            {showDay ? `${formatMonthDay(session.created_at)} ` : ''}
            {formatClock(session.created_at)} · {session.total} 题
            {session.pct == null ? '' : ` · 正确率 ${session.pct}%`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {badge && (
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${badge.className}`}>{badge.label}</span>
          )}
          <span className="text-sm font-medium text-ink/70">回顾整套题</span>
        </div>
      </button>
    </li>
  )
}

function WrongRow({ item, showDay, open, onToggle, answer }) {
  const question = item.question
  const mine = formatStudentAnswer(question, answer?.student_answer)
  const explanation = question.explanation?.trim() || ''
  const when = item.last_wrong_at || item.question?.created_at
  return (
    <li className="rounded-student bg-white px-4 py-3 ring-1 ring-gray-100 sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-expanded={open} onClick={onToggle} className="min-w-0 flex-1 text-left">
          <span className="flex flex-wrap items-center gap-2 text-sm">
            {item.chapter && <span className="text-base font-semibold text-ink">{item.chapter}</span>}
            <span className="rounded-full bg-coral-100 px-2.5 py-1 font-medium text-coral-600">答错</span>
            <span className="text-gray-500">{showDay ? `${formatMonthDay(when)} ` : ''}{formatClock(when)}</span>
            {question.type && (
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-500">{question.type}</span>
            )}
            {item.wrong_count > 1 && <span className="text-gray-500">错过 {item.wrong_count} 次</span>}
            <span className="text-ink/45">{open ? '收起' : '展开'}</span>
          </span>
          <p className="mt-2 truncate text-base text-gray-800">{stemPreview(question.stem)}</p>
        </button>
        <AiTutorPanel compact question={question} studentAnswer={mine} originalExplanation={explanation} />
      </div>
      {open && (
        <div className="mt-4 space-y-3 border-t border-gold/40 pt-4">
          <p className="whitespace-pre-wrap text-base leading-relaxed text-gray-800">{question.stem}</p>
          {mine && (
            <p className="text-sm leading-relaxed text-gray-800">
              <span className="font-semibold">我的作答：</span>
              {mine}
            </p>
          )}
          {explanation && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
              <span className="font-semibold text-gray-800">解析：</span>
              {explanation}
            </p>
          )}
        </div>
      )}
    </li>
  )
}
