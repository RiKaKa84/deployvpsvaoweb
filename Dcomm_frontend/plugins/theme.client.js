// Chế độ sáng / tối: lưu lựa chọn trong localStorage, áp dụng bằng class trên <html>
//   theme-dark / theme-light : dùng trong assets/theme-light.scss
//   dark                     : bật biến thể dark: của Tailwind (darkMode: 'class')
import Vue from 'vue'

const KEY = 'dcomm_theme'
const state = Vue.observable({ theme: 'dark' })

function apply (theme, animate) {
  state.theme = theme === 'light' ? 'light' : 'dark'
  const html = document.documentElement
  if (animate) {
    html.classList.add('theme-switching')
    setTimeout(() => html.classList.remove('theme-switching'), 260)
  }
  html.classList.toggle('theme-light', state.theme === 'light')
  html.classList.toggle('theme-dark', state.theme === 'dark')
  html.classList.toggle('dark', state.theme === 'dark')
  html.setAttribute('data-theme', state.theme)
  html.style.colorScheme = state.theme
  try { localStorage.setItem(KEY, state.theme) } catch (e) {}
  window.dispatchEvent(new CustomEvent('dcomm-theme-change', { detail: state.theme }))
}

export default function (context, inject) {
  let saved = 'dark'
  try { saved = localStorage.getItem(KEY) || 'dark' } catch (e) {}
  apply(saved, false)
  inject('theme', {
    get current () { return state.theme },
    get isLight () { return state.theme === 'light' },
    set (theme) { apply(theme, true) },
    toggle () { apply(state.theme === 'light' ? 'dark' : 'light', true) }
  })
}
