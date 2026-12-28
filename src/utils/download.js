/**
 * Cross-browser safe blob download helper (appends <a> to DOM & defers URL.revokeObjectURL for Safari/Firefox — QLV2-131).
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
