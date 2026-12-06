import assert from 'node:assert/strict'
import { test } from 'node:test'
import { practiceTitle, questionChapterName, sessionNeedsQuestionChapters } from '../src/lib/practiceTitle.js'

const chapterOf = { a: '语法', b: '语音', c: '修辞', d: '汉字', e: '词汇' }

test('练习名称用学生选的章节，时刻不参与命名', () => {
  assert.equal(practiceTitle({ source: 'wrong_book' }), '错题重练')
  assert.equal(practiceTitle({ source: 'template', chapters: [] }), '综合练习')
  assert.equal(practiceTitle({ chapters: ['语法'] }), '语法')
  assert.equal(practiceTitle({ chapters: ['修辞', '语音'] }), '语音 · 修辞')
  assert.equal(practiceTitle({ chapters: ['语音', '汉字', '词汇', '语法', '修辞'] }), '综合练习')
  assert.equal(practiceTitle({ chapters: [] }), '综合练习')
  assert.equal(
    practiceTitle({ knowledge_points: ['b', 'a'] }, { chapterOf }),
    '语音 · 语法',
  )
  assert.equal(
    practiceTitle({ knowledge_point_id: 'd' }, { chapterOf }),
    '汉字',
  )
})

test('已经记下章节的练习不再去扫整库', () => {
  assert.equal(sessionNeedsQuestionChapters({ source: 'template' }), false)
  assert.equal(sessionNeedsQuestionChapters({ source: 'wrong_book' }), false)
  assert.equal(sessionNeedsQuestionChapters({ chapters: ['语法'] }), false)
  assert.equal(sessionNeedsQuestionChapters({ knowledge_points: ['kp'] }), false)
  assert.equal(sessionNeedsQuestionChapters({}), true)
})

test('旧练习没有章节记录时，题目同属一章才用这章的名字', () => {
  assert.equal(practiceTitle({}, { questionChapters: ['语法', '语法'] }), '语法')
  assert.equal(practiceTitle({}, { questionChapters: ['语法', '语音'] }), '综合练习')
  assert.equal(questionChapterName({ knowledge_point_id: 'a' }, chapterOf), '语法')
  assert.equal(questionChapterName({ knowledge_point_id: 'missing' }, chapterOf), '')
})
