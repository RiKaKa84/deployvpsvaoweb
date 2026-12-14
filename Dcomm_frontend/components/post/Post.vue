<template>
  <article class="dc-card dpost">
    <!-- Đầu bài: avatar 40px, tên, thời gian · quyền riêng tư, nút ••• -->
    <header class="dpost__head">
      <div class="relative shrink-0" @mouseenter="upHere = true" @mouseleave="upHere = false">
        <nuxt-link :to="`/profile_detail/${owner._id}`" :aria-label="owner.fullname">
          <DAvatar :src="owner.avatar" :name="owner.fullname || ''" :size="40" />
        </nuxt-link>
        <div v-if="upHere" class="dpost__hovercard" :class="isDetail ? 'top-[90%]' : 'bottom-[90%]'">
          <UserView :user-id="post.ownerId" />
        </div>
      </div>
      <div class="dpost__who">
        <nuxt-link :to="`/profile_detail/${owner._id}`" class="dpost__name notranslate">
          {{ owner.fullname }}
        </nuxt-link>
        <div class="dpost__meta">
          <nuxt-link :to="`/post/${post._id}`" class="dpost__time" :title="fullTime(post.createdAt)">
            {{ timeAgo(post.createdAt) }}
          </nuxt-link>
          <span aria-hidden="true">·</span>
          <span :title="privacyMeta(post.privacy).label" class="inline-flex">
            <DIcon :name="privacyMeta(post.privacy).icon" :size="13" />
          </span>
        </div>
      </div>
      <div ref="menu" class="dpost__more">
        <button
          type="button"
          class="dpost__iconbtn"
          :aria-label="t('Tùy chọn bài viết', 'Post options')"
          :aria-expanded="isShowOptionPost ? 'true' : 'false'"
          @click="isShowOptionPost = !isShowOptionPost"
        >
          <DIcon name="ellipsis" />
        </button>
        <div v-if="isShowOptionPost" class="dpost__menu" role="menu">
          <button v-if="post.isOwner" type="button" class="dpost__menuitem" @click="run(showModalEdit)">
            <DIcon name="pencil" :size="18" />{{ t('Chỉnh sửa bài viết', 'Edit post') }}
          </button>
          <button v-if="post.isOwner" type="button" class="dpost__menuitem" @click="run(showModalStake)">
            <DIcon name="coins" :size="18" />{{ t('Stake token vào bài', 'Stake tokens') }}
          </button>
          <button v-if="!post.isOwner" type="button" class="dpost__menuitem" @click="run(reportPost)">
            <DIcon name="flag" :size="18" />{{ t('Báo cáo bài viết', 'Report post') }}
          </button>
          <button v-if="post.isOwner" type="button" class="dpost__menuitem dpost__menuitem--danger" @click="run(deletePost)">
            <DIcon name="trash-2" :size="18" />{{ t('Xóa bài viết', 'Delete post') }}
          </button>
        </div>
      </div>
    </header>

    <!-- Nội dung -->
    <div v-if="contentHtml" class="dpost__body">
      <div ref="contentPost" v-safe-html="contentHtml" class="text-content" :class="{ hideContent: isShowMoreContent }" />
      <button v-if="isShowMoreContent" type="button" class="dpost__seemore" @click="isShowMoreContent = false">
        {{ t('Xem thêm', 'See more') }}
      </button>
    </div>

    <!-- Ảnh / video: lưới 1/2/3/4+, ảnh thứ 4 hiện +N, bấm mở lightbox -->
    <div v-if="post.albums && post.albums.albumFileDetails && post.albums.albumFileDetails.length" class="dpost__media">
      <lightbox :items="post.albums.albumFileDetails.map(el => el.file)" class="w-full" />
    </div>

    <!-- Bài được chia sẻ -->
    <div v-if="post.type === PostType.SHARE && post.originPost" class="dpost__shared">
      <header class="dpost__head">
        <div class="relative shrink-0" @mouseenter="upHere2 = true" @mouseleave="upHere2 = false">
          <nuxt-link :to="`/profile_detail/${post.originPost.owner._id}`">
            <DAvatar :src="post.originPost.owner.avatar" :name="post.originPost.owner.fullname || ''" :size="36" />
          </nuxt-link>
          <div v-if="upHere2" class="dpost__hovercard" :class="isDetail ? 'top-[90%]' : 'bottom-[90%]'">
            <UserView :user-id="post.originPost.ownerId" />
          </div>
        </div>
        <div class="dpost__who">
          <nuxt-link :to="`/profile_detail/${post.originPost.owner._id}`" class="dpost__name notranslate">
            {{ post.originPost.owner.fullname }}
          </nuxt-link>
          <div class="dpost__meta">
            <nuxt-link :to="`/post/${post.originPost._id}`" class="dpost__time">
              {{ timeAgo(post.originPost.createdAt) }}
            </nuxt-link>
            <span aria-hidden="true">·</span>
            <DIcon :name="privacyMeta(post.originPost.privacy).icon" :size="13" />
          </div>
        </div>
      </header>
      <div v-if="post.originPost.normal && post.originPost.normal.content" class="dpost__body">
        <div ref="contentPostShare" v-safe-html="post.originPost.normal.content" class="text-content" :class="{ hideContent: isShowMoreContentShare }" />
        <button v-if="isShowMoreContentShare" type="button" class="dpost__seemore" @click="isShowMoreContentShare = false">
          {{ t('Xem thêm', 'See more') }}
        </button>
      </div>
      <div v-if="post.originPost.albums && post.originPost.albums.albumFileDetails && post.originPost.albums.albumFileDetails.length" class="dpost__media">
        <lightbox :items="post.originPost.albums.albumFileDetails.map(el => el.file)" class="w-full" />
      </div>
    </div>
    <div v-if="post.type === PostType.SHARE && !post.originPost" class="dpost__shared dpost__unavailable">
      <DIcon name="lock" :size="24" />
      <div>
        <b>{{ t('Nội dung này hiện không khả dụng', "This content isn't available right now") }}</b>
        <p>{{ t('Chủ bài viết có thể đã giới hạn người xem, đổi quyền riêng tư hoặc đã xóa bài.', 'The owner may have limited who can see it, changed its privacy or deleted it.') }}</p>
      </div>
    </div>

    <!-- Thống kê: cảm xúc bên trái; bình luận · chia sẻ · token bên phải -->
    <div v-if="countReaction || post.countComment || post.countShared || post.totalToken" class="dpost__stats">
      <span v-if="countReaction" class="dpost__rx" :title="reactionTitle">
        <span class="dpost__rx-icons">
          <span v-for="r in topReactions" :key="r.type" class="dpost__rx-icon">{{ r.emoji }}</span>
        </span>
        {{ countReaction }}
      </span>
      <span v-else />
      <span class="dpost__counts">
        <nuxt-link v-if="post.countComment" :to="`/post/${post._id}`">{{ post.countComment }} {{ t('bình luận', 'comments') }}</nuxt-link>
        <span v-if="post.countComment && (post.countShared || post.totalToken)" aria-hidden="true">·</span>
        <span v-if="post.countShared">{{ post.countShared }} {{ t('chia sẻ', 'shares') }}</span>
        <span v-if="post.countShared && post.totalToken" aria-hidden="true">·</span>
        <button v-if="post.totalToken" type="button" class="dpost__tokens" :title="t('Xem người đã tặng', 'See who tipped')" @click="$refs.donorsModal.show(post._id)">
          {{ formatNum(post.totalToken) }} token
        </button>
      </span>
    </div>

    <!-- 4 nút chia đều -->
    <div class="dpost__actions">
      <ReactionButton :post="post" :show-summary="false" />
      <nuxt-link :to="`/post/${post._id}`" class="dpost__act">
        <DIcon name="message-square" />{{ t('Bình luận', 'Comment') }}
      </nuxt-link>
      <button
        ref="tokenBtn"
        type="button"
        class="dpost__act dpost__act--token"
        :disabled="post.isOwner"
        :title="post.isOwner ? t('Không thể tự tặng token cho bài của mình', 'You cannot tip your own post') : t('Tặng token cho tác giả', 'Tip the author')"
        @click="showModalDonate"
      >
        <DIcon name="coins" />{{ t('Tặng token', 'Tip') }}
      </button>
      <button
        type="button"
        class="dpost__act"
        :disabled="post.privacy === PostPrivacy.ONLY_ME"
        :title="post.privacy === PostPrivacy.ONLY_ME ? t('Bài chỉ mình bạn xem nên không chia sẻ được', 'Only-me posts cannot be shared') : ''"
        @click="showModalShare"
      >
        <DIcon name="forward" />{{ t('Chia sẻ', 'Share') }}
      </button>
    </div>

    <!-- Bình luận: trên bảng tin chỉ hiện 2 bình luận mới nhất -->
    <Comment class="dpost__comments" :post-id="post._id" :comments="visibleComments" />
    <nuxt-link v-if="hiddenCommentCount > 0" :to="`/post/${post._id}`" class="dpost__morecmt">
      {{ t(`Xem thêm ${hiddenCommentCount} bình luận`, `View ${hiddenCommentCount} more comments`) }}
    </nuxt-link>

    <confirm-dialogue ref="confirmDialogue" />
    <SharePost v-if="isShareModal" class="w-full h-full top-0 left-0" :post-share="post.type === 'NORMAL' ? post : post.originPost" @hiddenShareModal="isShareModal = false" />
    <EditPost v-if="isEditModal" :post="post" @hiddenEditModal="hiddenEditModal" />
    <StakeToken ref="stakeToken" />
    <DonateModal ref="donateModal" />
    <DonorsModal ref="donorsModal" />
    <ReportModal v-if="isReportModal" :post-id="post._id" @hiddenReport="isReportModal = false" />
  </article>
</template>

<script>
import Comment from '../comment/Comment.vue'
import Lightbox from '../lightbox/Lightbox.vue'
import UserView from '../friends/UserView.vue'
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'
import ReportModal from './ReportModal.vue'
import ReactionButton from './ReactionButton.vue'
import StakeToken from '@/components/modal/StakeToken.vue'
import ConfirmDialogue from '@/components/modal/ConfirmDialogue.vue'
import SharePost from '~/components/modal/SharePost.vue'
import EditPost from '@/components/modal/EditPost.vue'
import DonateModal from '@/components/token/DonateModal.vue'
import DonorsModal from '@/components/token/DonorsModal.vue'
import { PostPrivacy, PostType } from '~/constants/post'
import { REACTIONS } from '~/constants/reaction'

export default {
  components: { Lightbox, Comment, ConfirmDialogue, SharePost, EditPost, UserView, StakeToken, ReportModal, ReactionButton, DIcon, DAvatar, DonateModal, DonorsModal },
  props: {
    post: { type: Object, default: () => ({}) },
    commentList: { type: Array, default: () => [], required: false }
  },
  data: () => ({
    upHere: false,
    upHere2: false,
    PostPrivacy,
    PostType,
    isShowOptionPost: false,
    isShowMoreContent: false,
    isShowMoreContentShare: false,
    isShareModal: false,
    isEditModal: false,
    isReportModal: false
  }),
  computed: {
    owner () { return this.post.owner || {} },
    isDetail () { return this.$route.path.split('/')[1] === 'post' },
    contentHtml () {
      const p = this.post
      if (p.type === 'NORMAL' && p.normal && p.normal.content) { return p.normal.content }
      if (p.type === 'SHARE' && p.shared && p.shared.content) { return p.shared.content }
      return ''
    },
    countReaction () { return this.post.countReaction || 0 },
    topReactions () {
      const stats = this.post.reactionStats || {}
      const list = REACTIONS.filter(r => stats[r.type] > 0).sort((a, b) => stats[b.type] - stats[a.type]).slice(0, 3)
      return list.length ? list : (this.countReaction ? [REACTIONS[0]] : [])
    },
    reactionTitle () {
      const stats = this.post.reactionStats || {}
      return REACTIONS.filter(r => stats[r.type] > 0).map(r => `${r.emoji} ${this.t(r.vi, r.en)}: ${stats[r.type]}`).join('\n')
    },
    allComments () {
      return this.isDetail ? this.commentList : (this.post.comments || [])
    },
    visibleComments () {
      if (this.isDetail) { return this.commentList }
      return [...this.allComments]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 2)
        .reverse()
    },
    hiddenCommentCount () {
      if (this.isDetail) { return 0 }
      const total = Math.max(this.post.countComment || 0, this.allComments.length)
      return Math.max(0, total - this.visibleComments.length)
    }
  },
  mounted () {
    document.addEventListener('click', this.onDocClick, true)
    this.$nextTick(() => {
      if (this.$refs.contentPost && this.$refs.contentPost.clientHeight > 160) { this.isShowMoreContent = true }
      if (this.$refs.contentPostShare && this.$refs.contentPostShare.clientHeight > 160) { this.isShowMoreContentShare = true }
    })
  },
  beforeDestroy () {
    document.removeEventListener('click', this.onDocClick, true)
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    formatNum (n) { return new Intl.NumberFormat('vi-VN').format(Number(n) || 0) },
    onDocClick (e) {
      if (this.isShowOptionPost && this.$refs.menu && !this.$refs.menu.contains(e.target)) {
        this.isShowOptionPost = false
      }
    },
    run (fn) {
      this.isShowOptionPost = false
      fn()
    },
    privacyMeta (p) {
      if (p === PostPrivacy.FRIENDS) { return { icon: 'users', label: this.t('Bạn bè', 'Friends') } }
      if (p === PostPrivacy.ONLY_ME) { return { icon: 'lock', label: this.t('Chỉ mình tôi', 'Only me') } }
      return { icon: 'globe', label: this.t('Mọi người', 'Everyone') }
    },
    reportPost () {
      this.isReportModal = true
    },
    errMsg (error) {
      const m = error && error.data && error.data.message
      return Array.isArray(m) ? m[0] : (m || this.t('Lỗi hệ thống.', 'System error.'))
    },
    async showModalDonate () {
      if (this.post.isOwner) { return }
      // Modal tặng token: số dư, mức nhanh, lời nhắn, chống bấm 2 lần (idempotency key)
      const r = await this.$refs.donateModal.show(this.post)
      if (r && r.amount) {
        this.$store.commit('post/tokenPost', { postId: this.post._id, token: r.amount })
        this.flyCoins()
        this.$toast.success(this.t(`Đã tặng ${r.amount} token cho ${this.owner.fullname || 'tác giả'}`, `You tipped ${r.amount} tokens`), { timeout: 2000 })
      }
    },
    /** Hiệu ứng đồng xu bay lên từ nút "Tặng token" */
    flyCoins () {
      const btn = this.$refs.tokenBtn
      if (!btn || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { return }
      for (let i = 0; i < 7; i++) {
        const c = document.createElement('span')
        c.className = 'coin-fly'
        c.style.left = `${35 + Math.random() * 30}%`
        c.style.setProperty('--dx', `${(Math.random() - 0.5) * 80}px`)
        c.style.animationDelay = `${i * 60}ms`
        btn.appendChild(c)
        setTimeout(() => c.remove(), 1300)
      }
    },
    async showModalStake () {
      try {
        const amount = await this.$refs.stakeToken.show({
          title: this.t('Stake token vào bài viết này?', 'Stake tokens on this post?'),
          okButton: 'Stake'
        })
        if (amount) {
          await this.$api.token.stakeToken({ postId: this.post._id, quantityToken: amount })
          this.$store.commit('post/tokenPost', { postId: this.post._id, token: amount })
          this.$store.dispatch('fetchTokenBalance')
          this.$toast.success(this.t('Stake thành công.', 'Staked.'), { timeout: 1500 })
        }
      } catch (error) {
        this.$toast.error(this.errMsg(error), { timeout: 2000 })
      }
    },
    showModalShare () {
      if (this.post.privacy === PostPrivacy.ONLY_ME) { return }
      this.isShareModal = true
    },
    showModalEdit () {
      this.isEditModal = true
    },
    hiddenEditModal () {
      this.isEditModal = false
      this.$emit('fetchPostEdited', true)
    },
    fullTime (time) {
      return time ? this.$dayjs(time).format('HH:mm DD/MM/YYYY') : ''
    },
    timeAgo (time) {
      const diff = (Date.now() - new Date(time).getTime()) / 1000
      if (!Number.isFinite(diff)) { return '' }
      if (diff < 60) { return this.t('Vừa xong', 'Just now') }
      if (diff < 3600) {
        const m = Math.floor(diff / 60)
        return this.t(`${m} phút trước`, `${m} min ago`)
      }
      if (diff < 86400) {
        const h = Math.floor(diff / 3600)
        return this.t(`${h} giờ trước`, `${h} h ago`)
      }
      if (diff < 7 * 86400) {
        const d = Math.floor(diff / 86400)
        return this.t(`${d} ngày trước`, `${d} days ago`)
      }
      return this.$dayjs(time).format('DD/MM/YYYY')
    },
    async deletePost () {
      try {
        const ok = await this.$refs.confirmDialogue.show({
          title: this.t('Xóa bài viết?', 'Delete post?'),
          message: this.t('Bạn chắc chắn muốn xóa bài viết này? Không thể hoàn tác.', 'Are you sure you want to delete this post? It cannot be undone.'),
          okButton: this.t('Xóa', 'Delete')
        })
        if (ok) {
          await this.$api.post.deletePostById(this.post._id)
          this.$store.commit('post/deletePost', this.post._id)
          this.$store.commit('post/deletePostSearch', this.post._id)
          this.$store.commit('post/deletePostProfile', this.post._id)
          this.$toast.success(this.t('Đã xóa bài viết', 'Post deleted'), { timeout: 1500 })
        }
      } catch (err) {
        this.$toast.error(this.errMsg(err), { timeout: 2000 })
      }
    }
  }
}
</script>

<style lang="scss">
.dpost {
  position: relative;
  padding: 16px 16px 8px;
  margin-bottom: 12px;
  color: var(--text);
  font-size: 15px;
}
.dpost__head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dpost__hovercard {
  position: absolute;
  z-index: 50;
}
.dpost__who {
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}
.dpost__name {
  display: block;
  font-weight: 600;
  font-size: 15px;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  &:hover {
    color: var(--text);
    text-decoration: underline;
  }
}
.dpost__meta {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
  font-size: 13px;
  color: var(--text-2);
}
.dpost__time {
  color: var(--text-2);
  &:hover {
    color: var(--text-2);
    text-decoration: underline;
  }
}
.dpost__more {
  position: relative;
  align-self: flex-start;
}
.dpost__iconbtn {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  transition: background-color var(--ease);
  &:hover {
    background: var(--card-hover);
    color: var(--text);
  }
}
.dpost__menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 30;
  width: 240px;
  padding: 6px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow);
}
.dpost__menuitem {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  &:hover {
    background: var(--card-hover);
  }
  &--danger {
    color: var(--danger);
  }
}
.dpost__body {
  margin-top: 10px;
  font-size: 15px;
  line-height: 1.5;
  color: var(--text);
  .text-content {
    overflow-wrap: anywhere;
  }
  a {
    color: var(--primary);
  }
}
.dpost__seemore {
  border: 0;
  background: transparent;
  padding: 0;
  margin-top: 2px;
  color: var(--text-2);
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  &:hover {
    text-decoration: underline;
  }
}
.dpost__media {
  margin: 10px -16px 0;
  overflow: hidden;
  max-height: 640px;
  background: var(--input);
}
.dpost__shared {
  margin-top: 10px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  .dpost__media {
    margin: 10px -12px -12px;
    border-radius: 0 0 10px 10px;
  }
}
.dpost__unavailable {
  display: flex;
  gap: 12px;
  color: var(--text-2);
  b {
    color: var(--text);
    font-weight: 600;
  }
  p {
    margin: 2px 0 0;
    font-size: 13px;
  }
}
.dpost__stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 2px 8px;
  font-size: 13px;
  color: var(--text-2);
  a {
    color: var(--text-2);
    &:hover {
      color: var(--text-2);
      text-decoration: underline;
    }
  }
}
.dpost__rx {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dpost__rx-icons {
  display: inline-flex;
}
.dpost__rx-icon {
  width: 20px;
  height: 20px;
  margin-left: -4px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  background: var(--card);
  box-shadow: 0 0 0 2px var(--card);
  &:first-child {
    margin-left: 0;
  }
}
.dpost__counts {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.dpost__tokens {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--token);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  &:hover {
    text-decoration: underline;
  }
}
.dpost__act--token {
  position: relative;
  overflow: visible;
}
.coin-fly {
  position: absolute;
  bottom: 50%;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fde68a, var(--token) 60%, #b45309);
  box-shadow: 0 0 0 1px rgba(180, 83, 9, 0.4);
  pointer-events: none;
  animation: coin-fly 1s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
  z-index: 5;
}
@keyframes coin-fly {
  0% {
    transform: translate(0, 0) scale(0.6);
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  100% {
    transform: translate(var(--dx), -90px) scale(1);
    opacity: 0;
  }
}
.dpost__actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding: 4px 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.dpost__act,
.dpost__actions .rx-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 36px;
  padding: 0 6px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--ease), color var(--ease);
  &:hover:not(:disabled) {
    background: var(--card-hover);
    color: var(--text-2);
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}
.dpost__act--token:hover:not(:disabled) {
  color: var(--token);
}
.dpost__actions .rx {
  min-width: 0;
}
.dpost__actions .rx-btn--active {
  color: var(--primary);
}
.dpost__comments {
  margin-top: 8px;
  background: transparent !important;
}
.dpost__morecmt {
  display: inline-block;
  margin: 2px 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-2);
  &:hover {
    color: var(--text);
    text-decoration: underline;
  }
}
.hideContent {
  overflow: hidden;
  max-height: 160px;
}
.text-content {
  overflow-wrap: break-word;
}
.mention-user {
  background: transparent;
  color: var(--primary);
}
@media (max-width: 480px) {
  .dpost__act,
  .dpost__actions .rx-btn {
    font-size: 13px;
    gap: 4px;
  }
  .dpost__act .d-icon {
    width: 18px;
    height: 18px;
  }
}
</style>
