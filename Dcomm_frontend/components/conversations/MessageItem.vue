<template>
  <!--
    Một tin nhắn. Tin liên tiếp của cùng người được gom nhóm:
    chỉ tin cuối nhóm có avatar, góc bong bóng nối liền như Messenger.
  -->
  <div
    class="mi"
    :class="[isOwner ? 'mi--me' : 'mi--them', { 'mi--first': first, 'mi--last': last }]"
  >
    <div class="mi__avatar-slot">
      <img v-if="!isOwner && last" :src="(message.userSender && message.userSender.avatar) || avatar" alt="avatar" class="mi__avatar">
    </div>

    <div class="mi__body" :title="timeText">
      <template v-if="!message.isDeleted">
        <!-- Nhãn dán -->
        <img v-if="message.stickerUrl" :src="message.stickerUrl" alt="sticker" class="mi__sticker">

        <!-- Ảnh / video / tệp -->
        <div v-if="files.length" class="mi__files" :class="{ 'mi__files--grid': files.length > 1 }">
          <template v-for="(item, index) in files">
            <img
              v-if="item.type === 'IMAGE'"
              :key="`f-${index}`"
              :src="item.url"
              alt="photo"
              class="mi__media"
              @click="showImage(item, 'IMAGE')"
            >
            <video
              v-else-if="item.type === 'VIDEO'"
              :key="`f-${index}`"
              controls
              preload="metadata"
              class="mi__media"
            >
              <source :src="item.url" type="video/mp4">
            </video>
            <a v-else :key="`f-${index}`" target="_blank" rel="noopener" :href="item.url" class="mi__doc">
              <span class="mi__doc-icon"><a-icon type="file-text" /></span>
              <span class="min-w-0">
                <span class="mi__doc-name">{{ item.name }}</span>
                <span class="mi__doc-size">{{ item.size }}</span>
              </span>
            </a>
          </template>
        </div>

        <!-- Văn bản -->
        <!-- Viết liền một dòng: bong bóng dùng white-space: pre-wrap nên khoảng trắng thừa sẽ hiện ra -->
        <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
        <div v-if="message.message && message.message.length" class="mi__bubble text-content">{{ message.message.trim() }}</div>
      </template>
      <div v-else class="mi__bubble mi__bubble--deleted">
        <a-icon type="stop" /> {{ isOwner ? t('Bạn đã thu hồi một tin nhắn', 'You unsent a message') : t(`${senderName} đã thu hồi một tin nhắn`, `${senderName} unsent a message`) }}
      </div>
    </div>

    <!-- Thao tác với tin của mình -->
    <div v-if="isOwner && !message.isDeleted" class="mi__actions">
      <button type="button" class="mi__more" :aria-label="t('Tùy chọn tin nhắn', 'Message options')" @click="isOptionMessage = !isOptionMessage" @focusout="hiddenOption">
        <a-icon type="more" />
        <span v-if="isOptionMessage" class="mi__menu" role="menu">
          <span class="mi__menu-item" role="menuitem" @mousedown.prevent @click.stop="deleteMessage">
            <a-icon type="rollback" /> {{ t('Thu hồi tin nhắn', 'Unsend message') }}
          </span>
        </span>
      </button>
    </div>

    <MediaFile ref="mediaFile" :image="file" class="z-20" />
  </div>
</template>

<script>
import MediaFile from '../modal/MediaFile.vue'

export default {
  components: { MediaFile },
  props: {
    message: { type: Object, default: () => ({}) },
    isOwner: { type: Boolean, default: false },
    // Vị trí trong nhóm tin liên tiếp của cùng một người
    first: { type: Boolean, default: true },
    last: { type: Boolean, default: true }
  },
  data () {
    return { file: null, isOptionMessage: false }
  },
  computed: {
    avatar () { return this.$store.getters.avatar },
    files () { return Array.isArray(this.message.conversationFile) ? this.message.conversationFile : [] },
    senderName () { return (this.message.userSender && this.message.userSender.fullname) || '' },
    timeText () {
      if (!this.message.createdAt) { return '' }
      const d = new Date(this.message.createdAt)
      const pad = n => String(n).padStart(2, '0')
      return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
    }
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    showImage (item) {
      this.file = item
      this.$refs.mediaFile.show()
    },
    hiddenOption () {
      this.isOptionMessage = false
    },
    async deleteMessage () {
      this.isOptionMessage = false
      try {
        this.$store.commit('conversation/deleteMessage', this.message._id)
        await this.$api.conversation.deleteMessageByConversationUserId({ conversationUserId: this.message._id })
      } catch (err) {
        this.$toast.error(this.t('Không thu hồi được tin nhắn', 'Could not unsend the message'))
      }
    }
  }
}
</script>
