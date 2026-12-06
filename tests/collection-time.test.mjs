import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  calendarMonth,
  dayKey,
  formatWeek,
  groupByGrain,
  sessionStatus,
  startOfWeek,
} from '../src/lib/collectionTime.js'

test('一周从周一开始，周日归到上一周', () => {
  const sunday = new Date(2026, 11, 6)
  const monday = startOfWeek(sunday)
  assert.equal(dayKey(monday), '2026-11-30')
  assert.equal(formatWeek(sunday), '11月30日–12月6日')
  assert.equal(dayKey(startOfWeek(new Date(2026, 11, 7))), '2026-12-07')
})

test('日周月年只收有记录的时段', () => {
  const items = [
    { id: 'a', at: new Date(2026, 11, 6, 12, 4) },
    { id: 'b', at: new Date(2026, 11, 5, 16, 31) },
    { id: 'c', at: new Date(2026, 10, 2, 9, 0) },
  ]
  const timeOf = (item) => item.at
  assert.deepEqual(groupByGrain(items, timeOf, 'day').map((group) => group.items.length), [1, 1, 1])
  assert.equal(groupByGrain(items, timeOf, 'week').length, 2)
  assert.equal(groupByGrain(items, timeOf, 'month')[0].label, '2026年12月')
  assert.equal(groupByGrain(items, timeOf, 'month')[0].items.length, 2)
  const year = groupByGrain(items, timeOf, 'year')
  assert.equal(year.length, 1)
  assert.equal(year[0].label, '2026年')
  assert.equal(year[0].items.length, 3)
  assert.equal(groupByGrain(year[0].items, timeOf, 'month').length, 2)
})

test('月历从周一开始，空日子也在格子里', () => {
  const month = calendarMonth(new Date(2026, 11, 1))
  assert.equal(month.label, '2026年12月')
  assert.equal(month.cells[0].key, '2026-11-30')
  assert.equal(month.cells[0].inMonth, false)
  assert.equal(month.cells[1].key, '2026-12-01')
  assert.equal(month.cells[1].inMonth, true)
  assert.equal(month.cells.length, 42)
})

test('整套都没判分时标成未作答，有作答但未判则待批改', () => {
  assert.equal(sessionStatus({ total: 20, correct: 0, wrong: 0, answered: 0, perfect: false }), 'blank')
  assert.equal(sessionStatus({ total: 5, correct: 0, wrong: 4, answered: 4, perfect: false }), 'wrong')
  assert.equal(sessionStatus({ total: 2, correct: 2, wrong: 0, answered: 2, perfect: true }), 'perfect')
  assert.equal(sessionStatus({ total: 3, correct: 0, wrong: 0, answered: 1, perfect: false }), 'pending')
})
