import { Link, Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context.js'
import {
  activeStudentNav,
  shouldHideStudentTabBar,
  studentPracticeSessionMatchOptions,
  STUDENT_NAV,
} from '../../lib/studentNav.js'
import InkSeal from './InkSeal.jsx'
import { StudentChromeProvider, useStudentFocusLockState } from './studentChrome.jsx'

const NAV_ICONS = {
  '/student': FlagIcon,
  '/student/practice': LayersIcon,
  '/student/wrong-book': BookmarkIcon,
  '/student/materials': ArchiveIcon,
}

/** 学生端外壳 */
export default function StudentLayout() {
  return (
    <StudentChromeProvider>
      <StudentShell />
    </StudentChromeProvider>
  )
}

function StudentShell() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const sessionMatch = useMatch(studentPracticeSessionMatchOptions())
  const focusLock = useStudentFocusLockState()
  const hideMobileNav = shouldHideStudentTabBar({ sessionMatch, focusLock })
  const activeNav = activeStudentNav(location.pathname, location.search, location.state)

  async function handleSignOut() {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <div
      className={`min-h-screen overflow-x-hidden bg-paper font-ui text-ink ${
        hideMobileNav ? '' : 'max-lg:pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
      }`}
    >
      <header className="sticky top-0 z-20 border-b border-gold/70 bg-white/80 backdrop-blur">
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 md:px-10 lg:gap-x-6 lg:px-10 lg:py-4 xl:px-12">
          <div className="flex min-w-0 items-center gap-3">
            <InkSeal className="h-12 w-14 shrink-0" />
            <span className="book-title shrink-0 text-2xl text-ink xl:text-[1.75rem]">知微追</span>
            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-gold xl:block" />
            <span className="hidden min-w-0 truncate text-sm tracking-[0.2em] text-ink/55 xl:inline">
              现代汉语研习工作台
            </span>
          </div>

          <nav
            aria-label="学生导航"
            className="student-nav hidden min-w-0 flex-1 justify-center gap-3 lg:flex"
          >
            {STUDENT_NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                aria-current={activeNav === n.to ? 'page' : undefined}
                className={`book-title inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg px-3 py-3 text-base transition-colors xl:px-5 xl:text-lg ${
                  activeNav === n.to ? 'bg-peach text-ink' : 'text-ink/70 hover:bg-peach/50'
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <UserBar profile={profile} onSignOut={handleSignOut} />
        </div>
      </header>

      <main className="w-full px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:py-8 xl:px-12">
        <Outlet />
      </main>

      {!hideMobileNav && (
        <nav
          aria-label="学生栏目"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-gold/70 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          {STUDENT_NAV.map((n) => {
            const Icon = NAV_ICONS[n.to]
            return (
              <Link
                key={n.to}
                to={n.to}
                replace
                aria-current={activeNav === n.to ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-2 text-center transition-colors ${
                  activeNav === n.to ? 'bg-peach text-ink' : 'text-ink/55'
                }`}
              >
                {Icon ? <Icon /> : null}
                <span className="whitespace-nowrap text-xs leading-tight">{n.label}</span>
              </Link>
            )
          })}
        </nav>
      )}
    </div>
  )
}

function UserBar({ profile, onSignOut }) {
  const name = profile?.display_name ?? '同学'
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      <span className="min-w-0 max-w-[10rem] truncate px-2 py-2 text-base text-ink/75">{name}</span>
      <button
        type="button"
        onClick={onSignOut}
        className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-4 py-2 text-base text-ink/70 transition-colors hover:bg-peach/50"
      >
        退出
      </button>
    </div>
  )
}

function FlagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 21V4m0 0h8.5l-1.2 3.2L18 10.5H6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function LayersIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m4 8 8-4 8 4-8 4-8-4Z" strokeLinejoin="round" />
      <path d="m4 12 8 4 8-4M4 16l8 4 8-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function BookmarkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 4h10v16l-5-3.2L7 20V4Z" strokeLinejoin="round" />
    </svg>
  )
}

function ArchiveIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 8h16v11H4V8Zm-1-4h18v4H3V4Zm6 8h6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
