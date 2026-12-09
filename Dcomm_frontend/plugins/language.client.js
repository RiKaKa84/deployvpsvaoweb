const STORAGE_KEY = 'dcomm_language'

export default (context, inject) => {
  const language = {
    current: 'vi',
    set (value) {
      this.current = value === 'en' ? 'en' : 'vi'
      localStorage.setItem(STORAGE_KEY, this.current)
      document.documentElement.lang = this.current
      window.dispatchEvent(new CustomEvent('dcomm-language-change', { detail: this.current }))
    },
    t (vi, en) { return this.current === 'en' ? en : vi }
  }
  language.current = localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'vi'
  document.documentElement.lang = language.current
  inject('language', language)
}
