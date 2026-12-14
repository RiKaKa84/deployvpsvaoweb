/** Tỉ giá cố định: 1 token = 5.000 VNĐ (chỉ tính ở server, không nhận giá từ client) */
export const TOKEN_PRICE_VND = 5000;

/** Gói nạp gợi ý (số token) — gói 50 gắn nhãn "Phổ biến" */
export const TOPUP_PACKAGES = [10, 20, 50, 100, 200];
export const TOPUP_POPULAR = 50;
export const TOPUP_MIN = 1;
export const TOPUP_MAX = 2000;

/** Tặng token: tối đa 500 token / lần, lời nhắn tối đa 100 ký tự */
export const DONATE_MIN = 1;
export const DONATE_MAX = 500;
export const DONATE_MESSAGE_MAX = 100;

/** Đơn nạp hết hạn sau 15 phút; mỗi người tối đa 3 đơn đang chờ */
export const TOPUP_EXPIRE_MINUTES = Number(process.env.TOPUP_EXPIRE_MINUTES || 15);
export const TOPUP_MAX_PENDING = 3;

export enum TOPUP_STATUS {
  PENDING = 'pending',
  SUCCESS = 'success',
  FAILED = 'failed',
  EXPIRED = 'expired',
}

export enum TOPUP_METHOD {
  VIETQR = 'VIETQR',
}

/** sandbox: có nút "Giả lập thanh toán thành công"; live: chỉ admin duyệt (hoặc webhook ngân hàng) */
export function paymentMode(): 'sandbox' | 'live' {
  return String(process.env.PAYMENT_MODE || 'sandbox').toLowerCase() === 'live'
    ? 'live'
    : 'sandbox';
}

/** Thông tin tài khoản nhận tiền (để tạo mã VietQR động có sẵn số tiền + nội dung) */
export function bankInfo() {
  const bankId = (process.env.VIETQR_BANK_ID || '').trim();
  const accountNo = (process.env.VIETQR_ACCOUNT_NO || '').trim();
  const accountName = (process.env.VIETQR_ACCOUNT_NAME || '').trim();
  const bankName = (process.env.VIETQR_BANK_NAME || bankId).trim();
  return {
    configured: !!(bankId && accountNo),
    bankId,
    bankName,
    accountNo,
    accountName,
  };
}

export function vietQrUrl(amount: number, code: string): string | null {
  const b = bankInfo();
  if (!b.configured) return null;
  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: code,
  });
  if (b.accountName) params.set('accountName', b.accountName);
  return `https://img.vietqr.io/image/${encodeURIComponent(b.bankId)}-${encodeURIComponent(b.accountNo)}-compact2.png?${params.toString()}`;
}
