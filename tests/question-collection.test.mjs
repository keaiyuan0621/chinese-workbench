import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const book = readFileSync(new URL('../src/pages/student/WrongBook.jsx', import.meta.url), 'utf8')
const review = readFileSync(new URL('../src/components/student/SessionReview.jsx', import.meta.url), 'utf8')
const panel = readFileSync(new URL('../src/components/ai-tutors/AiTutorPanel.jsx', import.meta.url), 'utf8')
const calendar = readFileSync(new URL('../src/components/student/CollectionCalendar.jsx', import.meta.url), 'utf8')

test('题集不预拉整库题目和全部作答正文', () => {
  assert.doesNotMatch(book, /fetchQuestionMeta/)
  assert.doesNotMatch(book, /fetchStudentAnswerDetails/)
  assert.match(book, /fetchPracticeSessionRows/)
  assert.match(book, /fetchLatestAnswer/)
  assert.match(book, /controller\.abort/)
})

test('练习记录和错题分开，时间可以按日周月年收起', () => {
  assert.match(book, /练习记录/)
  assert.match(book, /错题/)
  assert.match(book, /选择日期/)
  assert.match(book, /未作答/)
  assert.match(book, /重练这一天的错题/)
  assert.match(book, /一键重练所有错题/)
  assert.match(book, /aria-expanded=\{open\}/)
  assert.match(calendar, /aria-label="选择日期"/)
  assert.match(review, /aria-expanded=\{open\}/)
  assert.match(review, /useState\(\(\) => new Set\(\)\)/)
  assert.doesNotMatch(review, /ai-tutors-gate/)
})

test('题集里的见微和知著只留形象，悬停用首页那句介绍', () => {
  assert.match(book, /<AiTutorPanel compact/)
  assert.match(review, /<AiTutorPanel\s+compact/)
  assert.match(panel, /ai-tutors-peek/)
  assert.match(panel, /item\.hello/)
  assert.doesNotMatch(panel.slice(panel.indexOf('ai-tutors-peeks'), panel.indexOf('ai-tutors-gates')), /item\.gate/)
})
