export const RECOGNITION_KEY = 'zhiweizhui:ip-drafts:recognition:v1'
export const EXPECTATION_KEY = 'zhiweizhui:ip-drafts:expectation:v1'

function isRenderableCell(value) {
  const type = typeof value
  return type === 'string' || type === 'number' || type === 'boolean'
}

function isPlainRow(row) {
  return row != null && typeof row === 'object' && !Array.isArray(row)
}

/** 识别表实际渲染：version.toUpperCase()、kind、order、at。 */
export function isRecognitionTrialRow(row) {
  return (
    isPlainRow(row) &&
    typeof row.version === 'string' &&
    row.version.length > 0 &&
    isRenderableCell(row.kind) &&
    isRenderableCell(row.order) &&
    isRenderableCell(row.at)
  )
}

/** 预期表实际渲染：version.toUpperCase()、choice、at。anti/unclear 只当布尔用。 */
export function isExpectationTrialRow(row) {
  return (
    isPlainRow(row) &&
    typeof row.version === 'string' &&
    row.version.length > 0 &&
    isRenderableCell(row.choice) &&
    isRenderableCell(row.at)
  )
}

export function visibleTrialRows(records, isVisibleRow) {
  if (!Array.isArray(records)) return []
  return records.filter(isVisibleRow)
}

export function appendTrialRecord(rawRecords, row) {
  return [...(Array.isArray(rawRecords) ? rawRecords : []), row]
}

export function loadTrialLog(storage, key) {
  try {
    const value = JSON.parse(storage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function saveTrialLog(storage, key, records) {
  try {
    storage.setItem(key, JSON.stringify(records))
    return true
  } catch {
    return false
  }
}
