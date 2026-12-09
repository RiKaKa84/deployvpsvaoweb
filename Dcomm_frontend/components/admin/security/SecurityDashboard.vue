<template>
  <div class="sec-admin flex flex-col gap-5">
    <!-- Thanh tiêu đề -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <a-icon type="safety-certificate" class="text-indigo-600" /> Nhật ký bảo mật
        </h1>
        <p class="text-sm text-gray-500">
          Sự kiện xác thực, phân quyền và tấn công bị chặn · cập nhật {{ updatedText }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <a-radio-group v-model="hours" button-style="solid" size="small" @change="loadStats">
          <a-radio-button :value="24">
            24 giờ
          </a-radio-button>
          <a-radio-button :value="168">
            7 ngày
          </a-radio-button>
          <a-radio-button :value="720">
            30 ngày
          </a-radio-button>
        </a-radio-group>
        <a-button size="small" icon="reload" :loading="loadingStats" @click="refreshAll">
          Làm mới
        </a-button>
      </div>
    </div>

    <!-- Thẻ thống kê -->
    <div class="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      <div v-for="c in cards" :key="c.key" class="card p-4 cursor-pointer hover:shadow-md transition" @click="filterBy(c.event)">
        <div class="flex items-center justify-between">
          <span class="text-xs text-gray-500">{{ c.label }}</span>
          <span class="w-8 h-8 rounded-lg flex items-center justify-center" :style="{ background: c.color + '1f', color: c.color }">
            <a-icon :type="c.icon" />
          </span>
        </div>
        <p class="text-2xl font-bold mt-2" :style="{ color: c.value && c.alert ? c.color : '#1f2937' }">
          {{ loadingStats ? '…' : c.value }}
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <!-- Biểu đồ -->
      <div class="card p-4 xl:col-span-2">
        <div class="flex items-center justify-between mb-2">
          <h2 class="card-title mb-0">
            Đăng nhập thành công và mối đe dọa theo {{ stats.unit === 'day' ? 'ngày' : 'giờ' }}
          </h2>
          <div class="flex gap-3 text-xs text-gray-500">
            <span class="flex items-center gap-1"><i class="legend" style="background:#6366f1" /> Thành công</span>
            <span class="flex items-center gap-1"><i class="legend" style="background:#ef4444" /> Mối đe dọa</span>
          </div>
        </div>
        <client-only>
          <BarChart v-if="chartData" :data="chartData" :options="chartOptions" class="h-[260px]" />
        </client-only>
        <p v-if="!loadingStats && !(stats.timeline || []).length" class="text-center text-sm text-gray-400 py-10">
          Chưa có sự kiện trong khoảng thời gian này.
        </p>
      </div>

      <!-- Trạng thái hệ thống -->
      <div class="card p-4">
        <h2 class="card-title">
          Trạng thái hệ thống
        </h2>
        <ul class="text-sm space-y-2">
          <li class="flex justify-between">
            <span class="text-gray-500">API</span>
            <span class="status" :class="system.api === 'ok' ? 'ok' : 'bad'">{{ system.api === 'ok' ? 'Hoạt động' : 'Lỗi' }}</span>
          </li>
          <li class="flex justify-between">
            <span class="text-gray-500">MongoDB</span>
            <span class="status" :class="system.db === 'up' ? 'ok' : 'bad'">{{ system.db === 'up' ? 'Kết nối' : 'Mất kết nối' }}</span>
          </li>
          <li class="flex justify-between">
            <span class="text-gray-500">Thời gian chạy</span><span class="font-medium">{{ uptimeText }}</span>
          </li>
          <li class="flex justify-between">
            <span class="text-gray-500">Bộ nhớ backend</span><span class="font-medium">{{ system.memoryMB || '—' }} MB</span>
          </li>
          <li class="flex justify-between">
            <span class="text-gray-500">Người dùng / Bài viết</span>
            <span class="font-medium">{{ system.counts ? system.counts.users : '—' }} / {{ system.counts ? system.counts.posts : '—' }}</span>
          </li>
          <li class="pt-2 border-t">
            <div class="flex justify-between">
              <span class="text-gray-500">Sao lưu gần nhất</span>
              <span v-if="backup.latest" class="status" :class="backupFresh ? 'ok' : 'warn'">{{ timeAgo(backup.latest.time) }}</span>
              <span v-else class="status warn">Chưa có</span>
            </div>
            <p v-if="backup.latest" class="text-xs text-gray-400 mt-1">
              {{ backup.latest.name }} · {{ backup.latest.sizeMB }} MB · tổng {{ backup.total }} bản
            </p>
          </li>
        </ul>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="card p-4">
        <h2 class="card-title">
          IP đáng ngờ nhiều nhất
        </h2>
        <div v-if="!(stats.topIps || []).length" class="empty">
          Không có IP đáng ngờ.
        </div>
        <ul v-else class="divide-y">
          <li v-for="ip in stats.topIps" :key="ip.ip" class="flex items-center justify-between py-2 text-sm">
            <div>
              <a class="font-mono text-indigo-600" @click="filters.ip = ip.ip; search()">{{ ip.ip }}</a>
              <span v-if="ip.country" class="text-gray-400 ml-2">{{ country(ip.country) }}</span>
              <div class="flex flex-wrap gap-1 mt-1">
                <a-tag v-for="e in ip.events" :key="e" :color="tagColor(e)" class="text-[11px]">
                  {{ label(e) }}
                </a-tag>
              </div>
            </div>
            <span class="font-semibold text-red-500">{{ ip.count }}</span>
          </li>
        </ul>
      </div>
      <div class="card p-4">
        <h2 class="card-title">
          Tài khoản bị dò mật khẩu nhiều nhất
        </h2>
        <div v-if="!(stats.topEmails || []).length" class="empty">
          Không có lần đăng nhập thất bại.
        </div>
        <ul v-else class="divide-y">
          <li v-for="m in stats.topEmails" :key="m.email" class="flex items-center justify-between py-2 text-sm">
            <a class="text-indigo-600 truncate" @click="filters.email = m.email; filters.event = 'LOGIN_FAILED'; search()">{{ m.email }}</a>
            <span class="font-semibold text-orange-500">{{ m.count }} lần</span>
          </li>
        </ul>
      </div>
    </div>

    <!-- Bảng sự kiện -->
    <div class="card p-4">
      <div class="flex flex-wrap items-end gap-2 mb-3">
        <h2 class="card-title mb-0 mr-auto">
          Danh sách sự kiện
        </h2>
        <a-select v-model="filters.event" allow-clear placeholder="Loại sự kiện" class="w-56" size="small">
          <a-select-option v-for="(info, key) in EVENT_INFO" :key="key" :value="key">
            {{ info.label }}
          </a-select-option>
        </a-select>
        <a-input v-model.trim="filters.email" placeholder="Email" size="small" class="w-44" allow-clear @pressEnter="search" />
        <a-input v-model.trim="filters.ip" placeholder="IP" size="small" class="w-32" allow-clear @pressEnter="search" />
        <input v-model="filters.from" type="date" class="date-input">
        <span class="text-gray-400 text-xs">→</span>
        <input v-model="filters.to" type="date" class="date-input">
        <a-button type="primary" size="small" icon="search" @click="search">
          Lọc
        </a-button>
        <a-button size="small" @click="resetFilters">
          Xóa lọc
        </a-button>
      </div>
      <a-table
        :data-source="events"
        :columns="columns"
        :row-key="r => r._id"
        :pagination="pagination"
        :loading="loadingEvents"
        size="middle"
        :scroll="{ x: 900 }"
        @change="onTableChange"
      >
        <template slot="time" slot-scope="t">
          <div class="text-xs">
            {{ formatTime(t) }}
          </div>
          <div class="text-[11px] text-gray-400">
            {{ timeAgo(t) }}
          </div>
        </template>
        <template slot="event" slot-scope="e">
          <a-tag :color="tagColor(e)">
            {{ label(e) }}
          </a-tag>
        </template>
        <template slot="who" slot-scope="text, r">
          <div v-if="r.userId && r.userId.email" class="flex items-center gap-2">
            <img :src="r.userId.avatar" alt="avatar" class="w-6 h-6 rounded-full object-cover">
            <span class="truncate">{{ r.userId.email }}</span>
          </div>
          <span v-else-if="r.email">{{ r.email }}</span>
          <span v-else class="text-gray-400">Khách</span>
        </template>
        <template slot="source" slot-scope="text, r">
          <div class="font-mono text-xs">
            {{ r.ip || '—' }}<span v-if="r.country" class="text-gray-400"> · {{ r.country }}</span>
          </div>
          <div class="text-[11px] text-gray-400">
            {{ ua(r.userAgent).text }}
          </div>
        </template>
        <template slot="detail" slot-scope="text, r">
          <div class="text-xs text-gray-600 break-all">
            <span v-if="r.url">{{ r.method || '' }} {{ r.url }}</span>
            <span v-if="r.meta && r.meta.reason"> · {{ r.meta.reason }}</span>
            <span v-if="r.meta && r.meta.keys"> · {{ r.meta.keys.join(', ') }}</span>
            <span v-if="r.meta && r.meta.role"> · {{ r.meta.role }} = {{ r.meta.enabled }}</span>
            <span v-if="r.meta && r.meta.filename"> · {{ r.meta.filename }}</span>
          </div>
        </template>
        <template slot="action" slot-scope="text, r">
          <a-popconfirm
            v-if="r.userId && r.userId._id && !isBanned(r.userId._id)"
            title="Khóa tài khoản này? Người dùng sẽ không đăng nhập được."
            ok-text="Khóa"
            cancel-text="Hủy"
            @confirm="setBan(r.userId._id, true)"
          >
            <a-button size="small" type="danger" ghost>
              Khóa
            </a-button>
          </a-popconfirm>
          <a-tag v-else-if="r.userId && isBanned(r.userId._id)" color="red">
            Đã khóa
          </a-tag>
        </template>
      </a-table>
    </div>

    <!-- Tài khoản bị khóa -->
    <div class="card p-4">
      <h2 class="card-title">
        Tài khoản đang bị khóa ({{ banned.length }})
      </h2>
      <div v-if="!banned.length" class="empty">
        Không có tài khoản nào bị khóa.
      </div>
      <ul v-else class="divide-y">
        <li v-for="b in banned" :key="b._id" class="flex items-center justify-between py-2">
          <div class="flex items-center gap-3">
            <img :src="b.userId && b.userId.avatar" alt="avatar" class="w-8 h-8 rounded-full object-cover">
            <div>
              <p class="text-sm font-medium">
                {{ b.userId && (b.userId.fullname || b.userId.email) }}
              </p>
              <p class="text-xs text-gray-400">
                {{ b.userId && b.userId.email }} · khóa {{ timeAgo(b.updatedAt) }}
              </p>
            </div>
          </div>
          <a-popconfirm title="Mở khóa tài khoản này?" ok-text="Mở khóa" cancel-text="Hủy" @confirm="setBan(b.userId._id, false)">
            <a-button size="small">
              Mở khóa
            </a-button>
          </a-popconfirm>
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import { EVENT_INFO, TONE_COLOR, eventLabel, eventTone, parseUA, countryName, formatTime, timeAgo } from '@/assets/security-format'

const TAG = { good: 'green', bad: 'red', warn: 'orange', info: 'blue' }

export default {
  data () {
    return {
      EVENT_INFO,
      hours: 24,
      stats: {},
      system: {},
      banned: [],
      events: [],
      loadingStats: false,
      loadingEvents: false,
      updatedAt: null,
      filters: { event: undefined, email: '', ip: '', from: '', to: '' },
      pagination: { current: 1, pageSize: 15, total: 0, showTotal: t => `${t} sự kiện` },
      columns: [
        { title: 'Thời gian', dataIndex: 'createdAt', width: 140, scopedSlots: { customRender: 'time' } },
        { title: 'Sự kiện', dataIndex: 'event', width: 210, scopedSlots: { customRender: 'event' } },
        { title: 'Người dùng', key: 'who', width: 220, scopedSlots: { customRender: 'who' } },
        { title: 'Nguồn', key: 'source', width: 200, scopedSlots: { customRender: 'source' } },
        { title: 'Chi tiết', key: 'detail', scopedSlots: { customRender: 'detail' } },
        { title: '', key: 'action', width: 90, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    counts () { return this.stats.counts || {} },
    cards () {
      const c = this.counts
      return [
        { key: 'threat', label: 'Tổng mối đe dọa', value: this.stats.threats || 0, icon: 'alert', color: '#ef4444', alert: true },
        { key: 'fail', label: 'Đăng nhập thất bại', value: c.LOGIN_FAILED || 0, icon: 'close-circle', color: '#f97316', alert: true, event: 'LOGIN_FAILED' },
        { key: 'rate', label: 'Bị chặn tần suất', value: c.RATE_LIMITED || 0, icon: 'dashboard', color: '#e11d48', alert: true, event: 'RATE_LIMITED' },
        { key: 'inj', label: 'Injection bị chặn', value: c.INJECTION_ATTEMPT_BLOCKED || 0, icon: 'bug', color: '#dc2626', alert: true, event: 'INJECTION_ATTEMPT_BLOCKED' },
        { key: 'priv', label: 'Truy cập trái phép', value: c.PRIVILEGE_DENIED || 0, icon: 'lock', color: '#d97706', alert: true, event: 'PRIVILEGE_DENIED' },
        { key: 'ok', label: 'Đăng nhập thành công', value: c.LOGIN_SUCCESS || 0, icon: 'login', color: '#6366f1', event: 'LOGIN_SUCCESS' }
      ]
    },
    chartData () {
      const tl = this.stats.timeline || []
      if (!tl.length) { return null }
      const keys = [...new Set(tl.map(t => t.time))].sort()
      const fmt = (t) => {
        const d = new Date(t)
        return this.stats.unit === 'day'
          ? `${d.getDate()}/${d.getMonth() + 1}`
          : `${String(d.getHours()).padStart(2, '0')}h ${d.getDate()}/${d.getMonth() + 1}`
      }
      const pick = kind => keys.map(k => (tl.find(t => t.time === k && t.kind === kind) || {}).count || 0)
      return {
        labels: keys.map(fmt),
        datasets: [
          { label: 'Thành công', backgroundColor: '#6366f1', data: pick('ok') },
          { label: 'Mối đe dọa', backgroundColor: '#ef4444', data: pick('threat') }
        ]
      }
    },
    chartOptions () {
      return {
        responsive: true,
        maintainAspectRatio: false,
        legend: { display: false },
        scales: {
          xAxes: [{ stacked: true, gridLines: { display: false } }],
          yAxes: [{ stacked: true, ticks: { beginAtZero: true, precision: 0 } }]
        }
      }
    },
    backup () { return this.system.backups || {} },
    backupFresh () {
      return this.backup.latest && (Date.now() - new Date(this.backup.latest.time)) < 26 * 3600e3
    },
    uptimeText () {
      const s = this.system.uptimeSec
      if (!s) { return '—' }
      const d = Math.floor(s / 86400)
      const h = Math.floor((s % 86400) / 3600)
      const m = Math.floor((s % 3600) / 60)
      return d ? `${d} ngày ${h} giờ` : `${h} giờ ${m} phút`
    },
    updatedText () {
      return this.updatedAt ? timeAgo(this.updatedAt) : '…'
    }
  },
  mounted () {
    this.refreshAll()
  },
  methods: {
    label: eventLabel,
    country: countryName,
    formatTime,
    timeAgo,
    ua: parseUA,
    tagColor (e) { return TAG[eventTone(e)] },
    toneColor (e) { return TONE_COLOR[eventTone(e)] },
    isBanned (id) { return this.banned.some(b => b.userId && b.userId._id === id) },
    refreshAll () {
      this.loadStats()
      this.loadSystem()
      this.loadBanned()
      this.loadEvents()
    },
    async loadStats () {
      this.loadingStats = true
      try {
        this.stats = await this.$api.security.adminStats(this.hours)
        this.updatedAt = new Date()
      } catch (e) {
        this.$toast.error('Không tải được thống kê', { timeout: 2000 })
      } finally {
        this.loadingStats = false
      }
    },
    async loadSystem () {
      try { this.system = await this.$api.security.adminSystem() } catch (e) { this.system = {} }
    },
    async loadBanned () {
      try { this.banned = await this.$api.security.adminBanned() || [] } catch (e) { this.banned = [] }
    },
    async loadEvents () {
      this.loadingEvents = true
      try {
        const res = await this.$api.security.adminEvents({
          ...this.filters,
          page: this.pagination.current,
          limit: this.pagination.pageSize
        })
        this.events = res.items || []
        this.pagination = { ...this.pagination, total: res.total || 0 }
      } catch (e) {
        const msg = e && e.data && e.data.message
        this.$toast.error(Array.isArray(msg) ? msg[0] : 'Không tải được nhật ký', { timeout: 2000 })
      } finally {
        this.loadingEvents = false
      }
    },
    onTableChange (pag) {
      this.pagination = { ...this.pagination, current: pag.current }
      this.loadEvents()
    },
    search () {
      this.pagination = { ...this.pagination, current: 1 }
      this.loadEvents()
    },
    filterBy (event) {
      this.filters = { ...this.filters, event }
      this.search()
    },
    resetFilters () {
      this.filters = { event: undefined, email: '', ip: '', from: '', to: '' }
      this.search()
    },
    async setBan (userId, enabled) {
      try {
        await this.$api.security.setRole({ userId, role: 'BANNED', enabled })
        this.$toast.success(enabled ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản', { timeout: 1500 })
        this.loadBanned()
        this.loadEvents()
      } catch (e) {
        const msg = e && e.data && e.data.message
        this.$toast.error(Array.isArray(msg) ? msg[0] : (msg || 'Thao tác thất bại'), { timeout: 2000 })
      }
    }
  }
}
</script>

<style lang="scss">
.sec-admin {
  .card { @apply bg-white rounded-2xl shadow-sm border border-gray-200; }
  .card-title { @apply text-sm font-semibold text-gray-700 mb-3; }
  .legend { @apply inline-block w-3 h-3 rounded-sm; }
  .status { @apply text-xs px-2 py-0.5 rounded-full font-medium; }
  .status.ok { @apply bg-green-100 text-green-700; }
  .status.bad { @apply bg-red-100 text-red-700; }
  .status.warn { @apply bg-yellow-100 text-yellow-700; }
  .empty { @apply text-sm text-gray-400 text-center py-6; }
  .date-input { @apply h-6 px-2 text-xs border border-gray-300 rounded; }
}
</style>
