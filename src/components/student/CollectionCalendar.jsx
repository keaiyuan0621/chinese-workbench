import { useEffect, useState } from 'react'
import { calendarMonth, dateFromKey, dayKey, formatDay, shiftMonth } from '../../lib/collectionTime.js'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

export default function CollectionCalendar({ marked, selectedKey, onPick, onClose }) {
  const initial = selectedKey ? dateFromKey(selectedKey) : new Date()
  const [cursor, setCursor] = useState(() => new Date(initial.getFullYear(), initial.getMonth(), 1))
  const month = calendarMonth(cursor)
  const todayKey = dayKey(new Date())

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

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/30 p-4 pb-24 sm:items-center sm:pb-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="选择日期"
        className="w-full max-w-sm rounded-student bg-white p-4 shadow-xl ring-1 ring-gold"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <button type="button" className="rounded-full px-3 py-2 text-sm text-ink/70 hover:bg-paper" onClick={() => setCursor((value) => shiftMonth(value, -1))}>
            上个月
          </button>
          <p className="text-base font-semibold text-ink">{month.label}</p>
          <button type="button" className="rounded-full px-3 py-2 text-sm text-ink/70 hover:bg-paper" onClick={() => setCursor((value) => shiftMonth(value, 1))}>
            下个月
          </button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-ink/45">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {month.cells.map((cell) => {
            const hasItems = marked.has(cell.key)
            const selected = cell.key === selectedKey
            return (
              <button
                key={cell.key}
                type="button"
                aria-pressed={selected}
                aria-label={hasItems ? `${formatDay(dateFromKey(cell.key))}，这一天有记录` : formatDay(dateFromKey(cell.key))}
                onClick={() => onPick(cell.key)}
                className={`relative flex h-10 items-center justify-center rounded-full text-sm ${
                  selected
                    ? 'bg-peach font-semibold text-ink'
                    : cell.key === todayKey
                      ? 'ring-1 ring-gold text-ink'
                      : cell.inMonth
                        ? 'text-ink hover:bg-paper'
                        : 'text-ink/30 hover:bg-paper'
                }`}
              >
                {cell.label}
                {hasItems && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-coral-600" aria-hidden="true" />
                )}
              </button>
            )
          })}
        </div>
        <button type="button" className="mt-3 w-full rounded-full py-2 text-sm text-ink/60 hover:bg-paper" onClick={onClose}>
          关闭
        </button>
      </div>
    </div>
  )
}
