import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const StudentChromeContext = createContext({
  focusLock: false,
  setFocusLock: () => {},
})

export function StudentChromeProvider({ children }) {
  const [focusLock, setFocusLock] = useState(false)
  const value = useMemo(() => ({ focusLock, setFocusLock }), [focusLock])
  return <StudentChromeContext.Provider value={value}>{children}</StudentChromeContext.Provider>
}

/** 组卷弹层等专注界面打开时，通知外壳暂时收起手机底栏。 */
export function useStudentFocusLock(locked) {
  const { setFocusLock } = useContext(StudentChromeContext)
  useEffect(() => {
    setFocusLock(Boolean(locked))
    return () => setFocusLock(false)
  }, [locked, setFocusLock])
}

export function useStudentFocusLockState() {
  return useContext(StudentChromeContext).focusLock
}
