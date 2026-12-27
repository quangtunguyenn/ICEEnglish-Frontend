const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }

/** Bỏ thẻ HTML và ký hiệu Markdown đơn giản, giữ lại chữ để so sánh và tìm kiếm. */
export function toPlainText(value) {
  return String(value ?? '')
    .replace(/<\/(?:p|div|li|h\d)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#?\w+);/g, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/!\[([^\]\n]*)\]\([^)\s]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(?=[^\s_*])(.+?)\1/g, '$2')
    .replace(/[ \t\u00a0]+/g, ' ')
    .trim()
}
