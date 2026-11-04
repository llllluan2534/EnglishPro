/**
 * Xóa các hàng (<tr>) bị thiếu cột (có ít ô hơn hàng nhiều ô nhất) khỏi mọi bảng trong chuỗi HTML.
 * Chỉ chạy được ở trình duyệt (cần DOMParser); ở server sẽ trả về nguyên chuỗi.
 */
export function sanitizeTableHtml(html: string): string {
  if (!html || !html.includes('<table') || typeof DOMParser === 'undefined') return html
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    let changed = false

    doc.querySelectorAll('table').forEach((tbl) => {
      const rows = Array.from(tbl.querySelectorAll('tr'))
      const count = (r: Element) => r.querySelectorAll(':scope > th, :scope > td').length
      const maxCols = rows.reduce((m, r) => Math.max(m, count(r)), 0)
      if (maxCols <= 1) return
      rows.forEach((r) => {
        if (count(r) < maxCols) {
          r.remove()
          changed = true
        }
      })
    })

    return changed ? doc.body.innerHTML : html
  } catch {
    return html
  }
}
