// =====================================================================
// Đa ngôn ngữ Tiếng Việt / English cho toàn bộ giao diện
// ---------------------------------------------------------------------
// Nhiều component cũ viết chữ cứng (tiếng Anh lẫn tiếng Việt), nên bộ dịch
// làm việc ở tầng DOM:
//   • Mỗi text node / thuộc tính placeholder, title, aria-label được nhớ
//     "chữ gốc" (do Vue render) và "chữ đã dịch" (do bộ dịch ghi).
//   • Khi Vue đổi nội dung, bộ dịch nhận ra chữ gốc mới và dịch lại.
//   • Khi đổi ngôn ngữ, toàn trang được dịch lại từ chữ gốc.
//   • Bỏ qua nội dung người dùng: vùng có class "notranslate",
//     thuộc tính translate="no", ô soạn thảo, nội dung bài viết/tin nhắn.
// Component mới có thể dùng trực tiếp:  {{ $language.t('Xin chào', 'Hello') }}
// (phản ứng tức thì khi đổi ngôn ngữ vì $language.current là reactive).
// =====================================================================
import Vue from 'vue'
import { PAIRS, PATTERNS, TIME_WORDS } from '~/assets/i18n/dictionary'

const KEY = 'dcomm_language'
const LANGS = ['vi', 'en']
const state = Vue.observable({ lang: 'vi' })

const SKIP_SELECTOR = [
  '.notranslate', '[translate="no"]', '[contenteditable=""]', '[contenteditable="true"]',
  'script', 'style', 'noscript', 'textarea', 'code', 'pre',
  '.text-content', '.text-comment', '.emoji-picker .emojis', '.mention-user'
].join(',')
const ATTRS = ['placeholder', 'title', 'aria-label']
const HAS_LETTER = /[A-Za-zÀ-ỹĐđ]/

// ------------------------------------------------------------ Bảng tra cứu
const norm = s => s.replace(/\s+/g, ' ').trim()
const exact = new Map()
const lower = new Map()
function addPair (vi, en, aliases) {
  const pair = { vi, en }
  for (const k of [vi, en, ...aliases]) {
    const n = norm(k)
    if (!exact.has(n)) { exact.set(n, pair) }
    const l = n.toLowerCase()
    if (!lower.has(l)) { lower.set(l, pair) }
  }
}
PAIRS.forEach(([vi, en, ...aliases]) => addPair(vi, en, aliases))
TIME_WORDS.forEach(([vi, en]) => addPair(vi, en, []))

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function compile (tpl) {
  const order = []
  const re = escapeRe(norm(tpl)).replace(/\\\{(\d)(#?)\\\}/g, (_, n, num) => {
    order.push(Number(n))
    return num ? '(\\d[\\d.,]*)' : '(.+?)'
  })
  return { re: new RegExp('^' + re + '$', 'iu'), order }
}
const patterns = PATTERNS.map(p => ({
  vi: p.vi.replace(/#/g, ''),
  en: p.en.replace(/#/g, ''),
  sources: [p.vi, p.en, ...(p.src || [])].map(compile)
}))

const cache = { vi: new Map(), en: new Map() }
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const DATE_EN = /^(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(?:(\d{1,2})(?:st|nd|rd|th)?,?\s+)?(\d{4})(?:,?\s+(\d{1,2}:\d{2})\s*(AM|PM)?)?$/i

function fill (tpl, values, lang, depth) {
  return tpl.replace(/\{(\d)\}/g, (_, n) => {
    const v = values[Number(n)]
    if (v === undefined) { return '' }
    const t = depth < 2 ? translateText(v, lang, depth + 1) : null
    return t == null ? v : t
  })
}

// Trả về chuỗi đã dịch, hoặc null nếu không có trong từ điển
function translateText (text, lang, depth = 0) {
  const n = norm(text)
  if (!n || n.length > 400 || !HAS_LETTER.test(n)) { return null }
  const c = depth === 0 ? cache[lang].get(n) : undefined
  if (c !== undefined) { return c }
  let out = null
  const pair = exact.get(n) || lower.get(n.toLowerCase())
  const date = lang === 'vi' && !pair ? n.match(DATE_EN) : null
  if (date) {
    // Ngày do dayjs định dạng tiếng Anh: "Dec 10th 2026", "Dec 10, 2026 4:47 PM"
    const month = MONTHS.indexOf(date[1].slice(0, 3).toLowerCase()) + 1
    let time = ''
    if (date[4]) {
      let [h, mi] = date[4].split(':').map(Number)
      if (date[5]) { h = (h % 12) + (date[5].toUpperCase() === 'PM' ? 12 : 0) }
      time = ' ' + String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0')
    }
    out = (date[2] ? date[2] + '/' : '') + month + '/' + date[3] + time
  } else if (pair) {
    out = pair[lang]
  } else {
    for (const p of patterns) {
      for (const src of p.sources) {
        const m = n.match(src.re)
        if (m) {
          const values = {}
          src.order.forEach((num, i) => { values[num] = m[i + 1] })
          out = fill(p[lang], values, lang, depth)
          break
        }
      }
      if (out != null) { break }
    }
    if (out == null) {
      // "✓ Từ 8 đến 64 ký tự", "• …", "Họ tên:" …
      const pre = n.match(/^([✓✔•·←→+\-–—*]+\s*)(.+)$/u)
      const post = n.match(/^(.+?)(\s*[:：*])$/u)
      if (pre) {
        const t = translateText(pre[2], lang, depth + 1)
        if (t != null) { out = pre[1] + t }
      } else if (post) {
        const t = translateText(post[1], lang, depth + 1)
        if (t != null) { out = t + post[2] }
      }
    }
  }
  if (depth === 0) {
    if (cache[lang].size > 5000) { cache[lang].clear() }
    cache[lang].set(n, out)
  }
  return out
}

// ------------------------------------------------------------ Áp dụng lên DOM
const textRecords = new WeakMap() // Text -> { src, out }
const attrRecords = new WeakMap() // Element -> { [attr]: { src, out } }

function skipped (el) {
  return !el || (el.closest && el.closest(SKIP_SELECTOR) !== null)
}

function withSpaces (src, translated) {
  const lead = src.match(/^\s*/)[0]
  const trail = src.match(/\s*$/)[0]
  return lead + translated + trail
}

function processText (node) {
  const cur = node.nodeValue
  if (!cur || !HAS_LETTER.test(cur)) { return }
  let rec = textRecords.get(node)
  if (!rec || cur !== rec.out) { // nút mới hoặc Vue vừa đổi nội dung
    rec = { src: cur, out: cur }
    textRecords.set(node, rec)
  }
  const parent = node.parentElement
  if (parent && parent.tagName !== 'TITLE' && skipped(parent)) { return }
  const t = translateText(rec.src, state.lang)
  const next = t == null ? rec.src : withSpaces(rec.src, t)
  rec.out = next
  if (next !== cur) { node.nodeValue = next }
}

function processAttr (el, attr) {
  const cur = el.getAttribute(attr)
  let recs = attrRecords.get(el)
  if (!cur || !HAS_LETTER.test(cur)) { return }
  if (!recs) { recs = {}; attrRecords.set(el, recs) }
  let rec = recs[attr]
  if (!rec || cur !== rec.out) { rec = { src: cur, out: cur }; recs[attr] = rec }
  if (skipped(el.parentElement) || el.closest('.notranslate,[translate="no"]')) { return }
  const t = translateText(rec.src, state.lang)
  const next = t == null ? rec.src : t
  rec.out = next
  if (next !== cur) { el.setAttribute(attr, next) }
}

function processTree (root) {
  if (!root) { return }
  if (root.nodeType === 3) { processText(root); return }
  if (root.nodeType !== 1) { return }
  if (root.tagName === 'SCRIPT' || root.tagName === 'STYLE') { return }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let node = root
  while (node) {
    if (node.nodeType === 3) {
      processText(node)
    } else {
      for (const a of ATTRS) { if (node.hasAttribute && node.hasAttribute(a)) { processAttr(node, a) } }
    }
    node = walker.nextNode()
  }
}

function translatePage () {
  processTree(document.body)
  const title = document.querySelector('head > title')
  if (title) { processTree(title) }
}

// Gom thay đổi DOM rồi xử lý một lần mỗi khung hình
const pending = new Set()
let scheduled = false
function flush () {
  scheduled = false
  const items = Array.from(pending)
  pending.clear()
  for (const item of items) {
    if (item.attr) { processAttr(item.el, item.attr) } else if (item.isConnected) { processTree(item) }
  }
}
function queue (item) {
  pending.add(item)
  if (!scheduled) {
    scheduled = true
    if (window.requestAnimationFrame) { window.requestAnimationFrame(flush) } else { setTimeout(flush, 16) }
  }
}
const attrItems = new WeakMap()
function queueAttr (el, attr) {
  let map = attrItems.get(el)
  if (!map) { map = {}; attrItems.set(el, map) }
  if (!map[attr]) { map[attr] = { el, attr } }
  queue(map[attr])
}

function observe () {
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') {
        queue(m.target)
      } else if (m.type === 'attributes') {
        queueAttr(m.target, m.attributeName)
      } else {
        m.addedNodes.forEach(n => queue(n))
      }
    }
  })
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS
  })
}

export default (context, inject) => {
  let saved = 'vi'
  try { saved = localStorage.getItem(KEY) === 'en' ? 'en' : 'vi' } catch (e) {}
  state.lang = saved
  document.documentElement.lang = saved

  const language = {
    langs: LANGS,
    get current () { return state.lang },
    get isEnglish () { return state.lang === 'en' },
    set (value) {
      const lang = value === 'en' ? 'en' : 'vi'
      if (lang === state.lang) { return }
      state.lang = lang
      try { localStorage.setItem(KEY, lang) } catch (e) {}
      document.documentElement.lang = lang
      translatePage()
      window.dispatchEvent(new CustomEvent('dcomm-language-change', { detail: lang }))
    },
    toggle () { this.set(state.lang === 'en' ? 'vi' : 'en') },
    // Chọn chuỗi theo ngôn ngữ hiện tại (reactive)
    t (vi, en) { return state.lang === 'en' ? en : vi },
    // Dịch một chuỗi bất kỳ theo từ điển (vd. thông báo lỗi từ máy chủ)
    translate (text) {
      const t = translateText(String(text || ''), state.lang)
      return t == null ? text : t
    }
  }
  inject('language', language)

  const start = () => { translatePage(); observe() }
  if (document.body) { start() } else { document.addEventListener('DOMContentLoaded', start) }
}
