<template>
  <div class="dcb-ai" :class="{ 'dcb-ai--shift': shifted, 'dcb-ai--open': open }">
    <!-- Cửa sổ chat -->
    <transition name="dcb-ai-win">
      <section
        v-show="open"
        id="dcomm-ai-window"
        ref="win"
        class="dcb-ai__win"
        role="dialog"
        aria-modal="false"
        :aria-label="t('Trợ lý DCOMM AI', 'DCOMM AI assistant')"
        @keydown.esc.stop="close"
      >
        <header class="dcb-ai__head">
          <span class="dcb-ai__avatar"><DIcon name="sparkles" :size="20" /></span>
          <div class="min-w-0 flex-1">
            <b>DCOMM AI</b>
            <small><i class="dcb-ai__dot" />{{ configured === false ? t('Chưa cấu hình', 'Not configured') : t('Đang hoạt động', 'Online') }}</small>
          </div>
          <button type="button" class="dcb-ai__hbtn" :title="t('Cuộc trò chuyện mới', 'New chat')" :aria-label="t('Cuộc trò chuyện mới', 'New chat')" :disabled="streaming" @click="newChat">
            <DIcon name="square-pen" :size="18" />
          </button>
          <button type="button" class="dcb-ai__hbtn" :title="t('Thu nhỏ', 'Minimize')" :aria-label="t('Thu nhỏ', 'Minimize')" @click="minimize">
            <DIcon name="minus" :size="18" />
          </button>
          <button type="button" class="dcb-ai__hbtn" :title="t('Đóng', 'Close')" :aria-label="t('Đóng', 'Close')" @click="close">
            <DIcon name="x" :size="18" />
          </button>
        </header>

        <div ref="scroller" class="dcb-ai__body" aria-live="polite">
          <!-- Màn hình chào -->
          <div v-if="!messages.length" class="dcb-ai__welcome">
            <span class="dcb-ai__avatar dcb-ai__avatar--lg"><DIcon name="sparkles" :size="28" /></span>
            <h3>{{ t('Xin chào', 'Hi') }}{{ firstName ? ` ${firstName}` : '' }}!</h3>
            <p>{{ t('Mình là trợ lý DCOMM AI. Mình có thể giúp bạn viết bài, gợi ý hashtag hoặc hướng dẫn dùng DCOMM.', "I'm the DCOMM AI assistant. I can help you write posts, suggest hashtags or show you around DCOMM.") }}</p>
            <div class="dcb-ai__suggest">
              <button v-for="s in suggestions" :key="s" type="button" :disabled="streaming" @click="send(s)">
                {{ s }}
              </button>
            </div>
            <p v-if="configured === false" class="dcb-ai__warn">
              {{ t('Quản trị viên chưa cấu hình khóa API cho trợ lý AI.', 'The admin has not configured the AI API key yet.') }}
            </p>
          </div>

          <!-- Tin nhắn -->
          <div v-for="m in messages" :key="m.id" class="dcb-ai__msg" :class="`dcb-ai__msg--${m.role}`">
            <div class="dcb-ai__bubble">
              <div v-if="m.role === 'assistant' && !m.content && m.streaming" class="dcb-ai__typing" :aria-label="t('Đang trả lời', 'Typing')">
                <i /><i /><i />
              </div>
              <!-- eslint-disable-next-line vue/no-v-html -->
              <div v-else-if="m.role === 'assistant'" class="dcb-ai__md notranslate" v-html="render(m.content)" />
              <div v-else class="dcb-ai__plain notranslate">
                {{ m.content }}
              </div>
            </div>
            <div class="dcb-ai__meta">
              <span>{{ time(m.createdAt) }}</span>
              <button v-if="m.role === 'assistant' && m.content && !m.streaming" type="button" class="dcb-ai__mini" :title="t('Sao chép', 'Copy')" @click="copy(m)">
                <DIcon :name="m.copied ? 'check' : 'copy'" :size="13" />
              </button>
            </div>
            <div v-if="m.error" class="dcb-ai__err">
              <DIcon name="circle-alert" :size="15" />
              <span>{{ m.error }}</span>
              <button v-if="m.retry" type="button" :disabled="streaming" @click="retry(m)">
                <DIcon name="refresh-cw" :size="13" />{{ t('Thử lại', 'Retry') }}
              </button>
            </div>
          </div>
        </div>

        <form class="dcb-ai__composer" @submit.prevent="submit">
          <textarea
            ref="input"
            v-model="input"
            class="dc-field"
            rows="1"
            maxlength="1000"
            :placeholder="t('Hỏi DCOMM AI…', 'Ask DCOMM AI…')"
            :aria-label="t('Nội dung tin nhắn', 'Message')"
            @input="autoGrow"
            @keydown.enter.exact.prevent="submit"
          />
          <button type="submit" class="dcb-ai__send" :disabled="!canSend" :aria-label="t('Gửi', 'Send')">
            <DIcon name="send" :size="18" />
          </button>
        </form>
        <p class="dcb-ai__hint">
          <span>{{ t('Enter để gửi · Shift+Enter xuống dòng', 'Enter to send · Shift+Enter for new line') }}</span>
          <span :class="{ 'dcb-ai__hint--max': input.length >= 1000 }">{{ input.length }}/1000</span>
        </p>
      </section>
    </transition>

    <!-- Bong bóng -->
    <button
      type="button"
      class="dcb-ai__fab"
      :class="{ 'dcb-ai__fab--pulse': pulse }"
      :aria-label="open ? t('Đóng Trợ lý DCOMM', 'Close DCOMM assistant') : t('Mở Trợ lý DCOMM', 'Open DCOMM assistant')"
      :aria-expanded="open ? 'true' : 'false'"
      aria-controls="dcomm-ai-window"
      @click="toggle"
    >
      <DIcon :name="open ? 'x' : 'sparkles'" :size="26" />
      <span class="dcb-ai__tip">{{ t('Trợ lý DCOMM', 'DCOMM assistant') }}</span>
      <span v-if="unread && !open" class="dcb-ai__unread" />
    </button>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'

const SEEN_KEY = 'dcomm_ai_seen'
let seq = 0
const uid = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`

function esc (s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
function inline (s) {
  // s đã được escape → chỉ thêm các thẻ an toàn
  return s
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer nofollow">$1</a>')
}
/** Markdown tối giản và an toàn: escape toàn bộ HTML trước rồi mới thêm thẻ */
function renderMarkdown (src) {
  const blocks = []
  let text = String(src || '').replace(/```[^\n]*\n?([\s\S]*?)(```|$)/g, (m, code) => {
    blocks.push(`<pre><code>${esc(code.replace(/\n$/, ''))}</code></pre>`)
    return `\u0000${blocks.length - 1}\u0000`
  })
  text = esc(text)
  const out = []
  let list = null
  const flush = () => { if (list) { out.push(`<${list.tag}>${list.items.map(i => `<li>${i}</li>`).join('')}</${list.tag}>`); list = null } }
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    let m
    if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) {
      if (!list || list.tag !== 'ul') { flush(); list = { tag: 'ul', items: [] } }
      list.items.push(inline(m[1]))
    } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
      if (!list || list.tag !== 'ol') { flush(); list = { tag: 'ol', items: [] } }
      list.items.push(inline(m[1]))
    } else if ((m = line.match(/^#{1,6}\s+(.*)$/))) {
      flush(); out.push(`<p><strong>${inline(m[1])}</strong></p>`)
    } else if (/^\u0000\d+\u0000$/.test(line.trim())) {
      flush(); out.push(line.trim())
    } else if (!line.trim()) {
      flush()
    } else {
      flush(); out.push(`<p>${inline(line)}</p>`)
    }
  }
  flush()
  return out.join('').replace(/\u0000(\d+)\u0000/g, (m, i) => blocks[Number(i)] || '')
}

export default {
  name: 'ChatBubble',
  components: { DIcon },
  data () {
    return {
      open: false,
      loaded: false,
      configured: null,
      conversationId: null,
      messages: [],
      input: '',
      streaming: false,
      unread: false,
      pulse: false,
      controller: null
    }
  },
  computed: {
    firstName () {
      const u = this.$store.getters.userInfo || {}
      return (u.fullname || '').trim().split(/\s+/).slice(-1)[0] || ''
    },
    canSend () {
      const v = this.input.trim()
      return !!v && v.length <= 1000 && !this.streaming
    },
    // Tránh che ô soạn tin ở trang Tin nhắn: dịch bong bóng lên trên
    shifted () {
      return this.$route.path.startsWith('/conversation')
    },
    suggestions () {
      return [
        this.t('Viết caption cho bài đăng', 'Write a caption for my post'),
        this.t('Gợi ý hashtag', 'Suggest hashtags'),
        this.t('Cách nạp token', 'How do I top up tokens?'),
        this.t('Tóm tắt xu hướng hôm nay', "Summarize today's trends")
      ]
    }
  },
  mounted () {
    try {
      if (!localStorage.getItem(SEEN_KEY)) {
        this.pulse = true
        localStorage.setItem(SEEN_KEY, '1')
        setTimeout(() => { this.pulse = false }, 2600)
      }
    } catch (e) {}
  },
  beforeDestroy () {
    if (this.controller) { this.controller.abort() }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    render: renderMarkdown,
    time (d) { return d ? this.$dayjs(d).format('HH:mm') : '' },
    async toggle () {
      if (this.open) { return this.minimize() }
      this.open = true
      this.unread = false
      if (!this.loaded) { await this.loadLatest() }
      this.$nextTick(() => {
        this.scrollDown()
        if (this.$refs.input) { this.$refs.input.focus() }
      })
    },
    minimize () {
      this.open = false
    },
    close () {
      // Đóng: dừng câu trả lời đang chạy
      if (this.controller) { this.controller.abort() }
      this.open = false
    },
    async loadLatest () {
      try {
        const res = await this.$axios.get('/chatbot/latest')
        const d = res.data || {}
        this.configured = d.configured
        this.conversationId = d.conversationId
        this.messages = (d.messages || []).map(m => ({ id: String(m._id), role: m.role, content: m.content, createdAt: m.createdAt }))
        this.loaded = true
      } catch (e) {
        this.loaded = false
      }
    },
    async newChat () {
      if (this.streaming) { return }
      try {
        const res = await this.$axios.post('/chatbot/new')
        this.conversationId = res.data.conversationId
        this.configured = res.data.configured
      } catch (e) {
        this.conversationId = null
      }
      this.messages = []
      this.$nextTick(() => this.$refs.input && this.$refs.input.focus())
    },
    autoGrow () {
      const el = this.$refs.input
      if (!el) { return }
      el.style.height = 'auto'
      const line = parseFloat(getComputedStyle(el).lineHeight) || 20
      el.style.height = Math.min(el.scrollHeight, line * 4 + 16) + 'px'
    },
    scrollDown () {
      const el = this.$refs.scroller
      if (el) { el.scrollTop = el.scrollHeight }
    },
    submit () {
      if (!this.canSend) { return }
      const text = this.input.trim()
      this.input = ''
      this.$nextTick(this.autoGrow)
      this.send(text)
    },
    retry (m) {
      const idx = this.messages.indexOf(m)
      const userMsg = this.messages.slice(0, idx).reverse().find(x => x.role === 'user')
      this.messages = this.messages.filter(x => x !== m)
      if (userMsg) { this.ask(userMsg.content) }
    },
    send (text) {
      if (this.streaming || !text) { return }
      this.messages.push({ id: uid(), role: 'user', content: text, createdAt: new Date() })
      this.ask(text)
    },
    async ask (text) {
      const bot = { id: uid(), role: 'assistant', content: '', createdAt: new Date(), streaming: true, error: '', retry: false, copied: false }
      this.messages.push(bot)
      this.streaming = true
      this.$nextTick(this.scrollDown)
      const controller = new AbortController()
      this.controller = controller
      try {
        let res = await this.post(text, controller)
        if (res.status === 401) {
          // Hết hạn phiên: gọi 1 request qua axios để tự làm mới token, rồi thử lại
          await this.$axios.get('/chatbot/latest').catch(() => null)
          res = await this.post(text, controller)
        }
        if (!res.ok || !res.body) {
          let msg = this.t('Trợ lý AI tạm thời không phản hồi.', 'The assistant is not responding.')
          try { const j = await res.json(); if (j && j.message) { msg = Array.isArray(j.message) ? j.message[0] : j.message } } catch (e) {}
          bot.error = msg
          bot.retry = res.status !== 503
          if (res.status === 503) { this.configured = false }
          return
        }
        await this.readStream(res.body, bot)
      } catch (e) {
        if (e && e.name === 'AbortError') {
          if (!bot.content) { this.messages = this.messages.filter(x => x !== bot) }
        } else {
          bot.error = this.t('Mất kết nối tới trợ lý AI.', 'Lost connection to the assistant.')
          bot.retry = true
        }
      } finally {
        bot.streaming = false
        this.streaming = false
        this.controller = null
        if (!this.open && bot.content) { this.unread = true }
        this.$nextTick(this.scrollDown)
      }
    },
    post (text, controller) {
      const base = (this.$axios.defaults.baseURL || '').replace(/\/+$/, '')
      const token = localStorage.getItem('access_token')
      return fetch(`${base}/chatbot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ message: text, conversationId: this.conversationId || undefined }),
        signal: controller.signal
      })
    },
    async readStream (body, bot) {
      const reader = body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) { break }
        buf += decoder.decode(value, { stream: true })
        let i
        while ((i = buf.indexOf('\n\n')) !== -1) {
          const chunk = buf.slice(0, i)
          buf = buf.slice(i + 2)
          const line = chunk.split('\n').find(l => l.startsWith('data:'))
          if (!line) { continue }
          let evt
          try { evt = JSON.parse(line.slice(5).trim()) } catch (e) { continue }
          if (evt.type === 'start' && evt.conversationId) {
            this.conversationId = evt.conversationId
          } else if (evt.type === 'delta') {
            bot.content += evt.text
            this.stickToBottom()
          } else if (evt.type === 'error') {
            bot.error = evt.message
            bot.retry = true
          } else if (evt.type === 'done') {
            if (evt.createdAt) { bot.createdAt = evt.createdAt }
          }
        }
      }
    },
    stickToBottom () {
      const el = this.$refs.scroller
      if (!el) { return }
      // Chỉ tự cuộn khi người dùng đang ở gần cuối
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) {
        this.$nextTick(this.scrollDown)
      }
    },
    async copy (m) {
      try {
        await navigator.clipboard.writeText(m.content)
        this.$set(m, 'copied', true)
        setTimeout(() => this.$set(m, 'copied', false), 1500)
      } catch (e) {
        this.$toast.error(this.t('Không sao chép được', 'Copy failed'), { timeout: 1500 })
      }
    }
  }
}
</script>

<style lang="scss">
.dcb-ai {
  --ai-bottom: 24px;
  position: fixed;
  right: 24px;
  bottom: var(--ai-bottom);
  z-index: 55; /* trên bảng tin, dưới modal (60) */
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  pointer-events: none;
  > * {
    pointer-events: auto;
  }
}
.dcb-ai--shift {
  --ai-bottom: 96px;
}
.dcb-ai__fab {
  position: relative;
  width: 56px;
  height: 56px;
  border: 0;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: linear-gradient(135deg, var(--primary) 0%, #8b5cf6 100%);
  box-shadow: 0 8px 24px rgba(91, 91, 246, 0.4);
  cursor: pointer;
  transition: transform 150ms ease, box-shadow 150ms ease;
  &:hover {
    transform: scale(1.05);
    box-shadow: 0 10px 28px rgba(91, 91, 246, 0.5);
  }
  &:focus-visible {
    outline: 3px solid var(--primary-soft);
    outline-offset: 3px;
  }
  &--pulse {
    animation: dcb-ai-pulse 1.3s ease-out 2;
  }
}
@keyframes dcb-ai-pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(91, 91, 246, 0.55), 0 8px 24px rgba(91, 91, 246, 0.4);
  }
  100% {
    box-shadow: 0 0 0 18px rgba(91, 91, 246, 0), 0 8px 24px rgba(91, 91, 246, 0.4);
  }
}
.dcb-ai__tip {
  position: absolute;
  right: calc(100% + 10px);
  top: 50%;
  transform: translateY(-50%);
  padding: 5px 10px;
  border-radius: 6px;
  background: rgba(20, 22, 28, 0.92);
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 150ms ease;
}
.dcb-ai__fab:hover .dcb-ai__tip {
  opacity: 1;
}
.dcb-ai--open .dcb-ai__tip {
  display: none;
}
.dcb-ai__unread {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--danger);
  border: 2px solid var(--card);
}
.dcb-ai__win {
  width: 380px;
  height: 560px;
  max-height: calc(100vh - var(--ai-bottom) - 96px);
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  overflow: hidden;
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}
.dcb-ai-win-enter-active,
.dcb-ai-win-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}
.dcb-ai-win-enter,
.dcb-ai-win-leave-to {
  opacity: 0;
  transform: translateY(16px);
}
.dcb-ai__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px 10px 12px;
  border-bottom: 1px solid var(--border);
  b {
    display: block;
    font-size: 15px;
    font-weight: 700;
  }
  small {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--text-2);
  }
}
.dcb-ai__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--online);
}
.dcb-ai__avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #fff;
  background: linear-gradient(135deg, var(--primary) 0%, #8b5cf6 100%);
  &--lg {
    width: 56px;
    height: 56px;
  }
}
.dcb-ai__hbtn {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  &:hover:not(:disabled) {
    background: var(--card-hover);
    color: var(--text);
  }
  &:disabled {
    opacity: 0.4;
  }
}
.dcb-ai__body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 12px;
  scroll-behavior: smooth;
}
.dcb-ai__welcome {
  text-align: center;
  padding: 12px 4px;
  h3 {
    margin: 10px 0 4px;
    font-size: 18px;
    font-weight: 700;
    color: var(--text);
  }
  p {
    margin: 0;
    font-size: 14px;
    color: var(--text-2);
  }
}
.dcb-ai__suggest {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 16px;
  button {
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--text);
    font-size: 14px;
    text-align: left;
    cursor: pointer;
    transition: border-color 150ms ease, background-color 150ms ease;
    &:hover:not(:disabled) {
      border-color: var(--primary);
      background: var(--primary-soft);
    }
  }
}
.dcb-ai__warn {
  margin-top: 12px !important;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--token-soft);
  color: var(--text) !important;
  font-size: 13px !important;
}
.dcb-ai__msg {
  display: flex;
  flex-direction: column;
  margin-bottom: 10px;
  &--user {
    align-items: flex-end;
  }
  &--assistant {
    align-items: flex-start;
  }
}
.dcb-ai__bubble {
  max-width: 85%;
  padding: 8px 12px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.dcb-ai__msg--user .dcb-ai__bubble {
  background: var(--primary);
  color: #fff;
  border-bottom-right-radius: 4px;
}
.dcb-ai__msg--assistant .dcb-ai__bubble {
  background: var(--input);
  color: var(--text);
  border-bottom-left-radius: 4px;
}
.dcb-ai__plain {
  white-space: pre-wrap;
}
.dcb-ai__md {
  p {
    margin: 0 0 6px;
    &:last-child {
      margin-bottom: 0;
    }
  }
  ul,
  ol {
    margin: 2px 0 6px;
    padding-left: 20px;
  }
  ul {
    list-style: disc;
  }
  ol {
    list-style: decimal;
  }
  code {
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--card);
    font-size: 12.5px;
  }
  pre {
    margin: 4px 0 6px;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--card);
    overflow-x: auto;
    code {
      padding: 0;
      background: transparent;
    }
  }
  a {
    color: var(--primary);
    text-decoration: underline;
  }
}
.dcb-ai__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 3px;
  padding: 0 4px;
  font-size: 11px;
  color: var(--text-2);
}
.dcb-ai__mini {
  border: 0;
  padding: 2px;
  border-radius: 4px;
  display: inline-flex;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  &:hover {
    color: var(--text);
    background: var(--card-hover);
  }
}
.dcb-ai__typing {
  display: flex;
  gap: 4px;
  padding: 4px 2px;
  i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--text-2);
    animation: dcb-ai-dot 1.2s infinite ease-in-out;
    &:nth-child(2) {
      animation-delay: 0.15s;
    }
    &:nth-child(3) {
      animation-delay: 0.3s;
    }
  }
}
@keyframes dcb-ai-dot {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.5;
  }
  30% {
    transform: translateY(-4px);
    opacity: 1;
  }
}
.dcb-ai__err {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  max-width: 85%;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.1);
  color: var(--danger);
  font-size: 12.5px;
  button {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    padding: 2px 8px;
    border: 1px solid currentColor;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font-weight: 600;
    cursor: pointer;
  }
}
.dcb-ai__composer {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 10px 12px 4px;
  border-top: 1px solid var(--border);
  textarea {
    flex: 1;
    min-width: 0;
    max-height: 112px;
    resize: none;
    padding: 9px 12px;
    border: 0;
    border-radius: 18px;
    background: var(--input);
    color: var(--text);
    font-size: 14px;
    line-height: 20px;
    outline: 0;
    &::placeholder {
      color: var(--text-2);
    }
    &:focus {
      box-shadow: 0 0 0 2px var(--primary-soft);
    }
  }
}
.dcb-ai__send {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--primary);
  color: #fff;
  cursor: pointer;
  transition: opacity 150ms ease, background-color 150ms ease;
  &:hover:not(:disabled) {
    background: var(--primary-hover);
  }
  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}
.dcb-ai__hint {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 2px 14px 8px;
  font-size: 11px;
  color: var(--text-2);
  &--max {
    color: var(--danger);
  }
}
/* Điện thoại: tránh thanh điều hướng dưới đáy, cửa sổ mở toàn màn hình */
@media (max-width: 639px) {
  .dcb-ai {
    --ai-bottom: calc(72px + env(safe-area-inset-bottom));
    right: 14px;
  }
  .dcb-ai--shift {
    --ai-bottom: 140px;
  }
  .dcb-ai__fab {
    width: 52px;
    height: 52px;
  }
  .dcb-ai--open .dcb-ai__fab {
    display: none;
  }
  .dcb-ai__win {
    position: fixed;
    inset: 0;
    width: auto;
    height: auto;
    max-height: none;
    border-radius: 0;
    border: 0;
    z-index: 70;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dcb-ai__fab,
  .dcb-ai__fab--pulse,
  .dcb-ai__typing i,
  .dcb-ai-win-enter-active,
  .dcb-ai-win-leave-active {
    animation: none !important;
    transition: none !important;
  }
  .dcb-ai__body {
    scroll-behavior: auto;
  }
}
</style>
