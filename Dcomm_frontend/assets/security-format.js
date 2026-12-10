// Tiện ích hiển thị cho trang Bảo mật tài khoản & Nhật ký bảo mật

export const EVENT_INFO = {
  LOGIN_SUCCESS: { label: 'Đăng nhập thành công', tone: 'good', icon: 'login' },
  LOGIN_FAILED: { label: 'Đăng nhập thất bại', tone: 'bad', icon: 'close-circle' },
  LOGIN_IP_LOCKED: { label: 'Khóa IP 5 phút do sai mật khẩu nhiều lần', tone: 'bad', icon: 'lock' },
  LOGIN_BLOCKED_IP: { label: 'Đăng nhập từ IP đang bị khóa', tone: 'bad', icon: 'stop' },
  LOGIN_BLOCKED_BANNED: { label: 'Tài khoản bị khóa cố đăng nhập', tone: 'bad', icon: 'stop' },
  LOGIN_2FA_REQUIRED: { label: 'Đăng nhập: chờ mã 2FA', tone: 'info', icon: 'safety' },
  LOGIN_2FA_SUCCESS: { label: 'Đăng nhập bằng mã 2FA', tone: 'good', icon: 'login' },
  LOGIN_2FA_FAILED: { label: 'Nhập sai mã 2FA', tone: 'bad', icon: 'close-circle' },
  TWO_FACTOR_ENABLED: { label: 'Bật xác thực 2 lớp', tone: 'good', icon: 'safety-certificate' },
  TWO_FACTOR_DISABLED: { label: 'Tắt xác thực 2 lớp', tone: 'warn', icon: 'safety-certificate' },
  TWO_FACTOR_RECOVERY_REGENERATED: { label: 'Tạo lại mã khôi phục 2FA', tone: 'info', icon: 'sync' },
  TWO_FACTOR_LOCKED: { label: 'Khóa tạm thời do nhập sai mã 2FA', tone: 'bad', icon: 'lock' },
  TWO_FACTOR_REAUTH_FAILED: { label: 'Xác nhận lại 2FA thất bại', tone: 'warn', icon: 'close-circle' },
  TWO_FACTOR_ENABLE_FAILED: { label: 'Bật 2FA nhập sai mã', tone: 'warn', icon: 'close-circle' },
  USER_SIGNUP: { label: 'Đăng ký tài khoản', tone: 'info', icon: 'user-add' },
  PASSWORD_CHANGED: { label: 'Đổi mật khẩu', tone: 'info', icon: 'key' },
  CHANGE_PASSWORD_FAILED: { label: 'Đổi mật khẩu thất bại', tone: 'warn', icon: 'key' },
  PASSWORD_RESET: { label: 'Đặt lại mật khẩu (quên mật khẩu)', tone: 'info', icon: 'unlock' },
  OTP_INCORRECT: { label: 'Nhập sai mã OTP', tone: 'warn', icon: 'number' },
  SESSIONS_REVOKED: { label: 'Đăng xuất mọi thiết bị', tone: 'info', icon: 'logout' },
  PRIVILEGED_ACCESS: { label: 'Truy cập chức năng quản trị', tone: 'info', icon: 'crown' },
  PRIVILEGE_DENIED: { label: 'Truy cập quản trị bị từ chối', tone: 'bad', icon: 'lock' },
  ROLE_CHANGED: { label: 'Thay đổi phân quyền', tone: 'warn', icon: 'team' },
  ACCESS_DENIED: { label: 'Bị từ chối truy cập (403)', tone: 'warn', icon: 'exclamation-circle' },
  RATE_LIMITED: { label: 'Vượt giới hạn tần suất', tone: 'bad', icon: 'dashboard' },
  INJECTION_ATTEMPT_BLOCKED: { label: 'Chặn tấn công injection', tone: 'bad', icon: 'bug' },
  CORS_BLOCKED: { label: 'Chặn request từ domain lạ', tone: 'warn', icon: 'global' },
  UPLOAD_REJECTED: { label: 'Từ chối file upload', tone: 'warn', icon: 'file-exclamation' },
  FILE_UPLOADED: { label: 'Upload file', tone: 'info', icon: 'cloud-upload' },
  WS_INVALID_TOKEN: { label: 'Socket dùng token giả/hết hạn', tone: 'bad', icon: 'api' }
}

export const TONE_COLOR = {
  good: '#22c55e',
  bad: '#ef4444',
  warn: '#f59e0b',
  info: '#6366f1'
}

export function eventLabel (e) {
  return (EVENT_INFO[e] && EVENT_INFO[e].label) || e
}
export function eventTone (e) {
  return (EVENT_INFO[e] && EVENT_INFO[e].tone) || 'info'
}

/** "Chrome trên Windows" từ User-Agent */
export function parseUA (ua) {
  if (!ua) { return { browser: 'Không rõ', os: 'Không rõ', mobile: false, text: 'Thiết bị không rõ' } }
  const browser =
    /Edg\//.test(ua) ? 'Edge'
      : /OPR\/|Opera/.test(ua) ? 'Opera'
        : /CocCoc|coc_coc/i.test(ua) ? 'Cốc Cốc'
          : /Firefox\//.test(ua) ? 'Firefox'
            : /Chrome\//.test(ua) ? 'Chrome'
              : /Safari\//.test(ua) ? 'Safari'
                : /curl|wget|python|axios|node/i.test(ua) ? 'Công cụ dòng lệnh'
                  : 'Trình duyệt khác'
  const os =
    /Windows/.test(ua) ? 'Windows'
      : /Android/.test(ua) ? 'Android'
        : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
          : /Mac OS X/.test(ua) ? 'macOS'
            : /Linux/.test(ua) ? 'Linux'
              : 'Hệ điều hành khác'
  const mobile = /Mobile|Android|iPhone|iPad/.test(ua)
  return { browser, os, mobile, text: `${browser} trên ${os}` }
}

const COUNTRY = { VN: 'Việt Nam', US: 'Hoa Kỳ', SG: 'Singapore', JP: 'Nhật Bản', KR: 'Hàn Quốc', CN: 'Trung Quốc', DE: 'Đức', FR: 'Pháp', GB: 'Anh', RU: 'Nga', IN: 'Ấn Độ', TH: 'Thái Lan', XX: 'Không rõ', T1: 'Tor' }
export function countryName (c) {
  if (!c) { return '' }
  return COUNTRY[c] || c
}

export function formatTime (d) {
  if (!d) { return '—' }
  const date = new Date(d)
  return date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function timeAgo (d) {
  if (!d) { return '—' }
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) { return 'vừa xong' }
  if (s < 3600) { return `${Math.floor(s / 60)} phút trước` }
  if (s < 86400) { return `${Math.floor(s / 3600)} giờ trước` }
  if (s < 86400 * 30) { return `${Math.floor(s / 86400)} ngày trước` }
  return formatTime(d)
}

/** Chấm điểm độ mạnh mật khẩu 0-4 */
export function passwordStrength (pw) {
  if (!pw) { return { score: 0, label: '', color: '#4b5563', tips: [] } }
  const tips = []
  let score = 0
  if (pw.length >= 8) { score++ } else { tips.push('Ít nhất 8 ký tự') }
  if (pw.length >= 12) { score++ } else { tips.push('Nên dài từ 12 ký tự') }
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) { score++ } else { tips.push('Kết hợp chữ hoa và chữ thường') }
  if (/\d/.test(pw) && /[@$!%*#?&]/.test(pw)) { score++ } else { tips.push('Có chữ số và ký tự đặc biệt @$!%*#?&') }
  if (/^(.)\1+$/.test(pw) || /(123456|password|qwerty|abc123|111111)/i.test(pw)) { score = Math.min(score, 1); tips.unshift('Tránh chuỗi dễ đoán') }
  const map = [
    { label: 'Rất yếu', color: '#ef4444' },
    { label: 'Yếu', color: '#f97316' },
    { label: 'Trung bình', color: '#f59e0b' },
    { label: 'Mạnh', color: '#22c55e' },
    { label: 'Rất mạnh', color: '#10b981' }
  ]
  return { score, ...map[score], tips }
}
