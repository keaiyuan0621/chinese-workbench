import { CHAPTERS } from './constants.js'

export function pointChapterMap(tree) {
  const map = {}
  function walk(node, chapter) {
    if (!node?.id) return
    const next = CHAPTERS.includes(node.name) ? node.name : chapter
    if (next) map[node.id] = next
    for (const child of node.children ?? []) walk(child, next)
  }
  for (const root of tree ?? []) walk(root, '')
  return map
}

export function chaptersOfPoints(ids, chapterOf) {
  const found = new Set()
  for (const id of ids ?? []) {
    const name = chapterOf?.[id]
    if (CHAPTERS.includes(name)) found.add(name)
  }
  return CHAPTERS.filter((name) => found.has(name))
}

function formatSelected(names) {
  const ordered = CHAPTERS.filter((name) => names.includes(name))
  if (ordered.length === 0 || ordered.length === CHAPTERS.length) return '综合练习'
  return ordered.join(' · ')
}

export function practiceTitle(config = {}, { chapterOf = {}, questionChapters = [] } = {}) {
  if (config.source === 'wrong_book') return '错题重练'
  if (config.source === 'template') return '综合练习'
  if (Array.isArray(config.chapters)) return formatSelected(config.chapters)
  const hasPoints = Array.isArray(config.knowledge_points) || Boolean(config.knowledge_point_id)
  if (hasPoints) {
    const ids = [
      ...(Array.isArray(config.knowledge_points) ? config.knowledge_points : []),
      ...(config.knowledge_point_id ? [config.knowledge_point_id] : []),
    ]
    return formatSelected(chaptersOfPoints(ids, chapterOf))
  }
  const fromQuestions = CHAPTERS.filter((name) => questionChapters.includes(name))
  if (fromQuestions.length === 1) return fromQuestions[0]
  return '综合练习'
}

export function sessionNeedsQuestionChapters(config = {}) {
  if (config.source === 'wrong_book' || config.source === 'template') return false
  if (Array.isArray(config.chapters)) return false
  if (Array.isArray(config.knowledge_points) || config.knowledge_point_id) return false
  return true
}

export function questionChapterName(question, chapterOf) {
  const id = question?.knowledge_point_id || question?.knowledge_point?.id
  const name = chapterOf?.[id]
  return CHAPTERS.includes(name) ? name : ''
}
