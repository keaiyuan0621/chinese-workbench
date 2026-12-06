import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import HomeTutorSentry from '../../components/ai-tutors/HomeTutorSentry.jsx'
import HomeTutorSheet from '../../components/ai-tutors/HomeTutorSheet.jsx'
import ComposeSheet from '../../components/student/ComposeSheet.jsx'
import { useKnowledgeTree } from '../../hooks/useKnowledgeTree.js'
import { isAiTutorsUiEnabled } from '../../lib/aiTutors.js'
import { CHAPTERS, QUICK_TEMPLATES } from '../../lib/constants.js'
import { buildHomeTutorTopic } from '../../lib/homeTutorTopic.js'

const CHAPTER_VERSE = {
  语音: { no: '第一章', epithet: '声韵之美', seal: '大音希声' },
  汉字: { no: '第二章', epithet: '字形之韵', seal: '见微知著' },
  词汇: { no: '第三章', epithet: '词义之丰', seal: '含英咀华' },
  语法: { no: '第四章', epithet: '结构之序', seal: '井然有序' },
  修辞: { no: '第五章', epithet: '表达之妙', seal: '妙笔生花' },
}

const FOCUS = 'chapter-focus'

const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

function chipCount(node, counts) {
  return counts[node.id] ?? 0
}

function sectionTotal(section, counts) {
  const own = chipCount(section, counts)
  const children = (section.children ?? []).reduce((sum, child) => sum + chipCount(child, counts), 0)
  return own + children
}

function chapterTotal(chapter, counts) {
  return (chapter.children ?? []).reduce((sum, section) => sum + sectionTotal(section, counts), 0)
}

function bankTotal(tree, counts) {
  return (tree ?? []).reduce((sum, chapter) => sum + chapterTotal(chapter, counts), 0)
}

function verseFor(chapter, index) {
  return (
    CHAPTER_VERSE[chapter.name] ?? {
      no: `第${CN[index] ?? index + 1}章`,
      epithet: '研习之美',
      seal: '温故知新',
    }
  )
}

function orderedChapters(tree) {
  return [...(tree ?? [])].sort((a, b) => {
    const ia = CHAPTERS.indexOf(a.name)
    const ib = CHAPTERS.indexOf(b.name)
    return (ia < 0 ? CHAPTERS.length : ia) - (ib < 0 ? CHAPTERS.length : ib)
  })
}

export default function StudentHome() {
  const { tree, counts, error, loading } = useKnowledgeTree()
  const [composePoint, setComposePoint] = useState(null)
  const [tutorRole, setTutorRole] = useState(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const chapters = useMemo(() => orderedChapters(tree), [tree])
  const ready = chapters.length > 0
  const selected = ready ? Math.min(activeIndex, chapters.length - 1) : 0
  const selectedChapter = ready ? chapters[selected] : null
  const tutorTopic = useMemo(
    () => buildHomeTutorTopic(selectedChapter, selectedChapter ? verseFor(selectedChapter, selected) : {}),
    [selectedChapter, selected],
  )
  const showTutors = isAiTutorsUiEnabled()

  function askTutor(role) {
    setComposePoint(null)
    setTutorRole(role)
  }

  function pickPoint(point) {
    setTutorRole(null)
    setComposePoint(point)
  }

  return (
    <div className="space-y-8">
      <header className="space-y-5">
        {showTutors ? (
          <div className="home-tutors-banner">
            <HomeTutorSentry role="jianwei" paused={Boolean(composePoint)} onAsk={askTutor} />
            <p
              className="book-title home-tutors-slogan text-balance text-center text-xl text-ink/70 md:text-2xl"
              style={{ letterSpacing: '0.22em', marginRight: '-0.22em' }}
            >
              见微知著，追寻现代汉语之美
            </p>
            <HomeTutorSentry role="zhizhu" paused={Boolean(composePoint)} onAsk={askTutor} />
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4 px-2">
            <span aria-hidden="true" className="h-px w-8 bg-ink/25 sm:w-14" />
            <p
              className="book-title text-balance text-center text-xl text-ink/70 md:text-2xl"
              style={{ letterSpacing: '0.22em', marginRight: '-0.22em' }}
            >
              见微知著，追寻现代汉语之美
            </p>
            <span aria-hidden="true" className="h-px w-8 bg-ink/25 sm:w-14" />
          </div>
        )}
      </header>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm tracking-[0.22em] text-ink/55">章节卷轴</p>
          <span className="text-sm text-ink/55">
            {loading ? '正在统计题量…' : tree ? `共 ${bankTotal(tree, counts)} 道题` : ''}
          </span>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-end gap-3">
          {QUICK_TEMPLATES.map((item) => (
            <Link
              key={item.id}
              to={`/student/practice?template=${item.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border-[0.5px] border-gold bg-white/80 px-4 py-2 text-base text-ink hover:bg-peach/40"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {ready && (
          <ChapterLibrary
            chapters={chapters}
            counts={counts}
            activeIndex={selected}
            onSelect={setActiveIndex}
            onPick={pickPoint}
          />
        )}

        {error && (
          <div className="mx-6 rounded-lg border-[0.5px] border-gold bg-white px-5 py-4 text-sm text-ink sm:mx-10">
            {error}
          </div>
        )}

        {loading && (
          <div className="library-shelf" aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="library-book animate-pulse">
                <span className="library-body">
                  <span className="library-cover bg-white/70" />
                </span>
              </div>
            ))}
          </div>
        )}

        {tree && tree.length === 0 && (
          <div className="mx-6 rounded-lg border-[0.5px] border-gold bg-white px-5 py-16 text-center text-sm text-ink/50 sm:mx-10">
            暂无知识点，请联系教师导入
          </div>
        )}

      </section>

      <AnimatePresence>
        {composePoint && (
          <ComposeSheet point={composePoint} onClose={() => setComposePoint(null)} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {tutorRole && (
          <HomeTutorSheet
            role={tutorRole}
            topic={tutorTopic}
            onRoleChange={setTutorRole}
            onClose={() => setTutorRole(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function ChapterLibrary({ chapters, counts, activeIndex, onSelect, onPick }) {
  const reduce = useReducedMotion()
  const chapter = chapters[activeIndex]

  function onKeyDown(event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const next =
      event.key === 'ArrowRight'
        ? (activeIndex + 1) % chapters.length
        : (activeIndex - 1 + chapters.length) % chapters.length
    onSelect(next)
    document.getElementById(`chapter-tab-${chapters[next].id}`)?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label="章节书架" className="library-shelf" onKeyDown={onKeyDown}>
        {chapters.map((item, index) => {
          const verse = verseFor(item, index)
          const current = index === activeIndex
          return (
            <button
              key={item.id}
              id={`chapter-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={current}
              aria-controls={`chapter-panel-${item.id}`}
              data-volume={index % 5}
              onMouseEnter={() => onSelect(index)}
              onFocus={() => onSelect(index)}
              onClick={() => onSelect(index)}
              className={`library-book ${FOCUS}`}
            >
              <span className="library-body">
                <span className="library-cover">
                  <span className="library-slip">
                    <span className="text-[0.7rem] tracking-[0.16em] text-ink/50">{verse.no}</span>
                    <span className="book-title library-spine">{item.name}</span>
                    <span className="text-xs tracking-[0.08em] text-ink/55">{chapterTotal(item, counts)} 题</span>
                  </span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="relative mt-6">
        <span className="scroll-roller scroll-roller-left" aria-hidden="true" />
        <motion.div
          key={chapter.id}
          id={`chapter-panel-${chapter.id}`}
          role="tabpanel"
          aria-labelledby={`chapter-tab-${chapter.id}`}
          initial={reduce ? false : { clipPath: 'inset(0 100% 0 0 round 0.5rem)' }}
          animate={{ clipPath: 'inset(0 0% 0 0 round 0.5rem)' }}
          transition={{ duration: reduce ? 0 : 0.62, ease: [0.22, 1, 0.36, 1] }}
        >
          <ChapterSheet chapter={chapter} counts={counts} index={activeIndex} onPick={onPick} />
        </motion.div>
        <motion.span
          key={`${chapter.id}-roller`}
          aria-hidden="true"
          className="scroll-roller"
          initial={reduce ? false : { left: '0.2rem' }}
          animate={{ left: 'calc(100% - 0.95rem)' }}
          transition={{ duration: reduce ? 0 : 0.62, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}

function Wash({ id, warm }) {
  const a = `${id}-a`
  const b = `${id}-b`
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={`wash-${a}`} cx={warm ? '18%' : '78%'} cy="32%" r="62%">
          <stop offset="0%" stopColor="#F4D0D7" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#F4D0D7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#F4D0D7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`wash-${b}`} cx={warm ? '84%' : '16%'} cy="78%" r="58%">
          <stop offset="0%" stopColor="#B2CDD7" stopOpacity="0.9" />
          <stop offset="68%" stopColor="#B2CDD7" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#B2CDD7" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#wash-${a})`} />
      <rect width="100%" height="100%" fill={`url(#wash-${b})`} />
    </svg>
  )
}

function ChapterSheetView({ chapter, counts, index, onPick }) {
  const reduce = useReducedMotion()
  const sheetRef = useRef(null)
  const inView = useInView(sheetRef, { amount: 0.4, once: false })
  const verse = verseFor(chapter, index)
  const total = chapterTotal(chapter, counts)
  const [openId, setOpenId] = useState(null)
  const anchorRef = useRef(null)
  const holdRef = useRef(0)
  const float = !reduce && inView

  useEffect(() => () => cancelAnimationFrame(holdRef.current), [])

  useLayoutEffect(() => {
    const anchor = anchorRef.current
    if (!anchor?.button?.isConnected) return
    cancelAnimationFrame(holdRef.current)
    function hold() {
      if (!anchor.button.isConnected) return
      const delta = anchor.button.getBoundingClientRect().top - anchor.top
      if (Math.abs(delta) > 0.5) window.scrollBy(0, delta)
      if (performance.now() - anchor.start < 560) holdRef.current = requestAnimationFrame(hold)
    }
    hold()
  }, [openId])

  function toggleSection(sectionId, button) {
    anchorRef.current = { top: button.getBoundingClientRect().top, button, start: performance.now() }
    setOpenId(sectionId === openId ? null : sectionId)
  }

  return (
    <article
      ref={sheetRef}
      data-chapter={chapter.name}
      className="relative w-full overflow-hidden rounded-lg border-[0.5px] border-gold bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-28px_50px_rgba(201,176,138,0.16)]"
    >
      <motion.div
        data-decor="wash"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        animate={float ? { y: [0, -3, 0] } : { y: 0 }}
        transition={float ? { duration: 7, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
      >
        <Wash id={chapter.id} warm={index % 2 === 0} />
      </motion.div>
      <div className="relative z-10 grid grid-cols-1 items-stretch gap-8 px-6 py-8 md:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)] md:gap-10 md:px-10 md:py-10">
        <div className="relative flex h-full flex-col">
          <div>
            <h3
              className="book-title relative text-ink"
              aria-label={`${verse.no} ${chapter.name}——${verse.epithet}`}
            >
              <span className="block text-base tracking-widest text-ink/55">{verse.no}</span>
              <span className="mt-3 block text-[2.5rem] leading-tight lg:text-[3rem] xl:text-[3.5rem]">{chapter.name}</span>
              <span className="mt-3 block text-base tracking-widest text-ink/60 lg:text-lg">——{verse.epithet}</span>
            </h3>
            <p className="mt-4 text-sm tracking-[0.12em] text-ink/55">{total} 题</p>
          </div>
          <p
            data-seal="true"
            className="book-title pointer-events-none mt-auto select-none whitespace-nowrap pt-10 text-[2.5rem] leading-none text-ink opacity-[0.04]"
          >
            {verse.seal}
          </p>
        </div>

        <div className="knowledge-pane min-w-0">
          {chapter.children.length === 0 ? (
            <p className="text-base text-ink/55">本章节暂无知识点</p>
          ) : (
            <ul className="knowledge-grid">
              {chapter.children.map((section) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  chapter={chapter.name}
                  counts={counts}
                  open={section.id === openId}
                  reduce={reduce}
                  onToggle={(button) => toggleSection(section.id, button)}
                  onPick={onPick}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  )
}

const ChapterSheet = memo(ChapterSheetView)

function SectionCard({ section, chapter, counts, open, reduce, onToggle, onPick }) {
  const total = sectionTotal(section, counts)
  return (
    <li data-level="2" data-open={open ? 'true' : 'false'}>
      <button
        type="button"
        aria-expanded={open}
        onClick={(event) => onToggle(event.currentTarget)}
        className={`flex w-full items-center justify-between gap-4 rounded-lg border px-5 py-4 text-left ${FOCUS} ${
          open
            ? 'border-ink bg-peach/80 text-ink'
            : 'border-gold bg-white text-ink hover:bg-peach/30'
        }`}
      >
        <span className="book-title min-w-0 text-lg leading-snug xl:text-xl">{section.name}</span>
        <span className="flex shrink-0 items-center gap-3 text-sm text-ink/60">
          {total} 题
          <Chevron open={open} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="px-2 pb-1 pt-3">
              <SectionChips section={section} chapter={chapter} counts={counts} onPick={onPick} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

function Chevron({ open }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}>
      <path
        d="M5 7.5 10 12.5 15 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SectionChips({ section, chapter, counts, onPick }) {
  const own = chipCount(section, counts)
  const nested = section.children ?? []
  if (nested.length === 0 && own === 0) {
    return <p className="text-sm text-ink/50">该模块下暂无三级知识点</p>
  }
  return (
    <ul className="flex flex-wrap gap-3">
      {own > 0 && (
        <li>
          <KnowledgeChip kp={section} chapter={chapter} counts={counts} onPick={onPick} label="综合练习" />
        </li>
      )}
      {nested.map((child) => (
        <li key={child.id}>
          <KnowledgeChip kp={child} chapter={chapter} counts={counts} onPick={onPick} />
        </li>
      ))}
    </ul>
  )
}

function KnowledgeChip({ kp, chapter, counts, onPick, label }) {
  const total = chipCount(kp, counts)
  const shown = label ?? kp.name
  const sheetName = label ? `${kp.name} · ${label}` : kp.name
  return (
    <button
      type="button"
      data-level="3"
      onClick={() => onPick({ id: kp.id, name: sheetName, total, chapter })}
      title={`组题「${sheetName}」· ${total} 题`}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border-[0.5px] border-gold bg-white/90 px-4 py-2 text-sm text-ink hover:bg-mountain/40 md:text-base ${FOCUS}`}
    >
      {shown}
      <span className="text-sm text-ink/55">{total}</span>
    </button>
  )
}
