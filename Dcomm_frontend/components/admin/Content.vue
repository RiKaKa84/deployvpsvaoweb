<template>
  <div>
    <PageHeader
      :title="t('Tổng quan', 'Overview')"
      :description="t('Tình hình người dùng, token và giao dịch của DCOMM.', 'Users, tokens and transactions at a glance.')"
    >
      <nuxt-link to="/admin/users" class="adm-btn">
        <a-icon type="team" /> {{ t('Quản lý người dùng', 'Manage users') }}
      </nuxt-link>
      <nuxt-link to="/admin/security" class="adm-btn">
        <a-icon type="safety-certificate" /> {{ t('Nhật ký bảo mật', 'Security log') }}
      </nuxt-link>
    </PageHeader>

    <div class="adm-stats">
      <div v-for="c in cards" :key="c.key" class="adm-card adm-stat">
        <div>
          <p class="adm-stat__label">
            {{ c.label }}
          </p>
          <p class="adm-stat__value">
            {{ c.value }}
          </p>
          <p class="adm-stat__sub" :class="c.trendClass">
            <a-icon v-if="c.trendIcon" :type="c.trendIcon" /> {{ c.sub }}
          </p>
        </div>
        <span class="adm-stat__icon" :style="{ background: c.bg, color: c.color }">
          <a-icon :type="c.icon" />
        </span>
      </div>
    </div>

    <div class="dash-grid">
      <section class="adm-card dash-chart dash-chart--line">
        <div class="adm-card__head">
          <h2 class="adm-card__title">
            {{ t('Token theo tháng', 'Tokens per month') }}
          </h2>
          <span class="adm-muted text-xs">{{ t('12 tháng gần nhất', 'Last 12 months') }}</span>
        </div>
        <div class="adm-card__body">
          <LineChart />
        </div>
      </section>
      <section class="adm-card dash-chart">
        <div class="adm-card__head">
          <h2 class="adm-card__title">
            {{ t('Tương tác trong ứng dụng', 'Interactions') }}
          </h2>
        </div>
        <div class="adm-card__body">
          <PieChart />
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import PageHeader from './ui/PageHeader.vue'
import PieChart from './chart/PieChart.vue'
import LineChart from './chart/LineChart.vue'

export default {
  name: 'Contents',
  components: { PageHeader, PieChart, LineChart },
  props: {
    title: {
      type: String,
      default: ''
    }
  },
  data () {
    return {
      revenue: {},
      summary: { total: 0, admins: 0, banned: 0, newThisWeek: 0 }
    }
  },
  computed: {
    cards () {
      const t = this.t
      const r = this.revenue || {}
      const dep = r.deposit || {}
      const wd = r.withDraw || {}
      const trend = (v) => {
        const n = Number(v) || 0
        return { trendIcon: n >= 0 ? 'arrow-up' : 'arrow-down', trendClass: n >= 0 ? 'dash-up' : 'dash-down', text: `${n >= 0 ? '+' : ''}${n}%` }
      }
      const td = trend(dep.growthTotalDeposit)
      const tw = trend(wd.growthTotalWithdraw)
      return [
        { key: 'users', label: t('Người dùng', 'Users'), value: this.summary.total, sub: t(`+${this.summary.newThisWeek} trong 7 ngày · ${this.summary.admins} quản trị`, `+${this.summary.newThisWeek} in 7 days · ${this.summary.admins} admins`), icon: 'team', bg: 'rgba(79,70,229,.12)', color: '#6366f1' },
        { key: 'token', label: t('Tổng token', 'Total tokens'), value: (r.token && r.token.totalToken) || 0, sub: t('Đang lưu hành trong hệ thống', 'In circulation'), icon: 'dollar', bg: 'rgba(217,119,6,.12)', color: '#d97706' },
        { key: 'deposit', label: t('Nạp trong tháng', 'Deposits this month'), value: `${dep.totalDepositThisMonth || 0} $`, sub: t(`${td.text} so với tháng trước`, `${td.text} vs last month`), trendIcon: td.trendIcon, trendClass: td.trendClass, icon: 'download', bg: 'rgba(22,163,74,.12)', color: '#16a34a' },
        { key: 'withdraw', label: t('Rút trong tháng', 'Withdrawals this month'), value: `${wd.totalWithdrawThisMonth || 0} $`, sub: t(`${tw.text} so với tháng trước`, `${tw.text} vs last month`), trendIcon: tw.trendIcon, trendClass: tw.trendClass, icon: 'upload', bg: 'rgba(14,165,233,.12)', color: '#0ea5e9' }
      ]
    }
  },
  async created () {
    await Promise.all([this.revenueStatistics(), this.loadSummary()])
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    async revenueStatistics () {
      try {
        const dataRevenueStatistics = await this.$api.admin.revenueStatistics()
        this.revenue = dataRevenueStatistics.data || {}
      } catch (error) {}
    },
    async loadSummary () {
      try {
        const res = await this.$api.admin.listUsers({ page: 1, limit: 1 })
        if (res.data && res.data.summary) { this.summary = res.data.summary }
      } catch (error) {}
    }
  }
}
</script>

<style lang="scss">
.dash-grid { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 14px; }
.dash-chart .adm-card__body { min-height: 320px; }
/* Biểu đồ cũ có tiêu đề & khoảng đệm riêng → bỏ vì thẻ đã có tiêu đề */
.dash-chart .adm-card__body > div { padding: 0 !important; }
.dash-chart .adm-card__body > div > div:last-child.text-\[20px\] { display: none; }
.dash-chart--line .adm-card__body > div { height: 320px; }
.dash-chart--line .adm-card__body > div > div:first-child { height: 100%; }
.dash-up { color: var(--adm-success) !important; }
.dash-down { color: var(--adm-danger) !important; }
@media (max-width: 1100px) {
  .dash-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
