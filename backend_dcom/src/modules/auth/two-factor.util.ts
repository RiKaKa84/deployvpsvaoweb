import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'crypto';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';

function getEncryptionKey(): Buffer {
  const value = process.env.TOTP_ENCRYPTION_KEY || '';

  if (!/^[0-9a-fA-F]{64}$/.test(value)) {
    throw new Error('TOTP_ENCRYPTION_KEY phải gồm đúng 64 ký tự hex.');
  }

  return Buffer.from(value, 'hex');
}

export function encryptTotpSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(secret, 'utf8'),
    cipher.final(),
  ]);

  return [
    'v1',
    iv.toString('hex'),
    cipher.getAuthTag().toString('hex'),
    encrypted.toString('hex'),
  ].join(':');
}

export function decryptTotpSecret(value: string): string {
  const [version, ivHex, tagHex, encryptedHex] = value.split(':');

  if (version !== 'v1' || !ivHex || !tagHex || !encryptedHex) {
    throw new Error('Secret 2FA đã mã hóa không đúng định dạng.');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex'),
  );

  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

export async function createTotpSetup(email: string) {
  const secret = authenticator.generateSecret();
  const uri = authenticator.keyuri(email, 'DCOMM', secret);
  const qrCodeDataUrl = await QRCode.toDataURL(uri);

  return { secret, qrCodeDataUrl };
}

// Cho phép lệch ±1 bước (30 giây) để chịu được đồng hồ điện thoại hơi lệch
const totp = authenticator.clone({ window: 1 });
const STEP_SECONDS = 30;

/**
 * Kiểm tra mã 6 số. Trả về "số bước thời gian" của mã hợp lệ, hoặc null nếu sai.
 * Server lưu bước này để mỗi mã chỉ dùng được 1 lần (chống dùng lại mã vừa bị lộ).
 */
export function checkTotpCode(secret: string, token: string): number | null {
  const clean = String(token || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(clean)) return null;
  const delta = totp.checkDelta(clean, secret);
  if (delta === null || delta === undefined) return null;
  return Math.floor(Date.now() / 1000 / STEP_SECONDS) + delta;
}

export function verifyTotpCode(secret: string, token: string): boolean {
  return checkTotpCode(secret, token) !== null;
}

/** Mã khôi phục dạng xxxxx-xxxxx (hex) — dùng khi mất điện thoại */
export function generateRecoveryCodes(count = 8): string[] {
  return Array.from({ length: count }, () => {
    const h = randomBytes(5).toString('hex');
    return `${h.slice(0, 5)}-${h.slice(5)}`;
  });
}

export function normalizeRecoveryCode(code: string): string {
  return String(code || '').trim().toLowerCase().replace(/\s/g, '');
}

export function isRecoveryCodeFormat(code: string): boolean {
  return /^[0-9a-f]{5}-?[0-9a-f]{5}$/.test(normalizeRecoveryCode(code));
}

/** Mã khôi phục đủ ngẫu nhiên nên chỉ cần SHA-256 (không cần bcrypt chậm) */
export function hashRecoveryCode(code: string): string {
  const c = normalizeRecoveryCode(code).replace('-', '');
  return createHash('sha256').update(c).digest('hex');
}
