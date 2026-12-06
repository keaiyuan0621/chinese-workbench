export const COLLECTION_GRAINS = [
  { id: 'day', label: '日' },
  { id: 'week', label: '周' },
  { id: 'month', label: '月' },
  { id: 'year', label: '年' },
]

export function dayKey(value) {
  const date = new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function dateFromKey(key) {
  const [year, month, day] = String(key).split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDay(value) {
  const date = new Date(value)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

export function formatMonthDay(value) {
  const date = new Date(value)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function formatClock(value) {
  const date = new Date(value)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function startOfWeek(value) {
  const date = new Date(value)
  const mondayOffset = (date.getDay() + 6) % 7
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - mondayOffset)
}

export function formatWeek(value) {
  const start = startOfWeek(value)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
  const sameYear = start.getFullYear() === end.getFullYear()
  if (sameYear) {
    return `${start.getMonth() + 1}月${start.getDate()}日–${end.getMonth() + 1}月${end.getDate()}日`
  }
  return `${start.getFullYear()}年${start.getMonth() + 1}月${start.getDate()}日–${end.getFullYear()}年${end.getMonth() + 1}月${end.getDate()}日`
}

export function formatMonth(value) {
  const date = new Date(value)
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}

export function formatYear(value) {
  return `${new Date(value).getFullYear()}年`
}

function grainOf(date, grain) {
  if (grain === 'week') {
    const start = startOfWeek(date)
    return { key: dayKey(start), label: formatWeek(start), sort: start.getTime() }
  }
  if (grain === 'month') {
    const start = new Date(date.getFullYear(), date.getMonth(), 1)
    return { key: dayKey(start).slice(0, 7), label: formatMonth(start), sort: start.getTime() }
  }
  if (grain === 'year') {
    const start = new Date(date.getFullYear(), 0, 1)
    return { key: String(date.getFullYear()), label: formatYear(start), sort: start.getTime() }
  }
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return { key: dayKey(start), label: formatDay(start), sort: start.getTime() }
}

export function groupByGrain(items, timeOf, grain) {
  const buckets = new Map()
  for (const item of items) {
    const when = new Date(timeOf(item))
    if (Number.isNaN(when.getTime())) continue
    const meta = grainOf(when, grain)
    const bucket = buckets.get(meta.key) ?? { ...meta, items: [] }
    bucket.items.push(item)
    buckets.set(meta.key, bucket)
  }
  return [...buckets.values()].sort((a, b) => b.sort - a.sort)
}

export function calendarMonth(anchor) {
  const year = anchor.getFullYear()
  const month = anchor.getMonth()
  const first = new Date(year, month, 1)
  const start = startOfWeek(first)
  const cells = []
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    cells.push({
      key: dayKey(date),
      label: String(date.getDate()),
      inMonth: date.getMonth() === month,
    })
  }
  return { label: `${year}年${month + 1}月`, cells }
}

export function shiftMonth(anchor, amount) {
  return new Date(anchor.getFullYear(), anchor.getMonth() + amount, 1)
}

export function sessionStatus(session) {
  if (session.wrong > 0) return 'wrong'
  if (session.perfect) return 'perfect'
  if (session.total > 0 && session.correct === 0 && session.wrong === 0 && !(session.answered > 0)) return 'blank'
  if (session.total > 0 && session.correct === 0 && session.wrong === 0) return 'pending'
  return null
}
