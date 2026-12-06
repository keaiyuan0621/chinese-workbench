import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const practice = readFileSync(join(root, 'src/pages/student/StudentPractice.jsx'), 'utf8')
const theme = readFileSync(join(root, 'src/index.css'), 'utf8')

function extract(src, start, end) {
  const from = src.indexOf(start)
  const to = src.indexOf(end, from)
  assert.ok(from >= 0, `missing ${start}`)
  assert.ok(to > from, `missing ${end}`)
  return src.slice(from, to)
}

test('章节 Tab 选中是实心深紫白字，未选中浅底细圈，焦点描边独立', () => {
  const tabBlock = extract(practice, 'role="tab"', '{name}')
  assert.match(tabBlock, /bg-lavender-700 text-white ring-1 ring-lavender-700/)
  assert.match(tabBlock, /bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50/)
  assert.match(tabBlock, /focus-visible:outline-2/)
  assert.match(tabBlock, /focus-visible:outline-offset-2/)
  assert.match(tabBlock, /focus-visible:outline-ink/)
  assert.match(tabBlock, /font-semibold/)
  assert.match(tabBlock, /motion-reduce:transition-none/)
  assert.doesNotMatch(tabBlock, /font-medium/)
  assert.doesNotMatch(tabBlock, /bg-coral-100/)
  assert.doesNotMatch(tabBlock, /text-coral-600/)
  assert.doesNotMatch(tabBlock, /hover:bg-lavender/)
  assert.doesNotMatch(tabBlock, /transform/)
  assert.doesNotMatch(tabBlock, /scale-/)
})

test('提问层同族紫的更深一档白字对比度达到 4.5:1', () => {
  const match = theme.match(/--color-lavender-700:\s*(#[0-9a-fA-F]{6})/)
  assert.ok(match, 'missing lavender-700')
  assert.equal(match[1].toLowerCase(), '#7256cf')
  assert.ok(contrast(match[1], '#ffffff') >= 4.5)
})

test('本轮不改知识点胶囊和题型难度选中', () => {
  assert.match(
    practice,
    /语音: 'bg-coral-100 text-coral-600 ring-coral-300'/,
  )
  assert.match(
    practice,
    /修辞: 'bg-sky-100 text-sky-700 ring-sky-200'/,
  )
  assert.match(
    practice,
    /\? 'bg-lavender-100 text-lavender-600 ring-lavender-300'/,
  )
  assert.match(
    practice,
    /: 'bg-white text-gray-600 ring-lavender-100 hover:bg-lavender-50'/,
  )
})

function relativeLuminance(hex) {
  const n = hex.replace('#', '')
  const rgb = [0, 1, 2].map((i) => parseInt(n.slice(i * 2, i * 2 + 2), 16) / 255)
  const linear = rgb.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function contrast(a, b) {
  const first = relativeLuminance(a)
  const second = relativeLuminance(b)
  const [hi, lo] = first > second ? [first, second] : [second, first]
  return (hi + 0.05) / (lo + 0.05)
}
