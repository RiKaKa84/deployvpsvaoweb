import Vue from 'vue'

/**
 * Chống XSS khi hiển thị nội dung người dùng (bài viết, bình luận) dạng HTML.
 * Chỉ giữ các thẻ/thuộc tính trong whitelist; xóa script, iframe, sự kiện on*, javascript: URL.
 * Dùng:  <div v-safe-html="post.normal.content" />   (thay cho v-html)
 */
const ALLOWED_TAGS = new Set(['A', 'B', 'I', 'U', 'S', 'EM', 'STRONG', 'BR', 'P', 'SPAN', 'DIV', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'CODE', 'PRE', 'H1', 'H2', 'H3', 'H4', 'SMALL', 'MARK', 'SUB', 'SUP', 'HR'])
const ALLOWED_ATTRS = new Set(['href', 'title', 'class', 'target', 'rel'])
const SAFE_URL = /^(https?:|mailto:|\/|#)/i

export function sanitizeHtml (html) {
  if (html === null || html === undefined) { return '' }
  if (typeof window === 'undefined' || !window.DOMParser) {
    return String(html).replace(/[<>]/g, c => (c === '<' ? '&lt;' : '&gt;'))
  }
  const doc = new window.DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const walk = (node) => {
    Array.from(node.children).forEach((el) => {
      if (!ALLOWED_TAGS.has(el.tagName)) {
        // Thẻ nguy hiểm bị bỏ hẳn; thẻ lạ khác chỉ giữ chữ bên trong
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'FORM', 'INPUT', 'TEXTAREA', 'LINK', 'META', 'BASE'].includes(el.tagName)) {
          el.remove()
          return
        }
        el.replaceWith(...Array.from(el.childNodes))
        return
      }
      Array.from(el.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase()
        if (name.startsWith('data-')) { return }
        if (!ALLOWED_ATTRS.has(name)) { el.removeAttribute(attr.name); return }
        if (name === 'href' && !SAFE_URL.test(attr.value.trim())) { el.removeAttribute(attr.name) }
      })
      if (el.tagName === 'A') {
        el.setAttribute('rel', 'noopener noreferrer nofollow')
        if (el.getAttribute('target') && el.getAttribute('target') !== '_blank') { el.removeAttribute('target') }
      }
      walk(el)
    })
  }
  walk(doc.body)
  return doc.body.innerHTML
}

const apply = (el, binding) => {
  // Nội dung do người dùng viết: không để bộ dịch giao diện động vào
  el.setAttribute('translate', 'no')
  if (binding.value !== binding.oldValue || !el.dataset.safeHtml) {
    el.innerHTML = sanitizeHtml(binding.value)
    el.dataset.safeHtml = '1'
  }
}

Vue.directive('safe-html', { bind: apply, update: apply })
Vue.prototype.$sanitizeHtml = sanitizeHtml
