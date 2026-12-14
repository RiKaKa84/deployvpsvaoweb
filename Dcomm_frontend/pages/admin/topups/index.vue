<template>
  <div>
    <PageHeader
      :title="t('Đơn nạp token', 'Token top-ups')"
      :crumb="t('Đơn nạp token', 'Top-ups')"
      :description="t('Đối soát chuyển khoản QR và duyệt đơn nạp. 1 token = 5.000 ₫.', 'Reconcile QR transfers and approve top-ups. 1 token = 5,000 VND.')"
    />

    <div class="adm-stats">
      <div v-for="c in statCards" :key="c.key" class="adm-card adm-stat">
        <div>
          <p class="adm-stat__label">
            {{ c.label }}
          </p>
          <p class="adm-stat__value notranslate">
            {{ c.value }}
          </p>
          <p class="adm-stat__sub">
            {{ c.sub }}
          </p>
        </div>
        <span class="adm-stat__icon" :style="{ background: c.bg, color: c.color }">
          <a-icon :type="c.icon" />
        </span>
      </div>
    </div>

    <div class="adm-card">
      <div class="adm-toolbar">
        <div class="flex flex-wrap items-center gap-3">
          <label class="adm-search">
            <a-icon type="search" />
            <input v-model="keyword" type="search" :placeholder="t('Tìm theo mã đơn (DC…)', 'Search by order code (DC…)')" @input="onSearch">
          </label>
          <div class="adm-seg" role="tablist">
            <button
              v-for="f in filters"
              :key="f.value"
              type="button"
              role="tab"
              class="adm-seg__btn"
              :class="{ 'adm-seg__btn--active': status === f.value }"
              :aria-selected="status === f.value ? 'true' : 'false'"
              @click="setStatus(f.value)"
            >
              {{ f.label }}
            </button>
          </div>
        </div>
        <span class="adm-badge" :class="mode === 'sandbox' ? 'adm-badge--user' : 'adm-badge--admin'">
          {{ mode === 'sandbox' ? t('Chế độ thử nghiệm', 'Sandbox mode') : t('Đang nhận tiền thật', 'Live payments') }}
        </span>
      </div>

      <div class="adm-topup-table">
        <table>
          <thead>
            <tr>
              <th>{{ t('Mã đơn', 'Order') }}</th>
              <th>{{ t('Người nạp', 'User') }}</th>
              <th class="text-right">
                Token
              </th>
              <th class="text-right">
                {{ t('Số tiền', 'Amount') }}
              </th>
              <th>{{ t('Trạng thái', 'Status') }}</th>
              <th>{{ t('Thời gian', 'Time') }}</th>
              <th class="text-right">
                {{ t('Thao tác', 'Actions') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="adm-topup-empty">
                <a-icon type="loading" /> {{ t('Đang tải…', 'Loading…') }}
              </td>
            </tr>
            <tr v-else-if="!items.length">
              <td colspan="7" class="adm-topup-empty">
                {{ t('Không có đơn nạp nào.', 'No top-up orders.') }}
              </td>
            </tr>
            <tr v-for="o in items" v-else :key="o._id">
              <td class="notranslate font-mono font-semibold">
                {{ o.code }}
              </td>
              <td>
                <div class="flex items-center gap-2 min-w-0">
                  <img v-if="o.user && o.user.avatar" :src="o.user.avatar" alt="avatar" class="w-7 h-7 rounded-full object-cover">
                  <div class="min-w-0">
                    <p class="m-0 truncate notranslate">
                      {{ o.user ? o.user.fullname : '—' }}
                    </p>
                    <small class="adm-muted truncate block notranslate">{{ o.user ? o.user.email : '' }}</small>
                  </div>
                </div>
              </td>
              <td class="text-right notranslate font-semibold">
                {{ formatNum(o.tokens) }}
              </td>
              <td class="text-right notranslate">
                {{ formatVnd(o.amountVnd) }}
              </td>
              <td>
                <span class="adm-badge" :class="badge(o.status)">{{ statusLabel(o.status) }}</span>
                <small v-if="o.confirmedBy" class="adm-muted block">{{ o.confirmedBy === 'ADMIN' ? t('Admin duyệt', 'Admin') : t('Giả lập', 'Simulated') }}</small>
              </td>
              <td class="notranslate">
                {{ $dayjs(o.createdAt).format('HH:mm DD/MM/YYYY') }}
              </td>
              <td class="text-right whitespace-nowrap">
                <template v-if="o.status === 'pending' || o.status === 'expired'">
                  <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" :disabled="busy === o.code" @click="approve(o)">
                    {{ t('Duyệt', 'Approve') }}
                  </button>
                  <button type="button" class="adm-btn adm-btn--sm" :disabled="busy === o.code" @click="reject(o)">
                    {{ t('Từ chối', 'Reject') }}
                  </button>
                </template>
                <span v-else class="adm-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex items-center justify-between p-4">
        <span class="adm-muted">{{ t(`Tổng ${total} đơn`, `${total} orders`) }}</span>
        <a-pagination :current="page" :total="total" :page-size="limit" size="small" @change="go" />
      </div>
    </div>
  </div>
</template>

<script>
import PageHeader from '~/components/admin/ui/PageHeader.vue'
import { formatNum, formatVnd } from '@/constants/wallet'

export default {
  components: { PageHeader },
  layout: 'admin',
  middleware: ['admin'],
  data () {
    return {
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      status: 'pending',
      keyword: '',
      loading: true,
      busy: '',
      summary: {},
      mode: 'sandbox',
      timer: null
    }
  },
  head () { return { title: 'Đơn nạp token · DCOMM Admin' } },
  computed: {
    filters () {
      return [
        { value: 'pending', label: this.t('Chờ duyệt', 'Pending') },
        { value: 'success', label: this.t('Thành công', 'Success') },
        { value: 'expired', label: this.t('Hết hạn', 'Expired') },
        { value: 'failed', label: this.t('Thất bại', 'Failed') },
        { value: 'ALL', label: this.t('Tất cả', 'All') }
      ]
    },
    statCards () {
      const s = this.summary || {}
      return [
        { key: 'pending', label: this.t('Đơn chờ duyệt', 'Pending orders'), value: formatNum(s.pending), sub: this.t('Cần đối soát sao kê', 'Need reconciliation'), icon: 'clock-circle', bg: 'rgba(245,158,11,.14)', color: '#f59e0b' },
        { key: 'success', label: this.t('Đơn thành công', 'Successful orders'), value: formatNum(s.success), sub: this.t('Đã cộng token', 'Tokens credited'), icon: 'check-circle', bg: 'rgba(34,197,94,.14)', color: '#22c55e' },
        { key: 'revenue', label: this.t('Doanh thu', 'Revenue'), value: formatVnd(s.revenueVnd), sub: this.t('Từ đơn thành công', 'From successful orders'), icon: 'bank', bg: 'rgba(91,91,246,.14)', color: '#5b5bf6' },
        { key: 'tokens', label: this.t('Token đã bán', 'Tokens sold'), value: formatNum(s.tokens), sub: '1 token = 5.000 ₫', icon: 'dollar', bg: 'rgba(245,158,11,.14)', color: '#f59e0b' }
      ]
    }
  },
  mounted () {
    this.load()
  },
  beforeDestroy () {
    clearTimeout(this.timer)
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    formatNum,
    formatVnd,
    msg (err, fb) {
      const m = err && err.data && err.data.message
      return Array.isArray(m) ? m[0] : (m || fb)
    },
    async load () {
      this.loading = true
      try {
        const res = await this.$api.wallet.adminTopups({ status: this.status, keyword: this.keyword.trim(), page: this.page, limit: this.limit })
        this.items = res.data.items || []
        this.total = res.data.total || 0
        this.summary = res.data.summary || {}
        this.mode = res.data.paymentMode
      } catch (err) {
        this.$message.error(this.msg(err, this.t('Không tải được danh sách đơn nạp', 'Could not load orders')))
      }
      this.loading = false
    },
    onSearch () {
      clearTimeout(this.timer)
      this.timer = setTimeout(() => { this.page = 1; this.load() }, 350)
    },
    setStatus (v) {
      this.status = v
      this.page = 1
      this.load()
    },
    go (p) {
      this.page = p
      this.load()
    },
    statusLabel (s) {
      return { pending: this.t('Chờ thanh toán', 'Pending'), success: this.t('Thành công', 'Success'), failed: this.t('Thất bại', 'Failed'), expired: this.t('Hết hạn', 'Expired') }[s] || s
    },
    badge (s) {
      return { pending: 'adm-badge--user', success: 'adm-badge--me', failed: 'adm-badge--banned', expired: 'adm-badge--user' }[s] || ''
    },
    approve (o) {
      this.$confirm({
        title: this.t(`Duyệt đơn ${o.code}?`, `Approve ${o.code}?`),
        content: this.t(
          `Chỉ duyệt khi sao kê ngân hàng đã nhận ${formatVnd(o.amountVnd)} với nội dung ${o.code}. Hệ thống sẽ cộng ${formatNum(o.tokens)} token cho người dùng.`,
          `Only approve after your bank statement shows ${formatVnd(o.amountVnd)} with note ${o.code}. ${formatNum(o.tokens)} tokens will be credited.`
        ),
        okText: this.t('Duyệt', 'Approve'),
        cancelText: this.t('Hủy', 'Cancel'),
        onOk: () => this.act(o, 'approve')
      })
    },
    reject (o) {
      this.$confirm({
        title: this.t(`Từ chối đơn ${o.code}?`, `Reject ${o.code}?`),
        content: this.t('Đơn sẽ chuyển sang trạng thái thất bại, không cộng token.', 'The order will be marked failed; no tokens credited.'),
        okText: this.t('Từ chối', 'Reject'),
        okType: 'danger',
        cancelText: this.t('Hủy', 'Cancel'),
        onOk: () => this.act(o, 'reject')
      })
    },
    async act (o, action) {
      this.busy = o.code
      try {
        const res = action === 'approve'
          ? await this.$api.wallet.adminApprove(o.code)
          : await this.$api.wallet.adminReject(o.code)
        this.$message.success(res.message || this.t('Đã cập nhật', 'Updated'))
        await this.load()
      } catch (err) {
        this.$message.error(this.msg(err, this.t('Không thực hiện được', 'Action failed')))
      }
      this.busy = ''
    }
  }
}
</script>

<style lang="scss">
.adm-topup-table {
  overflow-x: auto;
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
  }
  th {
    padding: 10px 14px;
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: var(--adm-muted);
    background: var(--adm-soft);
    border-bottom: 1px solid var(--adm-line);
    white-space: nowrap;
  }
  td {
    padding: 10px 14px;
    border-bottom: 1px solid var(--adm-line);
    color: var(--adm-text);
    vertical-align: middle;
  }
  tr:hover td {
    background: var(--adm-hover);
  }
  .adm-btn + .adm-btn {
    margin-left: 6px;
  }
}
.adm-topup-empty {
  text-align: center;
  padding: 28px !important;
  color: var(--adm-muted) !important;
}
.adm-muted {
  color: var(--adm-muted);
  font-size: 12px;
}
</style>
