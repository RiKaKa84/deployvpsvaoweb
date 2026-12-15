<template>
  <section class="dc-card dcp post">
    <!-- Hàng 1: avatar + ô "Bạn đang nghĩ gì?" (bấm để mở cửa sổ soạn bài) -->
    <div class="dcp__row">
      <DAvatar :src="userInfo && userInfo.avatar" :name="(userInfo && userInfo.fullname) || ''" :size="40" />
      <button type="button" class="dcp__pill" @click="openComposer()">
        <span v-if="!hasContent">{{ placeholder }}</span>
        <span v-else class="dcp__draft">{{ draftPreview }}</span>
      </button>
    </div>

    <!-- Hàng 2: nút nhỏ căn trái, "Đăng bài" căn phải -->
    <div class="dcp__bar">
      <div class="dcp__tools">
        <button type="button" class="dcp__tool" @click="openComposer('file')">
          <DIcon name="image" :size="18" class="dcp__ic-media" />{{ t('Ảnh/Video', 'Photo/Video') }}
        </button>
        <button type="button" class="dcp__tool" @click="openComposer('emoji')">
          <DIcon name="smile" :size="18" class="dcp__ic-feel" />{{ t('Cảm xúc', 'Feeling') }}
        </button>
        <PrivacyPicker v-model="privacy" class="dcp__privacy" />
      </div>
      <button type="button" class="dc-btn dc-btn--primary" :disabled="!canPost" @click="onSubmit">
        {{ t('Đăng bài', 'Post') }}
      </button>
    </div>

    <!-- Cửa sổ soạn bài -->
    <div v-show="composer" class="dcp-modal" role="dialog" aria-modal="true" :aria-label="t('Tạo bài viết', 'Create post')" @mousedown.self="closeComposer">
      <div class="dcp-modal__box" @keydown.esc="closeComposer" @keydown.ctrl.enter="onSubmit" @keydown.meta.enter="onSubmit">
        <header class="dcp-modal__head">
          <h2>{{ t('Tạo bài viết', 'Create post') }}</h2>
          <button type="button" class="dc-iconbtn" :aria-label="t('Đóng', 'Close')" @click="closeComposer">
            <DIcon name="x" />
          </button>
        </header>

        <div class="dcp-modal__body">
          <div class="dcp-modal__user">
            <DAvatar :src="userInfo && userInfo.avatar" :name="(userInfo && userInfo.fullname) || ''" :size="40" />
            <div class="min-w-0">
              <b class="notranslate">{{ userInfo && userInfo.fullname }}</b>
              <PrivacyPicker v-model="privacy" compact />
            </div>
          </div>

          <Mentionable
            placement="bottom"
            :keys="['@']"
            :items="items"
            offset="6"
            filtering-disabled
            @open="onOpen()"
            @search="onOpen($event)"
            @apply="onApply"
          >
            <div
              ref="textarea"
              contenteditable="true"
              :placeholder="placeholder"
              class="dcp-editor post-textarea"
              role="textbox"
              aria-multiline="true"
              @input="onEditorInput"
            />
            <template #no-result>
              <div class="dcp-mention-empty">
                {{ t('Không có kết quả', 'No result') }}
              </div>
            </template>
            <template #item="{ item }">
              <div class="flex py-[1px] gap-2 items-center cursor-pointer">
                <DAvatar :src="item.userDetail.avatar" :name="item.userDetail.fullname || ''" :size="32" />
                <span class="notranslate">{{ item.userDetail.fullname }}</span>
              </div>
            </template>
          </Mentionable>

          <!-- Xem trước ảnh / video -->
          <div v-if="previewImage.length" class="dcp-previews" :class="`dcp-previews--${Math.min(previewImage.length, 4)}`">
            <div v-for="item in previewImage" :key="item.name" class="dcp-previews__item">
              <video v-if="isVideo(item.name)" controls class="keep-dark">
                <source :src="item.dataImg" type="video/mp4">
              </video>
              <img v-else :src="item.dataImg" alt="preview">
              <button type="button" class="dcp-previews__rm" :aria-label="t('Bỏ tệp này', 'Remove this file')" @click="removeItemImage(item)">
                <DIcon name="x" :size="16" />
              </button>
            </div>
          </div>

          <div class="dcp-addto">
            <span>{{ t('Thêm vào bài viết', 'Add to your post') }}</span>
            <div class="flex items-center gap-1">
              <label :for="fileId" class="dcp__tool dcp__tool--icon" :title="t('Ảnh/Video', 'Photo/Video')">
                <DIcon name="image" :size="20" class="dcp__ic-media" />
              </label>
              <input :id="fileId" ref="file" class="hidden" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple @change="uploadImage">
              <div class="relative">
                <emoji-picker :search="search" @emoji="append">
                  <button
                    slot="emoji-invoker"
                    slot-scope="{ events: { click: clickEvent } }"
                    ref="emojiBtn"
                    type="button"
                    class="dcp__tool dcp__tool--icon"
                    :title="t('Cảm xúc', 'Feeling')"
                    @click.stop="clickEvent"
                  >
                    <DIcon name="smile" :size="20" class="dcp__ic-feel" />
                  </button>
                  <div slot="emoji-picker" slot-scope="{ emojis, insert }">
                    <div class="emoji-picker dcp-emoji">
                      <div class="emoji-picker__search">
                        <input v-model="search" v-focus class="dc-field" type="text" :placeholder="t('Tìm biểu tượng', 'Search emoji')">
                      </div>
                      <div v-for="(emojiGroup, category) in emojis" :key="category">
                        <h5>{{ category }}</h5>
                        <div class="emojis">
                          <span
                            v-for="(emoji, emojiName) in emojiGroup"
                            :key="emojiName"
                            :title="emojiName"
                            @click="insert(emoji)"
                          >{{ emoji }}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </emoji-picker>
              </div>
            </div>
          </div>
        </div>

        <footer class="dcp-modal__foot">
          <button type="button" class="dc-btn dc-btn--primary w-full" :disabled="!canPost" @click="onSubmit">
            <DIcon v-if="isLoadCreatePost" name="loader-circle" :size="18" class="dcs__spin" />
            {{ isLoadCreatePost ? t('Đang đăng…', 'Posting…') : t('Đăng bài', 'Post') }}
          </button>
        </footer>
      </div>
    </div>
  </section>
</template>

<script>
import { Mentionable } from 'vue-mention'
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'
import PrivacyPicker from './PrivacyPicker.vue'
import { PostType, PostPrivacy } from '@/constants/post'

const MAX_FILES = 8
const MAX_MB = 10
const EXT = ['mp4', 'png', 'jpg', 'webp', 'jpeg']

export default {
  directives: {
    focus: { inserted (el) { el.focus() } }
  },
  components: { Mentionable, DIcon, DAvatar, PrivacyPicker },
  props: ['on'],
  data () {
    return {
      text: '',
      items: [],
      previewImage: [],
      imageUpload: [],
      search: '',
      privacy: PostPrivacy.PUBLIC,
      isLoadCreatePost: false,
      isDebounce: null,
      composer: false,
      fileId: `cp-file-${Math.random().toString(36).slice(2, 8)}`
    }
  },
  computed: {
    userInfo () {
      return this.$store.getters.userInfo
    },
    placeholder () {
      const u = this.userInfo || {}
      const name = (u.fullname || '').trim().split(/\s+/).slice(-1)[0]
      return name
        ? this.t(`${name} ơi, bạn đang nghĩ gì?`, `What's on your mind, ${name}?`)
        : this.t('Bạn đang nghĩ gì?', "What's on your mind?")
    },
    hasContent () {
      return !!this.text || this.imageUpload.length > 0
    },
    canPost () {
      return this.hasContent && !this.isLoadCreatePost
    },
    draftPreview () {
      if (this.text) { return this.text.length > 80 ? this.text.slice(0, 80) + '…' : this.text }
      return this.t(`${this.imageUpload.length} tệp đính kèm`, `${this.imageUpload.length} attachment(s)`)
    }
  },
  beforeDestroy () {
    document.body.classList.remove('dcp-lock')
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    isVideo (name) {
      return /\.mp4$/i.test(name || '')
    },
    openComposer (action) {
      this.composer = true
      document.body.classList.add('dcp-lock')
      this.$nextTick(() => {
        if (action === 'file' && this.$refs.file) {
          this.$refs.file.click()
        } else if (action === 'emoji' && this.$refs.emojiBtn) {
          this.$refs.emojiBtn.click()
        } else {
          this.placeCaretAtEnd(this.$refs.textarea)
        }
      })
    },
    closeComposer () {
      if (this.isLoadCreatePost) { return }
      this.composer = false
      document.body.classList.remove('dcp-lock')
    },
    onEditorInput () {
      const el = this.$refs.textarea
      this.text = (el.innerText || '').replace(/ /g, ' ').trim()
    },
    onOpen (searchText = '') {
      clearTimeout(this.isDebounce)
      this.isDebounce = setTimeout(async () => {
        try {
          const friendData = await this.$api.friend.getListFriend({ userParam: this.userInfo._id, limit: 4, page: 1, keyword: searchText })
          this.items = friendData.data.friends
        } catch (err) {
          this.items = []
        }
      }, 300)
    },
    placeCaretAtEnd (el) {
      if (!el) { return }
      el.focus()
      const range = document.createRange()
      range.selectNodeContents(el)
      range.collapse(false)
      const sel = window.getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
    },
    onApply (item) {
      const el = this.$refs.textarea
      const html = el.innerHTML
      const lastMentionIndex = html.lastIndexOf('@')
      const link = document.createElement('a')
      link.href = `/profile_detail/${item.userDetail._id}`
      link.className = 'mention-user'
      link.textContent = item.userDetail.fullname
      el.innerHTML = html.substring(0, lastMentionIndex) + link.outerHTML + '&nbsp;' + html.substring(lastMentionIndex + 10)
      this.placeCaretAtEnd(el)
      this.onEditorInput()
    },
    append (emoji) {
      const el = this.$refs.textarea
      el.innerHTML += emoji
      this.onEditorInput()
    },
    uploadImage (e) {
      const files = Array.from(e.target.files || [])
      e.target.value = ''
      if (!this.composer) { this.openComposer() }
      if (this.previewImage.length + files.length > MAX_FILES) {
        this.$toast.error(this.t(`Chỉ chọn được tối đa ${MAX_FILES} tệp.`, `You can choose up to ${MAX_FILES} files.`))
        return
      }
      const names = this.imageUpload.map(f => f.name)
      for (const file of files) {
        const ext = (file.name.split('.').pop() || '').toLowerCase()
        if (!EXT.includes(ext) || names.includes(file.name)) { continue }
        if (file.size / (1024 * 1024) > MAX_MB) {
          this.$toast.error(this.t(`Mỗi tệp tối đa ${MAX_MB}MB.`, `Each file can be at most ${MAX_MB}MB.`))
          continue
        }
        this.imageUpload.push(file)
        const reader = new FileReader()
        reader.onload = (ev) => {
          this.previewImage.push({ dataImg: ev.target.result, name: file.name, size: file.size })
        }
        reader.readAsDataURL(file)
      }
    },
    removeItemImage (obFile) {
      this.previewImage = this.previewImage.filter(el => el.name !== obFile.name)
      this.imageUpload = this.imageUpload.filter(el => el.name !== obFile.name)
    },
    async onSubmit () {
      if (!this.canPost) { return }
      const el = this.$refs.textarea
      try {
        this.isLoadCreatePost = true
        const userMentions = Array.from(el.getElementsByTagName('a'))
          .map(a => (a.getAttribute('href') || '').split('/').pop())
          .filter(Boolean)
        const postBody = { on: this.on, type: PostType.NORMAL, privacy: this.privacy }
        if (userMentions.length) { postBody.userMentions = userMentions }
        const payloadPost = {}
        if (this.text) { payloadPost.content = el.innerHTML }
        if (this.imageUpload.length) {
          const formData = new FormData()
          this.imageUpload.forEach(f => formData.append('files', f))
          const filesData = await this.$api.upload.uploadFilesToAws(formData)
          payloadPost.album = { files: filesData.data }
        }
        postBody.payloadPost = payloadPost
        const dataCreatePost = await this.$api.post.createPost(postBody)
        dataCreatePost.data.post.isOwner = true
        this.$store.commit('post/newPost', dataCreatePost.data.post)
        this.$toast.success(this.t('Đã đăng bài viết', 'Your post is live'), { timeout: 1500 })
        this.isLoadCreatePost = false
        this.reset()
        this.closeComposer()
      } catch (err) {
        this.isLoadCreatePost = false
        const m = err && err.data && err.data.message
        this.$toast.error(Array.isArray(m) ? m[0] : (m || this.t('Không đăng được bài, vui lòng thử lại.', 'Could not post, please try again.')))
      }
    },
    reset () {
      if (this.$refs.textarea) { this.$refs.textarea.innerHTML = '' }
      this.text = ''
      this.previewImage = []
      this.imageUpload = []
      this.privacy = PostPrivacy.PUBLIC
    }
  }
}
</script>

<style lang="scss">
.dcp {
  padding: 12px 16px;
  margin-bottom: 12px;
}
.dcp__row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dcp__pill {
  flex: 1;
  min-width: 0;
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 20px;
  background: var(--input);
  color: var(--text-2);
  font-size: 15px;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  transition: background-color var(--ease);
  &:hover {
    background: var(--card-hover);
    filter: brightness(1.04);
  }
}
.dcp__draft {
  color: var(--text);
}
.dcp__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
}
.dcp__tools {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-wrap: wrap;
}
.dcp__tool {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--ease), color var(--ease);
  &:hover {
    background: var(--card-hover);
    color: var(--text);
  }
  &--icon {
    width: 36px;
    height: 36px;
    padding: 0;
    justify-content: center;
    border-radius: 50%;
  }
}
.dcp__ic-media {
  color: #22c55e;
}
.dcp__ic-feel {
  color: var(--token);
}

// Cửa sổ soạn bài
body.dcp-lock {
  overflow: hidden;
}
.dcp-modal {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.55);
}
.dcp-modal__box {
  width: 100%;
  max-width: 560px;
  max-height: calc(100vh - 32px);
  display: flex;
  flex-direction: column;
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow);
  animation: dcp-in 180ms ease;
}
@keyframes dcp-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}
.dcp-modal__head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 56px;
  border-bottom: 1px solid var(--border);
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: var(--text);
  }
  .dc-iconbtn {
    position: absolute;
    right: 12px;
    top: 8px;
  }
}
.dcp-modal__body {
  padding: 16px;
  overflow-y: auto;
  flex: 1;
}
.dcp-modal__user {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  b {
    display: block;
    font-weight: 600;
    font-size: 15px;
  }
}
.dcp-editor {
  min-height: 120px;
  max-height: 40vh;
  overflow-y: auto;
  outline: 0;
  font-size: 17px;
  line-height: 1.5;
  color: var(--text);
  word-break: break-word;
  &:empty::before {
    content: attr(placeholder);
    color: var(--text-2);
    pointer-events: none;
  }
  .mention-user {
    color: var(--primary);
    background: var(--primary-soft);
    border-radius: 4px;
    padding: 0 2px;
  }
}
.dcp-mention-empty {
  padding: 4px 8px;
  color: var(--text-2);
}
.dcp-previews {
  display: grid;
  gap: 6px;
  margin-top: 12px;
  border-radius: 10px;
  overflow: hidden;
  &--1 {
    grid-template-columns: 1fr;
  }
  &--2,
  &--3,
  &--4 {
    grid-template-columns: 1fr 1fr;
  }
}
.dcp-previews__item {
  position: relative;
  aspect-ratio: 4 / 3;
  background: var(--input);
  img,
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}
.dcp-previews__rm {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  cursor: pointer;
}
.dcp-addto {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding: 6px 8px 6px 14px;
  border: 1px solid var(--border);
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}
.dcp-emoji {
  position: absolute !important;
  right: 0;
  bottom: 44px;
  z-index: 5;
  background: var(--card) !important;
  color: var(--text) !important;
  border: 1px solid var(--border);
}
.dcp-modal__foot {
  padding: 0 16px 16px;
  .dc-btn {
    height: 40px;
  }
}
@media (max-width: 639px) {
  .dcp-modal {
    padding: 0;
    align-items: stretch;
  }
  .dcp-modal__box {
    max-width: none;
    max-height: none;
    border-radius: 0;
    border: 0;
  }
  .dcp__tool {
    padding: 0 8px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dcp-modal__box {
    animation: none;
  }
}
</style>
