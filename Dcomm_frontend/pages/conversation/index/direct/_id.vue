<template>
  <div class="ch chat-page" :class="{ 'ch--info': !isHiddenRight }">
    <section class="ch-main">
      <!-- Tiêu đề: người đang trò chuyện -->
      <header class="ch-head">
        <nuxt-link to="/conversation" class="ch-icon ch-back" :aria-label="t('Quay lại', 'Back')">
          <a-icon type="arrow-left" />
        </nuxt-link>
        <nuxt-link :to="`/profile_detail/${userReceiverMessage._id}`" class="ch-peer">
          <span class="ch-peer__avatar">
            <img :src="userReceiverMessage.avatar || avatar" alt="avatar">
            <i v-if="isPeerOnline" class="ch-dot" />
          </span>
          <span class="ch-peer__text">
            <strong class="notranslate">{{ userReceiverMessage.fullname }}</strong>
            <small :class="{ 'ch-online': isPeerOnline }">{{ isPeerOnline ? t('Đang hoạt động', 'Active now') : t('Ngoại tuyến', 'Offline') }}</small>
          </span>
        </nuxt-link>
        <div class="ch-head__actions">
          <nuxt-link :to="`/profile_detail/${userReceiverMessage._id}`" class="ch-icon" :title="t('Trang cá nhân', 'Profile')">
            <a-icon type="user" />
          </nuxt-link>
          <button type="button" class="ch-icon" :class="{ 'ch-icon--on': !isHiddenRight }" :title="t('Thông tin hội thoại', 'Conversation info')" @click="hiddenRight">
            <a-icon type="info-circle" />
          </button>
        </div>
      </header>

      <!-- Danh sách tin nhắn -->
      <div ref="chatContent" class="ch-messages" @scroll="onScroll">
        <div v-if="isLoadMore" class="ch-loading">
          <a-spin size="small" />
        </div>
        <div v-if="!pageDetailListMessage.nextPage" class="ch-intro">
          <img :src="userReceiverMessage.avatar || avatar" alt="avatar">
          <strong class="notranslate">{{ userReceiverMessage.fullname }}</strong>
          <span>{{ listMessage.length ? t('Các bạn đã được kết nối trên DCOMM', 'You are now connected on DCOMM') : t('Hãy gửi lời chào để bắt đầu trò chuyện 👋', 'Say hi to start the conversation 👋') }}</span>
          <nuxt-link :to="`/profile_detail/${userReceiverMessage._id}`" class="ch-intro__btn">
            {{ t('Xem trang cá nhân', 'View profile') }}
          </nuxt-link>
        </div>
        <template v-for="(item, index) in listMessage">
          <div v-if="showTime(index)" :key="`t-${item._id}-${index}`" class="ch-time">
            {{ timeLabel(item.createdAt) }}
          </div>
          <MessageItem
            :key="`${item._id}+${index}`"
            :is-owner="item.isOwner"
            :message="item"
            :first="isGroupStart(index)"
            :last="isGroupEnd(index)"
          />
        </template>
        <div ref="elementEnd" class="h-[1px]" />
      </div>
      <button v-if="showJump" type="button" class="ch-jump" :aria-label="t('Xuống tin mới nhất', 'Jump to latest')" @click="scrollToEnd2">
        <a-icon type="arrow-down" />
      </button>

      <!-- Ô soạn tin -->
      <footer class="ch-composer">
        <div v-if="previewImage.length" class="ch-previews">
          <div v-for="(item, index) in previewImage" :key="index" class="ch-preview">
            <video v-if="['mp4', 'webm'].includes(fileExt(item.name))" class="ch-preview__media" muted>
              <source :src="item.dataImg" type="video/mp4">
            </video>
            <img v-else-if="['png', 'jpg', 'webp', 'jpeg'].includes(fileExt(item.name))" :src="item.dataImg" class="ch-preview__media" alt="preview">
            <span v-else class="ch-preview__doc"><a-icon type="file-text" /> {{ item.name }}</span>
            <button type="button" class="ch-preview__remove" :aria-label="t('Bỏ tệp', 'Remove file')" @click="removeItemImage(item)">
              <a-icon type="close" />
            </button>
          </div>
        </div>
        <div class="ch-row">
          <label for="file-chat" class="ch-icon ch-icon--accent" :title="t('Gửi ảnh hoặc video', 'Send photos or videos')">
            <a-icon type="picture" />
          </label>
          <input id="file-chat" class="hidden" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple="multiple" @change="uploadImage">
          <div class="ch-sticker-wrap">
            <button type="button" class="ch-icon ch-icon--accent" :title="t('Nhãn dán', 'Stickers')" @click="getListSticker">
              <svg viewBox="0 0 17 16" width="20" height="20"><g fill-rule="evenodd"><circle cx="5.5" cy="5.5" fill="none" r="1" /><circle cx="11.5" cy="4.5" fill="none" r="1" /><path d="M5.3 9c-.2.1-.4.4-.3.7.4 1.1 1.2 1.9 2.3 2.3h.2c.2 0 .4-.1.5-.3.1-.3 0-.5-.3-.6-.8-.4-1.4-1-1.7-1.8-.1-.2-.4-.4-.7-.3z" fill="none" /><path d="M10.4 13.1c0 .9-.4 1.6-.9 2.2 4.1-1.1 6.8-5.1 6.5-9.3-.4.6-1 1.1-1.8 1.5-2 1-3.7 3.6-3.8 5.6z" fill="#0084ff" /><path d="M2.5 13.4c.1.8.6 1.6 1.3 2 .5.4 1.2.6 1.8.6h.6l.4-.1c1.6-.4 2.6-1.5 2.7-2.9.1-2.4 2.1-5.4 4.5-6.6 1.3-.7 1.9-1.6 1.9-2.8l-.2-.9c-.1-.8-.6-1.6-1.3-2-.7-.5-1.5-.7-2.4-.5L3.6 1.5C1.9 1.8.7 3.4 1 5.2l1.5 8.2zm9-8.9c.6 0 1 .4 1 1s-.4 1-1 1-1-.4-1-1 .4-1 1-1zm-3.57 6.662c.3.1.4.4.3.6-.1.3-.3.4-.5.4h-.2c-1-.4-1.9-1.3-2.3-2.3-.1-.3.1-.6.3-.7.3-.1.5 0 .6.3.4.8 1 1.4 1.8 1.7zM5.5 5.5c.6 0 1 .4 1 1s-.4 1-1 1-1-.4-1-1 .4-1 1-1z" fill="#0084ff" fill-rule="nonzero" /></g></svg>
            </button>
            <div v-if="isShowSticker" class="ch-stickers">
              <button v-for="(item, index) in listSticker" :key="index" type="button" class="ch-sticker" @click="hiddenSticker(item.url)">
                <img :src="item.url" alt="sticker">
              </button>
            </div>
          </div>
          <div class="ch-input">
            <div v-if="isLoaded" class="ch-progress" />
            <textarea
              ref="textareaConversation"
              v-model="text"
              rows="1"
              class="ch-textarea notranslate"
              :placeholder="t('Nhập tin nhắn...', 'Type a message...')"
              @input="autoGrow"
              @keydown.enter.exact.prevent="onSubmit"
              @keyup.ctrl.enter.prevent="breakLine"
            />
            <emoji-picker :search="search" class="ch-emoji" @emoji="append">
              <button
                slot="emoji-invoker"
                slot-scope="{ events: { click: clickEvent } }"
                type="button"
                class="ch-emoji__btn"
                :title="t('Biểu tượng cảm xúc', 'Emoji')"
                @click.stop="clickEvent"
              >
                <a-icon type="smile" />
              </button>
              <div slot="emoji-picker" slot-scope="{ emojis, insert }">
                <div class="emoji-picker ch-emoji__panel">
                  <div class="emoji-picker__search">
                    <input v-model="search" v-focus type="text">
                  </div>
                  <div>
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
              </div>
            </emoji-picker>
          </div>
          <button v-if="canSend" type="button" class="ch-send" :disabled="isLoaded" :title="t('Gửi (Enter)', 'Send (Enter)')" @click="onSubmit">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.39 10.2 15 12 3.39 13.8z" /></svg>
          </button>
          <button v-else type="button" class="ch-icon ch-like" :title="t('Gửi 👍', 'Send 👍')" @click="sendLike">
            👍
          </button>
        </div>
        <p class="ch-hint">
          {{ t('Enter để gửi · Shift + Enter để xuống dòng', 'Enter to send · Shift + Enter for a new line') }}
        </p>
      </footer>
    </section>

    <aside v-if="!isHiddenRight" class="ch-info chat-info">
      <RightConversation :user="userReceiverMessage" :is-online="isPeerOnline" />
    </aside>
  </div>
</template>

<script>
import RightConversation from '~/components/conversations/RightConversation.vue'
import MessageItem from '@/components/conversations/MessageItem.vue'
import { MessageType } from '@/constants/conversation'
export default {
  name: 'Conversation',
  directives: {
    focus: {
      inserted (el) {
        el.focus()
      }
    }
  },
  components: { RightConversation, MessageItem },
  layout: 'conversation',
  data () {
    return {
      isHiddenRight: false,
      search: '',
      typeImage: ['mp4', 'png', 'jpg', 'webp', 'jpeg', 'pdf', 'docs', 'webm'],
      previewImage: [],
      imageUpload: [],
      maxSize: 0,
      isLoadMore: false,
      isDebounce: null,
      isOnline: false,
      isDebounce2: null,
      isLoaded: false,
      isShowSticker: false,
      listSticker: [],
      text: '',
      showJump: false
    }
  },
  computed: {
    listMessage () {
      return this.$store.getters['conversation/listMessage']
    },
    pageDetailListMessage () {
      return this.$store.getters['conversation/pageDetailListMessage']
    },
    avatar () {
      return this.$store.getters.avatar
    },
    userReceiverMessage () {
      return this.$store.getters['conversation/userReceiverMessage']
    },
    listUserOnline () {
      return this.$store.getters['conversation/listUserOnline']
    },
    isPeerOnline () {
      return !!this.checkIsOnline(this.userReceiverMessage && this.userReceiverMessage._id)
    },
    canSend () {
      return !!(this.text.trim().length || this.imageUpload.length)
    }
  },
  watch: {
    async $route () {
      if (this.$route.path.split('/')[2] === 'direct') {
        if (this.$route.params.id) {
          await this.getListMessageByConversationId({ limit: 20, page: 1, conversationId: this.$route.params.id, isLoadMore: false })
          this.scrollToEnd()
        }
      }
    }
  },
  mounted () {
    // Điện thoại: ẩn khung thông tin bên phải, bấm nút (i) để mở
    if (window.innerWidth < 768) { this.isHiddenRight = true }
    // this.$nextTick(() => {
    //   // this.$refs.chatContent.scrollTop = this.$refs.chatContent.offsetHeight
    //   console.log(this.$refs.chatContent.scrollTop, this.$refs.chatContent.offsetHeight)
    // })
    this.$refs.elementEnd.scrollIntoView({ behavior: 'smooth', block: 'end' })

    this.$refs.chatContent.addEventListener('scroll', this.loadMore)
    // socket
    window.socket.emit('conversation:join-room', { roomId: this.$route.params.id })
    window.socket.on('conversation:send-text-message', this.handleSendTextMessage)
  },
  beforeDestroy () {
    this.$refs.chatContent.removeEventListener('scroll', this.loadMore)
    window.socket.off('conversation:send-text-message', this.handleSendTextMessage)
    window.socket.emit('conversation:join-room', { roomId: this.$route.params.id })
  },
  async created () {
    if (this.$route.params.id) {
      await this.getListMessageByConversationId({ limit: 20, page: 1, conversationId: this.$route.params.id, isLoadMore: this.isLoadMore })
    }
  },
  methods: {
    async hiddenSticker (stickerUrl) {
      try {
        const messageBody = {
          conversationId: this.$route.params.id,
          type: MessageType.TEXT,
          stickerUrl
        }
        const data = await this.$api.conversation.sendMessage(messageBody)
        this.isShowSticker = false
        this.$store.commit('conversation/setNewMessage', data.data.message)
        window.socket.emit('conversation:send-text-message', {
          roomId: this.$route.params.id,
          conversationUserId: data.data.message._id
        })
        await this.$store.dispatch('conversation/getListConversation', { page: 1, limit: 20, isLoadMore: false })
        setTimeout(() => {
          this.scrollToEnd2()
        }, 30)
      } catch (err) {
        //
      }
    },
    async getListSticker () {
      try {
        if (!this.isShowSticker) {
          const dataSticker = await this.$api.conversation.getListSticker()
          this.listSticker = dataSticker
          this.isShowSticker = true
        } else {
          this.isShowSticker = false
        }
      } catch (error) {
        //
      }
    },
    handleSendTextMessage (data) {
      this.$store.commit('conversation/setNewMessage', data)
      setTimeout(() => {
        this.scrollToEnd()
      }, 50)
    },
    checkIsOnline (userId) {
      if (userId) {
        for (let i = 0; i < this.listUserOnline.length; i++) {
          if (this.listUserOnline[i].userId.toString() === userId.toString()) {
            return this.listUserOnline[i].isOnline
          }
        }
      }
    },
    scrollToEnd () {
      try {
        this.$refs.chatContent.scrollTop = this.$refs.chatContent.scrollHeight
      } catch (error) {

      }
    },
    scrollToEnd2 () {
      this.$nextTick(() => {
        this.$refs.elementEnd.scrollIntoView({ behavior: 'smooth', block: 'end' })
      })
    },
    async getListMessageByConversationId ({ limit, page, conversationId, isLoadMore }) {
      try {
        await this.$store.dispatch('conversation/getListMessage', { limit, page, conversationId, isLoadMore })
      } catch (err) {
        //
      }
    },
    loadMore () {
      try {
        clearTimeout(this.isDebounce)
        this.isDebounce = setTimeout(async () => {
          if (this.$route.path.split('/')[1] === 'conversation' && this.pageDetailListMessage.nextPage && !this.isLoadMore) {
            if (!this.isLoadMore && this.pageDetailListMessage.nextPage && this.$refs.chatContent.scrollTop === 0) {
              this.isLoadMore = true
              await this.getListMessageByConversationId({ conversationId: this.$route.params.id, limit: 20, page: this.pageDetailListMessage.nextPage, isLoadMore: true })
              this.isLoadMore = false
            }
          }
        }, 300)
      } catch (err) {
        //
      }
    },
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    fileExt (name) { return String(name || '').split('.').pop().toLowerCase() },
    // Gom nhóm tin liên tiếp của cùng người (cách nhau < 5 phút, không có mốc thời gian chen giữa)
    sameGroup (a, b) {
      if (!a || !b) { return false }
      const senderA = a.isOwner ? 'me' : (a.userSender && a.userSender._id)
      const senderB = b.isOwner ? 'me' : (b.userSender && b.userSender._id)
      return senderA === senderB && Math.abs(new Date(b.createdAt) - new Date(a.createdAt)) < 5 * 60 * 1000
    },
    showTime (index) {
      if (index === 0) { return true }
      const prev = this.listMessage[index - 1]
      const cur = this.listMessage[index]
      return Math.abs(new Date(cur.createdAt) - new Date(prev.createdAt)) > 30 * 60 * 1000
    },
    isGroupStart (index) {
      return this.showTime(index) || !this.sameGroup(this.listMessage[index - 1], this.listMessage[index])
    },
    isGroupEnd (index) {
      const next = this.listMessage[index + 1]
      return !next || this.showTime(index + 1) || !this.sameGroup(this.listMessage[index], next)
    },
    timeLabel (date) {
      const d = new Date(date)
      const pad = n => String(n).padStart(2, '0')
      const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
      const today = new Date()
      const yesterday = new Date(Date.now() - 86400000)
      if (d.toDateString() === today.toDateString()) { return this.t(`Hôm nay ${hm}`, `Today ${hm}`) }
      if (d.toDateString() === yesterday.toDateString()) { return this.t(`Hôm qua ${hm}`, `Yesterday ${hm}`) }
      return `${hm} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
    },
    onScroll () {
      const el = this.$refs.chatContent
      if (!el) { return }
      this.showJump = el.scrollHeight - el.scrollTop - el.clientHeight > 300
    },
    autoGrow () {
      const el = this.$refs.textareaConversation
      if (!el) { return }
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight, 128) + 'px'
    },
    sendLike () {
      this.text = '👍'
      this.onSubmit()
    },
    breakLine () {
      this.text += '\n'
      this.$nextTick(this.autoGrow)
    },
    reset () {
      this.text = ''
      this.previewImage = []
      this.imageUpload = []
      this.$nextTick(this.autoGrow)
    },
    async onSubmit () {
      try {
        if (this.isLoaded || (!this.text.trim().length && !this.imageUpload.length)) {
          return
        }
        this.isLoaded = true
        const messageBody = {
          conversationId: this.$route.params.id
        }
        if (this.text.trim().length) {
          messageBody.message = this.text.trim()
        }
        let type = MessageType.TEXT
        if (this.imageUpload.length) {
          type = MessageType.FILE
          const formData = new FormData()
          this.imageUpload.forEach((el) => {
            formData.append('files', el)
          })
          const filesData = await this.$api.upload.uploadFilesToAws(formData)
          messageBody.file = filesData.data
        }
        messageBody.type = type
        const data = await this.$api.conversation.sendMessage(messageBody)
        this.$store.commit('conversation/setNewMessage', data.data.message)
        window.socket.emit('conversation:send-text-message', {
          roomId: this.$route.params.id,
          conversationUserId: data.data.message._id
        })
        window.socket.emit('conversation:get-count-new-message', {
          receiverId: this.userReceiverMessage._id
        })

        this.isLoaded = false
        this.reset()
        await this.$store.dispatch('conversation/getListConversation', { page: 1, limit: 20, isLoadMore: false })
        setTimeout(() => {
          this.scrollToEnd2()
        }, 30)
      } catch (err) {
        // Giữ nguyên nội dung đã gõ để người dùng gửi lại
        this.isLoaded = false
        this.$toast.error(this.t('Không gửi được tin nhắn, thử lại sau', 'Could not send the message, please try again'))
      }
    },
    append (emoji) {
      this.text += emoji
      this.$nextTick(this.autoGrow)
    },
    hiddenRight () {
      this.isHiddenRight = !this.isHiddenRight
    },
    removeItemImage (obFile) {
      const newPreviewImg = []
      const newImageUpload = []
      this.previewImage.forEach((el) => {
        if (el.name !== obFile.name) {
          newPreviewImg.push(el)
        }
      })
      this.imageUpload.forEach((el) => {
        if (el.name !== obFile.name) {
          newImageUpload.push(el)
        }
      })
      this.previewImage = newPreviewImg
      this.imageUpload = newImageUpload
    },
    uploadImage (e) {
      const image = e.target.files
      const listImgName = this.imageUpload.map(el => el.name)
      let maxSize = 0
      if (this.previewImage.length) {
        this.previewImage.forEach((el) => {
          maxSize += el.size / 1024 / 1024
        })
      }
      for (let i = 0; i < image.length; i++) {
        maxSize += Number(image[i].size)
      }
      if (maxSize / 1024 / 1024 >= 10) {
        this.$toast.error(this.t('Tổng dung lượng tệp phải nhỏ hơn 10MB!', 'Files must be smaller than 10MB in total!'))
        return
      }
      if (this.previewImage.length + image.length > 4) {
        this.$toast.error(this.t('Chỉ được chọn tối đa 4 tệp.', 'You can choose up to 4 files.'))
      } else {
        for (let i = 0; i < image.length; i++) {
          let dem = 0
          if (!this.typeImage.includes(image[i].name.split('.')[image[i].name.split('.').length - 1])) {
            dem++
          }
          if (!listImgName.includes(image[i].name) && dem === 0) {
            this.imageUpload.push(image[i])
            const reader = new FileReader()
            reader.readAsDataURL(image[i])
            reader.onload = (e) => {
              this.previewImage.push({ dataImg: e.target.result, name: image[i].name, size: image[i].size })
            }
          }
        }
      }
    }
  }
}
</script>

<style lang="scss">

.icon_warning{
  -webkit-transform:rotate(180deg);
}
.input-send-message::-webkit-scrollbar-track
{
-webkit-box-shadow: inset 0 0 6px rgba(0,0,0,0.3);
background-color: #424242;
}

.input-send-message::-webkit-scrollbar
{
width: 10px;
background-color: #424242;
}

.input-send-message::-webkit-scrollbar-thumb
{
background-color: #686868;
border: 2px solid #686868;
}
.conversation{
  .emoji-invoker {
  @apply absolute top-2 right-2 w-6 h-6 rounded-[50%] cursor-pointer transition-all duration-200 p-0 bg-transparent border-0 hover:scale-110 ;
  svg {
    @apply fill-[#b1c6d0] ;
  }
}
.emoji-picker {
  @apply w-60 h-80 overflow-y-scroll overflow-hidden p-4 box-border rounded-xl bg-gray-800 text-white drop-shadow-lg;
}
.emoji-picker__search {
  display: flex;
}
.emoji-picker__search > input {
  @apply w-[96%] flex-[1] rounded-[10rem]  py-2 px-4  outline-none bg-[#131720] mb-[2px] ;
}
.emoji-picker h5 {
  @apply mb-0 text-[#b1b1b1] uppercase text-[0.8rem] cursor-default ;
}
.emoji-picker .emojis {
  @apply flex flex-wrap justify-between ;
}
.emoji-picker .emojis:after {
  content: "";
  flex: auto;
}
.emoji-picker .emojis span {
  @apply p-[0.2rem] cursor-pointer rounded-md ;
}
.emoji-picker .emojis span:hover {
  @apply bg-[#ececec] cursor-pointer ;
}

.emoji-picker::-webkit-scrollbar-track
{
-webkit-box-shadow: inset 0 0 6px rgba(0,0,0,0.3);
}

.emoji-picker::-webkit-scrollbar
{
  @apply w-[10px] bg-gray-700 rounded-lg ;
}

.emoji-picker::-webkit-scrollbar-thumb
{
  @apply border-2 border-solid border-gray-600 bg-gray-600 rounded-lg  ;
}
}
.loader-line {
            width: 94%;
            height: 1.5px;
            position: relative;
            overflow: hidden;
            background-color: #ddd;
            z-index: 2;
            // margin: 100px auto;
            -webkit-border-radius: 20px;
            -moz-border-radius: 20px;
            border-radius: 20px;
        }

        .loader-line:before {
            content: "";
            position: absolute;
            left: -50%;
            height: 3px;
            width: 40%;
            background-color: coral;
            -webkit-animation: lineAnim 1s linear infinite;
            -moz-animation: lineAnim 1s linear infinite;
            animation: lineAnim 1s linear infinite;
            -webkit-border-radius: 20px;
            -moz-border-radius: 20px;
            border-radius: 20px;
        }

        @keyframes lineAnim {
            0% {
                left: -40%;
            }
            50% {
                left: 20%;
                width: 80%;
            }
            100% {
                left: 100%;
                width: 100%;
            }
        }

.sticker:before {
  content: '';
  border-top: 10px solid rgb(55 65 81);
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  position: absolute;
  bottom: -10px;
  right: 46%;
}
</style>
