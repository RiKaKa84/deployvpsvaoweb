<template>
  <div>
    <!-- Thẻ số liệu: bấm để lọc nhanh -->
    <div class="adm-stats">
      <button
        v-for="c in statCards"
        :key="c.key"
        type="button"
        class="adm-card adm-stat"
        :class="{ 'adm-stat--active': role === c.role }"
        @click="setRole(c.role)"
      >
        <div>
          <p class="adm-stat__label">
            {{ c.label }}
          </p>
          <p class="adm-stat__value">
            {{ c.value }}
          </p>
          <p class="adm-stat__sub">
            {{ c.sub }}
          </p>
        </div>
        <span class="adm-stat__icon" :style="{ background: c.bg, color: c.color }">
          <a-icon :type="c.icon" />
        </span>
      </button>
    </div>

    <div class="adm-card">
      <!-- Tìm kiếm & lọc -->
      <div class="adm-toolbar">
        <div class="flex flex-wrap items-center gap-3">
          <label class="adm-search">
            <a-icon type="search" />
            <input v-model="keyword" type="search" :placeholder="t('Tìm theo tên hoặc email', 'Search by name or email')" @input="onSearch">
          </label>
          <div class="adm-seg" role="tablist">
            <button
              v-for="f in filters"
              :key="f.role"
              type="button"
              role="tab"
              class="adm-seg__btn"
              :class="{ 'adm-seg__btn--active': role === f.role }"
              :aria-selected="role === f.role ? 'true' : 'false'"
              @click="setRole(f.role)"
            >
              {{ f.label }}
            </button>
          </div>
        </div>
        <button type="button" class="adm-btn adm-btn--primary" @click="openGrant">
          <a-icon type="crown" /> {{ t('Cấp quyền quản trị', 'Grant admin role') }}
        </button>
      </div>

      <a-table
        :data-source="rows"
        :columns="columns"
        :row-key="r => r._id"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 860 }"
        @change="onTableChange"
      >
        <template slot="person" slot-scope="text, r">
          <div class="adm-person">
            <img :src="r.avatar" alt="avatar" class="adm-person__avatar" @click="previewAvatar(r.avatar)">
            <div class="min-w-0">
              <p class="adm-person__name">
                <span class="notranslate">{{ r.fullname }}</span>
                <span v-if="r._id === meId" class="adm-badge adm-badge--me">{{ t('Bạn', 'You') }}</span>
              </p>
              <p class="adm-person__mail notranslate">
                {{ r.email }}
              </p>
            </div>
          </div>
        </template>
        <template slot="gender" slot-scope="text, r">
          <span class="adm-muted">{{ genderLabel(r.gender) }}</span>
        </template>
        <template slot="roles" slot-scope="text, r">
          <div class="flex flex-wrap gap-1">
            <span v-if="r.isAdmin" class="adm-badge adm-badge--admin"><a-icon type="crown" /> {{ t('Quản trị viên', 'Admin') }}</span>
            <span v-if="r.isBanned" class="adm-badge adm-badge--banned"><a-icon type="stop" /> {{ t('Đã khóa', 'Banned') }}</span>
            <span v-if="!r.isAdmin && !r.isBanned" class="adm-badge adm-badge--user">{{ t('Người dùng', 'User') }}</span>
          </div>
        </template>
        <template slot="token" slot-scope="text, r">
          {{ (r.token && r.token.currentTotal) || 0 }}
        </template>
        <template slot="joined" slot-scope="text, r">
          <span class="adm-muted">{{ formatDate(r.createdAt) }}</span>
        </template>
        <template slot="actions" slot-scope="text, r">
          <a-dropdown :trigger="['click']" placement="bottomRight">
            <button type="button" class="adm-btn adm-btn--sm" :aria-label="t('Thao tác', 'Actions')">
              {{ t('Thao tác', 'Actions') }} <a-icon type="down" />
            </button>
            <a-menu slot="overlay" @click="e => onAction(e.key, r)">
              <a-menu-item key="profile">
                <a-icon type="user" /> {{ t('Xem trang cá nhân', 'View profile') }}
              </a-menu-item>
              <a-menu-divider />
              <a-menu-item v-if="!r.isAdmin" key="grant" :disabled="r._id === meId || r.isBanned">
                <a-icon type="crown" /> {{ t('Cấp quyền quản trị', 'Grant admin role') }}
              </a-menu-item>
              <a-menu-item v-else key="revoke" :disabled="r._id === meId">
                <a-icon type="user-delete" /> {{ t('Thu hồi quyền quản trị', 'Revoke admin role') }}
              </a-menu-item>
              <a-menu-item v-if="!r.isBanned" key="ban" :disabled="r._id === meId">
                <a-icon type="stop" /> {{ t('Khóa tài khoản', 'Ban account') }}
              </a-menu-item>
              <a-menu-item v-else key="unban">
                <a-icon type="unlock" /> {{ t('Mở khóa tài khoản', 'Unban account') }}
              </a-menu-item>
              <a-menu-divider />
              <a-menu-item key="delete" :disabled="r._id === meId" class="adm-menu-danger">
                <a-icon type="delete" /> {{ t('Xóa tài khoản', 'Delete account') }}
              </a-menu-item>
            </a-menu>
          </a-dropdown>
        </template>
      </a-table>
    </div>

    <!-- Cấp quyền quản trị theo tên / email -->
    <a-modal
      :visible="grant.visible"
      :title="t('Cấp quyền quản trị', 'Grant admin role')"
      :footer="null"
      :width="520"
      @cancel="grant.visible = false"
    >
      <p class="grant-hint">
        {{ t('Tìm tài khoản theo tên hoặc email. Quản trị viên được xem nhật ký bảo mật, xử lý báo cáo, khóa và xóa tài khoản.', 'Find an account by name or email. Admins can view security logs, handle reports, ban and delete accounts.') }}
      </p>
      <a-input
        v-model="grant.q"
        size="large"
        allow-clear
        :placeholder="t('Nhập tên hoặc email...', 'Type a name or email...')"
        @change="onGrantSearch"
      >
        <a-icon slot="prefix" type="search" />
      </a-input>
      <div class="grant-list">
        <a-spin :spinning="grant.loading">
          <p v-if="!grant.q.trim()" class="grant-empty">
            {{ t('Nhập ít nhất 2 ký tự để tìm.', 'Type at least 2 characters to search.') }}
          </p>
          <p v-else-if="!grant.results.length && !grant.loading" class="grant-empty">
            {{ t('Không tìm thấy tài khoản phù hợp (hoặc tài khoản đã là quản trị viên).', 'No matching account (or it is already an admin).') }}
          </p>
          <div v-for="u in grant.results" :key="u._id" class="grant-item">
            <img :src="u.avatar" alt="avatar">
            <div class="min-w-0 flex-1">
              <p class="grant-item__name notranslate">
                {{ u.fullname }}
              </p>
              <p class="grant-item__mail notranslate">
                {{ u.email }}
              </p>
            </div>
            <a-button type="primary" size="small" :loading="grant.busy === u._id" @click="confirmRole(u, 'ADMIN', true)">
              {{ t('Cấp quyền', 'Grant') }}
            </a-button>
          </div>
        </a-spin>
      </div>
    </a-modal>

    <ShowSingle ref="showAvatar" :image="avatar" class="top-0 left-0" />
  </div>
</template>

<script>
import ShowSingle from '~/components/modal/ShowSingle.vue'

const PAGE_SIZE = 10

export default {
  name: 'UserManager',
  components: { ShowSingle },
  data () {
    return {
      rows: [],
      loading: false,
      summary: { total: 0, admins: 0, banned: 0, newThisWeek: 0 },
      role: '',
      keyword: '',
      page: 1,
      total: 0,
      meId: '',
      avatar: '',
      grant: { visible: false, q: '', results: [], loading: false, busy: '' }
    }
  },
  computed: {
    filters () {
      const t = this.t
      return [
        { role: '', label: t('Tất cả', 'All') },
        { role: 'ADMIN', label: t('Quản trị viên', 'Admins') },
        { role: 'USER', label: t('Người dùng', 'Users') },
        { role: 'BANNED', label: t('Bị khóa', 'Banned') }
      ]
    },
    statCards () {
      const t = this.t
      const s = this.summary
      return [
        { key: 'total', role: '', label: t('Tổng người dùng', 'Total users'), value: s.total, sub: t(`+${s.newThisWeek} trong 7 ngày`, `+${s.newThisWeek} in 7 days`), icon: 'team', bg: 'rgba(79,70,229,.12)', color: '#6366f1' },
        { key: 'admins', role: 'ADMIN', label: t('Quản trị viên', 'Admins'), value: s.admins, sub: t('Có quyền quản lý hệ thống', 'Can manage the system'), icon: 'crown', bg: 'rgba(217,119,6,.12)', color: '#d97706' },
        { key: 'users', role: 'USER', label: t('Người dùng thường', 'Regular users'), value: Math.max(0, s.total - s.admins - s.banned), sub: t('Đang hoạt động bình thường', 'Active accounts'), icon: 'user', bg: 'rgba(22,163,74,.12)', color: '#16a34a' },
        { key: 'banned', role: 'BANNED', label: t('Bị khóa', 'Banned'), value: s.banned, sub: t('Không thể đăng nhập', 'Cannot sign in'), icon: 'stop', bg: 'rgba(220,38,38,.12)', color: '#dc2626' }
      ]
    },
    columns () {
      const t = this.t
      return [
        { title: t('Người dùng', 'User'), key: 'person', scopedSlots: { customRender: 'person' } },
        { title: t('Giới tính', 'Gender'), key: 'gender', width: 110, scopedSlots: { customRender: 'gender' } },
        { title: t('Vai trò', 'Role'), key: 'roles', width: 190, scopedSlots: { customRender: 'roles' } },
        { title: 'Token', key: 'token', width: 90, scopedSlots: { customRender: 'token' } },
        { title: t('Ngày tham gia', 'Joined'), key: 'joined', width: 140, scopedSlots: { customRender: 'joined' } },
        { title: '', key: 'actions', width: 130, align: 'right', scopedSlots: { customRender: 'actions' } }
      ]
    },
    pagination () {
      return {
        current: this.page,
        pageSize: PAGE_SIZE,
        total: this.total,
        showTotal: total => this.t(`${total} tài khoản`, `${total} accounts`)
      }
    }
  },
  async created () {
    try {
      const me = await this.$api.user.getMe()
      this.meId = (me && me.data && me.data.user && me.data.user._id) || ''
    } catch (e) {}
    await this.load()
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    async load () {
      this.loading = true
      try {
        const res = await this.$api.admin.listUsers({ page: this.page, limit: PAGE_SIZE, sort: 'DESC', keyword: this.keyword.trim(), role: this.role })
        this.rows = res.data.listUser || []
        this.total = (res.data.pageDetail && res.data.pageDetail.totalDocs) || 0
        if (res.data.summary) { this.summary = res.data.summary }
      } catch (e) {
        this.$toast.error(this.t('Không tải được danh sách người dùng', 'Could not load users'))
      } finally {
        this.loading = false
      }
    },
    onSearch () {
      clearTimeout(this.searchTimer)
      this.searchTimer = setTimeout(() => { this.page = 1; this.load() }, 400)
    },
    setRole (role) {
      if (this.role === role) { return }
      this.role = role
      this.page = 1
      this.load()
    },
    onTableChange (pag) {
      this.page = pag.current
      this.load()
    },
    genderLabel (g) {
      const v = String(g || '').toUpperCase()
      if (v === 'MALE') { return this.t('Nam', 'Male') }
      if (v === 'FEMALE') { return this.t('Nữ', 'Female') }
      return this.t('Khác', 'Other')
    },
    formatDate (d) {
      if (!d) { return '—' }
      const x = new Date(d)
      return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`
    },
    previewAvatar (url) {
      this.avatar = url
      this.$refs.showAvatar.show()
    },
    onAction (key, r) {
      if (key === 'profile') { this.$router.push(`/profile_detail/${r._id}`) }
      if (key === 'grant') { this.confirmRole(r, 'ADMIN', true) }
      if (key === 'revoke') { this.confirmRole(r, 'ADMIN', false) }
      if (key === 'ban') { this.confirmRole(r, 'BANNED', true) }
      if (key === 'unban') { this.confirmRole(r, 'BANNED', false) }
      if (key === 'delete') { this.confirmDelete(r) }
    },
    confirmRole (u, role, enabled) {
      const t = this.t
      const name = u.fullname || u.email
      const texts = {
        'ADMIN:true': [t(`Cấp quyền quản trị cho ${name}?`, `Grant admin role to ${name}?`), t('Người này sẽ truy cập được trang quản trị: xem nhật ký bảo mật, xử lý báo cáo, khóa và xóa tài khoản.', 'This person will get access to the admin panel: security logs, reports, banning and deleting accounts.'), t('Cấp quyền', 'Grant'), 'primary', t('Đã cấp quyền quản trị', 'Admin role granted')],
        'ADMIN:false': [t(`Thu hồi quyền quản trị của ${name}?`, `Revoke admin role from ${name}?`), t('Người này sẽ trở lại là người dùng thường ở lần tải trang kế tiếp.', 'This person becomes a regular user on their next page load.'), t('Thu hồi', 'Revoke'), 'danger', t('Đã thu hồi quyền quản trị', 'Admin role revoked')],
        'BANNED:true': [t(`Khóa tài khoản ${name}?`, `Ban ${name}?`), t('Người dùng bị đăng xuất khỏi mọi thiết bị và không thể đăng nhập lại cho đến khi được mở khóa.', 'The user is signed out everywhere and cannot sign in until unbanned.'), t('Khóa', 'Ban'), 'danger', t('Đã khóa tài khoản', 'Account banned')],
        'BANNED:false': [t(`Mở khóa tài khoản ${name}?`, `Unban ${name}?`), t('Người dùng có thể đăng nhập lại bình thường.', 'The user can sign in again.'), t('Mở khóa', 'Unban'), 'primary', t('Đã mở khóa tài khoản', 'Account unbanned')]
      }
      const [title, content, okText, okType, done] = texts[`${role}:${enabled}`]
      this.$confirm({
        title,
        content,
        okText,
        okType,
        cancelText: t('Hủy', 'Cancel'),
        onOk: async () => {
          this.grant.busy = u._id
          try {
            await this.$api.security.setRole({ userId: u._id, role, enabled })
            this.$toast.success(done)
            if (this.grant.visible) { this.searchGrant() }
            await this.load()
          } catch (e) {
            const msg = e && e.response && e.response.data && e.response.data.message
            this.$toast.error(Array.isArray(msg) ? msg[0] : (msg || t('Thao tác thất bại', 'Action failed')))
          } finally {
            this.grant.busy = ''
          }
        }
      })
    },
    confirmDelete (u) {
      const t = this.t
      this.$confirm({
        title: t(`Xóa tài khoản ${u.fullname || u.email}?`, `Delete ${u.fullname || u.email}?`),
        content: t('Tài khoản được chuyển vào Thùng rác, có thể khôi phục lại ở đó.', 'The account moves to the Recycle bin and can be restored there.'),
        okText: t('Xóa', 'Delete'),
        okType: 'danger',
        cancelText: t('Hủy', 'Cancel'),
        onOk: async () => {
          try {
            await this.$api.admin.deleteUser({ deleteUserId: u._id })
            this.$toast.success(t('Đã xóa tài khoản', 'Account deleted'))
            await this.load()
          } catch (e) {
            this.$toast.error(t('Thao tác thất bại', 'Action failed'))
          }
        }
      })
    },
    openGrant () {
      this.grant.visible = true
      this.grant.q = ''
      this.grant.results = []
    },
    onGrantSearch () {
      clearTimeout(this.grantTimer)
      this.grantTimer = setTimeout(this.searchGrant, 350)
    },
    async searchGrant () {
      const q = (this.grant.q || '').trim()
      if (q.length < 2) { this.grant.results = []; return }
      this.grant.loading = true
      try {
        const res = await this.$api.admin.listUsers({ page: 1, limit: 6, keyword: q, role: 'USER' })
        this.grant.results = res.data.listUser || []
      } catch (e) {
        this.grant.results = []
      } finally {
        this.grant.loading = false
      }
    }
  }
}
</script>

<style lang="scss">
.grant-hint { margin: 0 0 12px; color: #6b7280; font-size: 13px; }
.grant-list { margin-top: 12px; min-height: 80px; }
.grant-empty { margin: 16px 0; text-align: center; color: #9ca3af; font-size: 13px; }
.grant-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}
.grant-item:last-child { border-bottom: 0; }
.grant-item img { width: 38px; height: 38px; border-radius: 9999px; object-fit: cover; }
.grant-item__name { margin: 0; font-weight: 600; }
.grant-item__mail { margin: 0; font-size: 13px; color: #6b7280; word-break: break-all; }
.adm-menu-danger:not(.ant-dropdown-menu-item-disabled) { color: #dc2626 !important; }
</style>
