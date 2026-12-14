export const TOKEN_PRICE_VND = 5000

export function formatVnd (n) {
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + ' ₫'
}
export function formatNum (n) {
  return new Intl.NumberFormat('vi-VN').format(Math.floor(Number(n) || 0))
}
/** Khóa chống gửi trùng cho mỗi lần bấm "Tặng" */
export function newIdempotencyKey () {
  const a = new Uint8Array(12)
  ;(window.crypto || window.msCrypto).getRandomValues(a)
  return Array.from(a, b => b.toString(16).padStart(2, '0')).join('')
}
export const TX_KIND = {
  TOPUP: { vi: 'Nạp token', en: 'Top up', icon: 'arrow-down-left' },
  DONATE: { vi: 'Tặng token', en: 'Tipped', icon: 'gift' },
  RECEIVE: { vi: 'Nhận token', en: 'Received', icon: 'coins' },
  STAKE: { vi: 'Stake vào bài', en: 'Staked', icon: 'trending-up' },
  TASK: { vi: 'Thưởng nhiệm vụ', en: 'Task reward', icon: 'trophy' },
  WITHDRAW: { vi: 'Rút token', en: 'Withdraw', icon: 'arrow-up-right' },
  OTHER: { vi: 'Giao dịch', en: 'Transaction', icon: 'history' }
}
export const TOPUP_STATUS = {
  pending: { vi: 'Chờ thanh toán', en: 'Pending', tone: 'warn' },
  success: { vi: 'Thành công', en: 'Success', tone: 'ok' },
  failed: { vi: 'Thất bại', en: 'Failed', tone: 'bad' },
  expired: { vi: 'Hết hạn', en: 'Expired', tone: 'muted' }
}
