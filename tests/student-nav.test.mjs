import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Outlet, Route, Routes, useMatch } from 'react-router-dom'
import {
  clearPracticeDraft,
  loadPracticeDraft,
  savePracticeDraft,
  syncPracticeDraftOwner,
} from '../src/lib/practiceDraft.js'
import {
  activeStudentNav,
  isStudentPracticeSessionPath,
  practiceSessionPath,
  shouldHideStudentTabBar,
  studentPracticeSessionMatchOptions,
  STUDENT_NAV,
  STUDENT_PRACTICE_SESSION_PATH,
  STUDENT_PRACTICE_SESSION_PATTERN,
} from '../src/lib/studentNav.js'

test('学生一级导航是固定四栏，不含第五个我的或首页', () => {
  assert.deepEqual(
    STUDENT_NAV.map((item) => item.label),
    ['知识闯关', '自由组卷', '我的题集', '资料宝库'],
  )
  assert.equal(STUDENT_NAV[0].to, '/student')
  assert.equal(STUDENT_NAV[0].end, true)
  assert.equal(STUDENT_PRACTICE_SESSION_PATH, 'practice/session/:id')
  assert.equal(STUDENT_PRACTICE_SESSION_PATTERN, '/student/practice/session/:id')
})

test('答题会话和组卷弹层期间隐藏手机底栏，四个一级页显示', () => {
  assert.equal(shouldHideStudentTabBar({ pathname: '/student' }), false)
  assert.equal(shouldHideStudentTabBar({ pathname: '/student/practice' }), false)
  assert.equal(shouldHideStudentTabBar({ pathname: '/student/wrong-book' }), false)
  assert.equal(shouldHideStudentTabBar({ pathname: '/student/materials' }), false)
  assert.equal(shouldHideStudentTabBar({ pathname: '/student/practice/session/abc' }), true)
  assert.equal(shouldHideStudentTabBar({ pathname: '/student', focusLock: true }), true)
  assert.equal(shouldHideStudentTabBar({ pathname: '/student/practice', focusLock: true }), true)
  assert.equal(shouldHideStudentTabBar({ sessionMatch: true }), true)
  assert.equal(shouldHideStudentTabBar({ sessionMatch: false, focusLock: false }), false)
})

test('会话路径大小写、尾斜杠和编码都能识别为答题页', () => {
  assert.equal(isStudentPracticeSessionPath('/student/practice/session/abc'), true)
  assert.equal(isStudentPracticeSessionPath('/student/practice/SESSION/abc'), true)
  assert.equal(isStudentPracticeSessionPath('/student/practice/session/abc/'), true)
  assert.equal(isStudentPracticeSessionPath('/student/practice/SESSION/abc/'), true)
  assert.equal(isStudentPracticeSessionPath('/student/pr%61ctice/session/a'), true)
  assert.equal(isStudentPracticeSessionPath('/student/practice'), false)
  assert.equal(isStudentPracticeSessionPath('/student/practice/session'), false)
})

function SessionBarProbe() {
  const sessionMatch = useMatch(studentPracticeSessionMatchOptions())
  const hide = shouldHideStudentTabBar({ sessionMatch, focusLock: false })
  return createElement('div', null, hide ? 'hide' : 'show', createElement(Outlet))
}

function sessionBarApp() {
  return createElement(
    Routes,
    null,
    createElement(
      Route,
      { path: '/student', element: createElement(SessionBarProbe) },
      createElement(Route, { index: true, element: createElement('span') }),
      createElement(Route, { path: 'practice', element: createElement('span') }),
      createElement(Route, { path: STUDENT_PRACTICE_SESSION_PATH, element: createElement('span') }),
    ),
  )
}

function renderSessionBar(path, basename) {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { basename, initialEntries: [path] }, sessionBarApp()),
  )
}

test('从题集打开的练习点亮我的题集，不能因为地址前缀点亮自由组卷', () => {
  const review = practiceSessionPath('abc', { review: true, from: 'history' })
  assert.equal(review, '/student/practice/session/abc?review=1&from=wrong-book')
  assert.equal(activeStudentNav('/student/practice/session/abc', '?review=1&from=wrong-book'), '/student/wrong-book')
  assert.equal(
    activeStudentNav('/student/practice/session/abc', '', { from: 'history' }),
    '/student/wrong-book',
  )
  assert.equal(activeStudentNav('/student/practice/session/abc', '?from=practice'), '/student/practice')
  assert.equal(activeStudentNav('/student/practice/session/abc', '?from=home'), '/student')
  assert.equal(activeStudentNav('/student/practice/session/abc'), '')
  assert.equal(activeStudentNav('/student/practice'), '/student/practice')
  assert.equal(activeStudentNav('/student/wrong-book'), '/student/wrong-book')
})

test('底栏显隐跟路由实际匹配走，覆盖大小写、尾斜杠、编码和 basename', () => {
  assert.match(renderSessionBar('/student'), />show</)
  assert.match(renderSessionBar('/student/practice'), />show</)
  assert.match(renderSessionBar('/student/practice/session/abc'), />hide</)
  assert.match(renderSessionBar('/student/practice/SESSION/abc'), />hide</)
  assert.match(renderSessionBar('/student/practice/session/abc/'), />hide</)
  assert.match(renderSessionBar('/student/pr%61ctice/session/a'), />hide</)
  assert.match(renderSessionBar('/app/student/practice/session/abc', '/app'), />hide</)
  assert.match(renderSessionBar('/app/student/practice', '/app'), />show</)
})

function memoryStore(start = {}) {
  const data = { ...start }
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
    },
    setItem(key, value) {
      data[key] = String(value)
    },
    removeItem(key) {
      delete data[key]
    },
  }
}

const draftA = {
  tab: '语法',
  picked: ['kp-a'],
  types: ['单选'],
  difficulties: ['mid'],
  count: 10,
  advanced: true,
}

const draftB = {
  tab: '汉字',
  picked: ['kp-b'],
  types: [],
  difficulties: [],
  count: 5,
  advanced: false,
}

test('自由组卷草稿写入后可以读回已选知识点和筛选', () => {
  const store = memoryStore()
  const saved = savePracticeDraft('student-a', draftA, store)
  assert.equal(saved, true)
  assert.deepEqual(loadPracticeDraft('student-a', store), draftA)
})

test('自由组卷草稿损坏或缺失时不会打断页面', () => {
  assert.equal(loadPracticeDraft('student-a', memoryStore()), null)
  assert.equal(
    loadPracticeDraft('student-a', memoryStore({ 'zhiweizhui.practice-draft.v1:student-a': '{not json' })),
    null,
  )
  const store = memoryStore()
  savePracticeDraft('student-a', draftB, store)
  clearPracticeDraft('student-a', store)
  assert.equal(loadPracticeDraft('student-a', store), null)
})

test('组卷草稿按用户隔离，未拿到 id 时不读不写，旧无用户键停读且不删', () => {
  const store = memoryStore({
    'zhiweizhui.practice-draft.v1': JSON.stringify(draftA),
  })
  assert.equal(savePracticeDraft(undefined, draftA, store), false)
  assert.equal(savePracticeDraft('', draftA, store), false)
  assert.equal(loadPracticeDraft(undefined, store), null)
  assert.equal(loadPracticeDraft('student-a', store), null)
  assert.ok(store.getItem('zhiweizhui.practice-draft.v1'))

  savePracticeDraft('student-a', draftA, store)
  assert.equal(loadPracticeDraft('student-b', store), null)
  assert.deepEqual(loadPracticeDraft('student-a', store), draftA)
})

test('同一标签页 A 退出后 B 读不到 A 的筛选，同账号刷新仍能恢复', () => {
  const store = memoryStore()
  savePracticeDraft('student-a', draftA, store)

  syncPracticeDraftOwner('student-a', null, store)
  assert.equal(loadPracticeDraft('student-a', store), null)
  assert.equal(loadPracticeDraft('student-b', store), null)

  savePracticeDraft('student-a', draftA, store)
  syncPracticeDraftOwner('student-a', 'student-a', store)
  assert.deepEqual(loadPracticeDraft('student-a', store), draftA)
})

test('会话失效后直接换号时 B 的界面状态和存储都没有 A 的筛选', () => {
  const store = memoryStore()
  savePracticeDraft('student-a', draftA, store)
  savePracticeDraft('student-b', draftB, store)

  syncPracticeDraftOwner('student-a', null, store)
  syncPracticeDraftOwner(null, 'student-b', store)

  assert.equal(loadPracticeDraft('student-a', store), null)
  assert.deepEqual(loadPracticeDraft('student-b', store), draftB)

  const remountedB = loadPracticeDraft('student-b', store)
  assert.equal(remountedB.picked.includes('kp-a'), false)
  assert.deepEqual(remountedB.picked, ['kp-b'])
})
