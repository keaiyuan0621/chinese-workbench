import { matchPath } from 'react-router-dom'

/** 学生端一级栏目。桌面走顶栏，手机走底栏。 */
export const STUDENT_NAV = [
  { to: '/student', label: '知识闯关', end: true },
  { to: '/student/practice', label: '自由组卷' },
  { to: '/student/wrong-book', label: '我的题集' },
  { to: '/student/materials', label: '资料宝库' },
]

/** 相对 /student 的会话路由，与 App.jsx 共用，避免两处各写一份。 */
export const STUDENT_PRACTICE_SESSION_PATH = 'practice/session/:id'
export const STUDENT_PRACTICE_SESSION_PATTERN = `/student/${STUDENT_PRACTICE_SESSION_PATH}`

export function studentPracticeSessionMatchOptions() {
  return { path: STUDENT_PRACTICE_SESSION_PATTERN, end: true }
}

function decodePathname(pathname) {
  if (typeof pathname !== 'string' || pathname.length === 0) return ''
  try {
    return decodeURIComponent(pathname)
  } catch {
    return pathname
  }
}

export function normalizeSessionFrom(from) {
  const value = String(from ?? '')
  if (value === 'history' || value === 'wrong-book' || value === '/student/wrong-book') return 'wrong-book'
  if (value === 'home' || value === '/student') return 'home'
  if (value === 'practice' || value === '/student/practice') return 'practice'
  return ''
}

export function sessionOrigin(search = '', state = null) {
  const raw = typeof search === 'string' ? search : ''
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw)
  return normalizeSessionFrom(params.get('from') || state?.from || '')
}

export function practiceSessionPath(id, { review = false, from = '' } = {}) {
  const params = new URLSearchParams()
  if (review) params.set('review', '1')
  const token = normalizeSessionFrom(from)
  if (token) params.set('from', token)
  const query = params.toString()
  return `/student/practice/session/${id}${query ? `?${query}` : ''}`
}

/** 练习地址以 /student/practice 开头，不能因此把自由组卷点亮。 */
export function activeStudentNav(pathname, search = '', state = null) {
  const path = decodePathname(pathname).replace(/\/+$/, '') || '/'
  if (isStudentPracticeSessionPath(path)) {
    const from = sessionOrigin(search, state)
    if (from === 'wrong-book') return '/student/wrong-book'
    if (from === 'home') return '/student'
    if (from === 'practice') return '/student/practice'
    return ''
  }
  if (path === '/student') return '/student'
  if (path.startsWith('/student/wrong-book')) return '/student/wrong-book'
  if (path.startsWith('/student/materials')) return '/student/materials'
  if (path === '/student/practice') return '/student/practice'
  return ''
}

export function isStudentPracticeSessionPath(pathname) {
  const decoded = decodePathname(pathname)
  if (!decoded) return false
  return Boolean(matchPath(studentPracticeSessionMatchOptions(), decoded))
}

/** 答题、回顾、结果，以及组卷弹层期间，底栏让给当前任务按钮。 */
export function shouldHideStudentTabBar({ sessionMatch = false, pathname, focusLock = false } = {}) {
  return Boolean(focusLock) || Boolean(sessionMatch) || isStudentPracticeSessionPath(pathname)
}
