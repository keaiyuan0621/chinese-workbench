const ALLOWED = new Set(['语音', '汉字', '词汇', '语法', '修辞'])

export function buildHomeTutorTopic(chapter, verse = {}) {
  if (!chapter?.name) {
    return { chapter: '现代汉语', chapterNo: '', epithet: '', points: [] }
  }
  const points = (chapter.children ?? [])
    .map((item) => String(item?.name ?? '').trim())
    .filter(Boolean)
    .slice(0, 20)
  return {
    chapter: ALLOWED.has(chapter.name) ? chapter.name : '现代汉语',
    chapterNo: String(verse.no ?? '').trim().slice(0, 20),
    epithet: String(verse.epithet ?? '').trim().slice(0, 40),
    points,
  }
}
