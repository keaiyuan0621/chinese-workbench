import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildHomeTutorTopic } from '../src/lib/homeTutorTopic.js'

test('首页悬停招呼是短自我介绍，提问层职责文案仍保留', () => {
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/lib/aiTutors.js'), 'utf8')
  const sentry = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../src/components/ai-tutors/HomeTutorSentry.jsx'),
    'utf8',
  )
  assert.match(src, /hello: '你好呀，我是见微，带你看清细节'/)
  assert.match(src, /hello: '你好呀，我是知著，引你找到思路'/)
  assert.match(src, /sentryHint: '讲清细节'/)
  assert.match(src, /sentryHint: '带你想一步'/)
  assert.match(sentry, /item\.hello/)
  assert.doesNotMatch(sentry, /sentryHint/)
  assert.doesNotMatch(sentry, /home-tutors-sentry-hint/)
})

test('首页提问带上当前章名和二级知识点，未知章名回退到课程总览', () => {
  const topic = buildHomeTutorTopic(
    {
      name: '汉字',
      children: [{ name: '形声' }, { name: '会意' }, { name: '' }],
    },
    { no: '第二章', epithet: '字形之韵' },
  )
  assert.deepEqual(topic, {
    chapter: '汉字',
    chapterNo: '第二章',
    epithet: '字形之韵',
    points: ['形声', '会意'],
  })

  assert.deepEqual(buildHomeTutorTopic(null), {
    chapter: '现代汉语',
    chapterNo: '',
    epithet: '',
    points: [],
  })

  assert.equal(buildHomeTutorTopic({ name: '微积分', children: [{ name: '极限' }] }).chapter, '现代汉语')
  assert.equal(buildHomeTutorTopic({ name: '汉字', children: Array.from({ length: 30 }, (_, i) => ({ name: `点${i}` })) }).points.length, 20)
})
