// Chế độ sáng / tối: lưu lựa chọn trong localStorage, áp dụng bằng class trên <html>
import Vue from 'vue'

const KEY = 'dcomm_theme'
const state = Vue.observable({ theme: 'dark' })

function apply (theme) {
  state.theme = theme === 'light' ? 'light' : 'dark'
  const html = document.documentElement
  html.classList.toggle('theme-light', state.theme === 'light')
  html.classList.toggle('theme-dark', state.theme === 'dark')
  try { localStorage.setItem(KEY, state.theme) } catch (e) {}
}

export default function (context, inject) {
  let saved = 'dark'
  try { saved = localStorage.getItem(KEY) || 'dark' } catch (e) {}
  apply(saved)
  inject('theme', {
    get current () { return state.theme },
    get isLight () { return state.theme === 'light' },
    set: apply,
    toggle () { apply(state.theme === 'light' ? 'dark' : 'light') }
  })
}
