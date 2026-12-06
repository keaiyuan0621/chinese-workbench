import { useState } from 'react'
import { formatAnswer, formatStudentAnswer } from '../../lib/practice.js'
import AiTutorPanel from '../ai-tutors/AiTutorPanel.jsx'

function stemPreview(stem) {
  const text = String(stem ?? '').replace(/\s+/g, ' ').trim()
  return text.length > 42 ? `${text.slice(0, 42)}…` : text
}

function statusOf(row) {
  if (!row) return { label: '未作答', className: 'bg-gray-100 text-gray-500' }
  if (row.is_correct === true) return { label: '答对', className: 'bg-mint-100 text-mint-600' }
  if (row.is_correct === false) return { label: '答错', className: 'bg-coral-100 text-coral-600' }
  return { label: '待批改', className: 'bg-sky-100 text-sky-700' }
}

export default function SessionReview({ questions, answers, onBack, onRetake, retaking = false, retakeError = '' }) {
  const [openIds, setOpenIds] = useState(() => new Set())

  function toggle(id) {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl text-ink">试卷回顾</h1>
          <p className="mt-1 text-sm text-gray-500">题目先收着，点开再看作答和解析</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-12 items-center justify-center rounded-full bg-white px-5 text-base font-medium text-ink ring-1 ring-gold"
          >
            返回
          </button>
          <button
            type="button"
            onClick={onRetake}
            disabled={retaking}
            className="inline-flex h-12 items-center justify-center rounded-full bg-coral-500 px-6 text-base font-semibold text-white shadow-md shadow-coral-100 hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {retaking ? '正在准备…' : '再做一遍'}
          </button>
        </div>
      </div>
      {retakeError && (
        <p role="alert" className="rounded-student-sm bg-coral-50 px-4 py-2.5 text-sm text-coral-600 ring-1 ring-coral-100">
          {retakeError}
        </p>
      )}

      <ol className="space-y-4">
        {questions.map((question, index) => {
          const row = answers[question.id]
          const status = statusOf(row)
          const mine = row ? formatStudentAnswer(question, row.student_answer) : ''
          const correct =
            (question.type === '简答' || question.type === 'correction'
              ? formatAnswer(question)
              : formatStudentAnswer(question, question.answer) || formatAnswer(question)) || '本题暂无标准答案'
          const explanation = question.explanation?.trim()
          const open = openIds.has(question.id)
          return (
            <li key={question.id} className="rounded-student bg-white px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(question.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-ink">第 {index + 1} 题</span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-500">{question.type}</span>
                    <span className={`rounded-full px-2.5 py-1 font-medium ${status.className}`}>{status.label}</span>
                    <span className="text-ink/45">{open ? '收起' : '展开'}</span>
                  </span>
                  <p className="mt-2 truncate text-base text-gray-800">{stemPreview(question.stem)}</p>
                </button>
                <AiTutorPanel
                  compact
                  question={question}
                  studentAnswer={mine}
                  originalExplanation={explanation || ''}
                />
              </div>
              {open && (
                <div className="mt-4 space-y-3 border-t border-gold/40 pt-4">
                  <p className="whitespace-pre-wrap text-base leading-relaxed text-gray-800">{question.stem}</p>
                  {Array.isArray(question.options) && question.options.length > 0 && (
                    <ul className="space-y-2 text-sm text-gray-600">
                      {question.options.map((option) => (
                        <li key={option.key}>
                          <span className="font-semibold text-gray-800">{option.key}.</span> {option.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="space-y-3 text-sm leading-relaxed">
                    <p className="text-gray-800">
                      <span className="font-semibold">我的作答：</span>
                      {mine || '未作答'}
                    </p>
                    <p className="text-gray-800">
                      <span className="font-semibold">正确答案：</span>
                      {correct}
                    </p>
                    <p className="whitespace-pre-wrap text-gray-700">
                      <span className="font-semibold text-gray-800">解析：</span>
                      {explanation || '本题暂无解析'}
                    </p>
                    {row?.ai_feedback && (
                      <p className="whitespace-pre-wrap text-gray-700">
                        <span className="font-semibold text-gray-800">批改说明：</span>
                        {row.ai_feedback}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
