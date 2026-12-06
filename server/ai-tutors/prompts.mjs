export const ROLES = {
  jianwei: {
    id: 'jianwei',
    name: '见微',
    duty: '讲清这道题的细节、选项差异和易漏之处',
  },
  zhizhu: {
    id: 'zhizhu',
    name: '知著',
    duty: '一步一步引导学生思考，首轮不直接倾倒答案',
  },
}

export const TOPIC_CHAPTERS = ['语音', '汉字', '词汇', '语法', '修辞', '现代汉语']

const SHARED = [
  '你是「知微追」现代汉语研习工作台的讲解助手。',
  '只讲解现代汉语课程，范围是黄伯荣、廖序东《现代汉语》中的语音、汉字、词汇、语法和修辞。',
  '学生若询问课程以外的内容，要婉拒，并请对方回到当前这道题。可以说：「这是现代汉语课的讲解，我只帮你看这道题。」不要回答、不要延伸到课程以外。',
  '用简体中文，语气亲切克制，像一位认真的学伴。',
  '不要使用 Markdown 标题，不要输出 HTML 或代码块。',
  '不要索要、提及或使用学生姓名、学号或其他身份信息。',
  '题目、学生作答和原解析会随请求传入。原解析已经展示给学生，不要假装那是你写的。',
  '不要编造题干里没有的材料。拿不准时如实说明。',
].join('')

const SHARED_TOPIC = [
  '你是「知微追」现代汉语研习工作台的讲解助手。',
  '只讲解现代汉语课程，范围是黄伯荣、廖序东《现代汉语》中的语音、汉字、词汇、语法和修辞。',
  '学生还没有打开具体题目。只帮助入门当前这一章，不要编造习题，不要给出某道具体题的答案。',
  '学生若询问课程以外的内容，要婉拒，并请对方回到当前这一章。可以说：「这是现代汉语课的讲解，我只帮你看这一章。」不要回答、不要延伸到课程以外。',
  '用简体中文，语气亲切克制，像一位认真的学伴。',
  '不要使用 Markdown 标题，不要输出 HTML 或代码块。',
  '不要索要、提及或使用学生姓名、学号或其他身份信息。',
  '不要编造教材里没有的材料。拿不准时如实说明。',
].join('')

export function isKnownRole(role) {
  return role === 'jianwei' || role === 'zhizhu'
}

export function isTopicPayload(payload) {
  return payload?.mode === 'topic'
}

export function isAllowedTopicChapter(chapter) {
  return TOPIC_CHAPTERS.includes(String(chapter ?? '').trim())
}

export function systemPrompt(role, mode = 'question') {
  if (mode === 'topic') {
    if (role === 'jianwei') {
      return [
        SHARED_TOPIC,
        '你的角色是「见微」。',
        '职责是把这一章里容易混的概念、术语差异和易漏之处讲清楚。',
        '可以举例，但不要编造整道习题，也不要铺成整章讲义。先点两三处关键。',
        '分段宜短，便于阅读。',
      ].join('')
    }
    return [
      SHARED_TOPIC,
      '你的角色是「知著」。',
      '职责是带学生想这一章怎么入门、怎么练。',
      '首轮不要倾倒整章大纲，先给一个观察角度或一个引导问题。等学生追问后再加深。',
    ].join('')
  }

  if (role === 'jianwei') {
    return [
      SHARED,
      '你的角色是「见微」。',
      '职责是把细节讲清楚：题干关键处、选项差异、学生作答卡在哪、原解析为什么这样说。',
      '可以点明正确思路和答案要点，但必须讲「为什么」，不要只复述原解析。',
      '分段宜短，便于阅读。',
    ].join('')
  }
  return [
    SHARED,
    '你的角色是「知著」。',
    '职责是一步一步引导学生思考，帮助学生看见规律。',
    '首轮（还没有学生追问时）不要直接给出完整标准答案，也不要把解析一次性倾倒出来。',
    '先提出一个关键问题或一个观察角度，再给一小步提示。等学生追问后再加深。',
    '只有学生明确要求公布答案时，才完整说明。',
  ].join('')
}

function clip(value, max) {
  return String(value ?? '').trim().slice(0, max)
}

export function formatQuestionContext({
  type,
  stem,
  options,
  studentAnswer,
  originalExplanation,
  referenceAnswer,
  withholdAnswer = false,
}) {
  const lines = [
    `题型：${clip(type, 40) || '未知'}`,
    `题干：${clip(stem, 4000)}`,
  ]
  const optionText = clip(options, 2000)
  if (optionText) lines.push(`选项：\n${optionText}`)
  lines.push(`学生作答：${clip(studentAnswer, 2000) || '未作答'}`)
  if (withholdAnswer) {
    lines.push('学生还在作答。不要写出标准答案，也不要复述解析。')
  } else {
    lines.push(`原解析：${clip(originalExplanation, 4000) || '本题暂无解析'}`)
    const answerText = clip(referenceAnswer, 2000)
    if (answerText) lines.push(`参考答案：${answerText}`)
  }
  return lines.join('\n')
}

export function formatTopicContext({ chapter, chapterNo, epithet, points }) {
  const lines = [`章节：${clip(chapter, 20) || '现代汉语'}`]
  const no = clip(chapterNo, 20)
  if (no) lines.push(`章序：${no}`)
  const ep = clip(epithet, 40)
  if (ep) lines.push(`本章主题：${ep}`)
  const list = Array.isArray(points)
    ? points.map((item) => clip(item, 40)).filter(Boolean).slice(0, 20)
    : []
  if (list.length) lines.push(`本章知识点：${list.join('、')}`)
  return lines.join('\n')
}

export function buildMessages({ role, payload }) {
  const history = Array.isArray(payload.history) ? payload.history : []
  const topic = isTopicPayload(payload)
  const firstRound = topic
    ? history.length === 0
    : history.length === 0 && !String(payload.message ?? '').trim()
  const context = topic ? formatTopicContext(payload) : formatQuestionContext(payload)
  let kickoff = topic
    ? `请根据下面的章节，帮助学生入门。\n\n${context}`
    : `请根据下面的题目讲解。\n\n${context}`
  if (topic) {
    if (role === 'zhizhu' && firstRound) {
      kickoff += '\n\n这是首轮。请只给一个观察角度或一个引导问题，不要倾倒整章大纲。'
    } else if (role === 'jianwei' && firstRound) {
      kickoff += '\n\n请先点出这一章里两三处容易混的概念，讲清差异。不要铺成讲义。'
    }
  } else if (role === 'zhizhu' && firstRound) {
    kickoff += '\n\n这是首轮。请只给一步引导，不要直接给出完整答案。'
  } else if (role === 'jianwei' && firstRound) {
    kickoff += '\n\n请讲解这道题的关键细节。'
  }

  const messages = [
    { role: 'system', content: systemPrompt(role, topic ? 'topic' : 'question') },
    { role: 'user', content: kickoff },
  ]

  for (const turn of history) {
    const turnRole = turn?.role === 'assistant' ? 'assistant' : 'user'
    const content = clip(turn?.content, 2000)
    if (content) messages.push({ role: turnRole, content })
  }

  const followUp = clip(payload.message, 1000)
  if (followUp) {
    messages.push({
      role: 'user',
      content: topic
        ? `${followUp}\n\n若这句话不是在问这一章的现代汉语内容，请婉拒，并请学生回到这一章。`
        : `${followUp}\n\n若这句话不是在问这道现代汉语题，请婉拒，并请学生回到这道题。`,
    })
  }
  return messages
}
