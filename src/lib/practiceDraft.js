const STORAGE_PREFIX = 'zhiweizhui.practice-draft.v1'
const COUNTS = [5, 10, 20]

function asStringArray(value) {
  if (!Array.isArray(value)) return []
  return value.filter((item) => typeof item === 'string' && item.length > 0)
}

function storageOf(storage) {
  if (storage) return storage
  try {
    return globalThis.sessionStorage
  } catch {
    return null
  }
}

function ownerId(userId) {
  return typeof userId === 'string' && userId.length > 0 ? userId : null
}

/** 组卷草稿按登录用户隔离。旧的无用户键既不读也不删。 */
export function practiceDraftStorageKey(userId) {
  const id = ownerId(userId)
  return id ? `${STORAGE_PREFIX}:${id}` : null
}

/** 自由组卷草稿：切走栏目再回来时保留已选。 */
export function loadPracticeDraft(userId, storage) {
  const key = practiceDraftStorageKey(userId)
  const store = storageOf(storage)
  if (!key || !store?.getItem) return null
  try {
    const raw = store.getItem(key)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    return {
      tab: typeof data.tab === 'string' && data.tab ? data.tab : '语音',
      picked: asStringArray(data.picked),
      types: asStringArray(data.types),
      difficulties: asStringArray(data.difficulties),
      count: COUNTS.includes(data.count) ? data.count : null,
      advanced: data.advanced !== false,
    }
  } catch {
    return null
  }
}

export function savePracticeDraft(userId, draft, storage) {
  const key = practiceDraftStorageKey(userId)
  const store = storageOf(storage)
  if (!key || !store?.setItem || !draft) return false
  try {
    store.setItem(
      key,
      JSON.stringify({
        tab: draft.tab,
        picked: asStringArray(draft.picked),
        types: asStringArray(draft.types),
        difficulties: asStringArray(draft.difficulties),
        count: COUNTS.includes(draft.count) ? draft.count : null,
        advanced: draft.advanced !== false,
      }),
    )
    return true
  } catch {
    return false
  }
}

export function clearPracticeDraft(userId, storage) {
  const key = practiceDraftStorageKey(userId)
  const store = storageOf(storage)
  if (!key || !store?.removeItem) return
  try {
    store.removeItem(key)
  } catch {
    // 隐私模式或存储不可用时忽略
  }
}

/**
 * 身份从有到无、或从 A 换成 B 时清掉上一任用户的草稿。
 * 覆盖 AuthProvider.signOut 和 Login 里直接 supabase.auth.signOut 两条路径。
 */
export function syncPracticeDraftOwner(previousUserId, nextUserId, storage) {
  const previous = ownerId(previousUserId)
  const next = ownerId(nextUserId)
  if (previous && previous !== next) {
    clearPracticeDraft(previous, storage)
  }
}
