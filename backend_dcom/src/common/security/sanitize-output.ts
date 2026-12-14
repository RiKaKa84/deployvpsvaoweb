/**
 * Lọc dữ liệu nhạy cảm trước khi gửi ra trình duyệt (HTTP + Socket).
 * Lý do: nhiều truy vấn aggregate/$lookup tới "users" trả về nguyên document,
 * bỏ qua select:false của Mongoose → có thể lộ hash mật khẩu, email người khác…
 *  - Luôn xóa: password, dữ liệu 2FA, mốc thu hồi phiên.
 *  - Email: chỉ giữ email của chính người đang xem (trừ trang quản trị / đăng nhập).
 */
const ALWAYS_REMOVE = new Set([
  'password',
  'twoFactorSecret',
  'twoFactorPendingSecret',
  'twoFactorRecoveryCodes',
  'twoFactorLastStep',
  'sessionsRevokedAt',
  'salt',
]);

export interface SanitizeOptions {
  /** _id của người đang xem (giữ lại email của chính họ) */
  viewerId?: string | null;
  /** true: giữ mọi email (trang quản trị, đăng nhập/đăng ký) */
  keepEmails?: boolean;
}

function walk(v: any, opts: SanitizeOptions, depth: number) {
  if (depth > 50 || v === null || typeof v !== 'object') return;
  if (Array.isArray(v)) {
    for (const x of v) walk(x, opts, depth + 1);
    return;
  }
  for (const k of Object.keys(v)) {
    if (ALWAYS_REMOVE.has(k)) {
      delete v[k];
      continue;
    }
    walk(v[k], opts, depth + 1);
  }
  if (!opts.keepEmails && Object.prototype.hasOwnProperty.call(v, 'email')) {
    const id = v._id !== undefined && v._id !== null ? String(v._id) : null;
    if (!opts.viewerId || id !== String(opts.viewerId)) delete v.email;
  }
}

export function sanitizeOutput<T = any>(data: T, opts: SanitizeOptions = {}): T {
  if (data === null || data === undefined || typeof data !== 'object') return data;
  // Không đụng tới file/stream
  if (Buffer.isBuffer(data) || typeof (data as any).pipe === 'function' || typeof (data as any).getStream === 'function') {
    return data;
  }
  let plain: any;
  try {
    // Chuyển document Mongoose / ObjectId / Date về JSON thuần (giống hệt dữ liệu sẽ gửi đi)
    plain = JSON.parse(JSON.stringify(data));
  } catch {
    return data;
  }
  walk(plain, opts, 0);
  return plain;
}
