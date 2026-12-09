/**
 * Quy tắc validation dùng chung cho đầu vào (backend), khớp với frontend (assets/validators.js).
 */

// Mật khẩu: >= 8 ký tự, có chữ, số và ký tự đặc biệt (@$!%*#?&), tối đa 64 ký tự
export const PASSWORD_REGEX =
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,64}$/;
export const PASSWORD_MESSAGE =
  'Mật khẩu phải dài 8-64 ký tự, gồm chữ cái, chữ số và ít nhất 1 ký tự đặc biệt (@$!%*#?&).';

// Tên người dùng: chữ cái (có dấu tiếng Việt), khoảng trắng, dấu nháy/gạch; 1-50 ký tự
export const NAME_REGEX = /^[\p{L}][\p{L}\s'.-]{0,49}$/u;
export const NAME_MESSAGE =
  'Tên chỉ được chứa chữ cái, khoảng trắng, dấu chấm, nháy đơn hoặc gạch ngang (tối đa 50 ký tự).';

export const OTP_REGEX = /^[A-Za-z0-9]{6}$/;

export const MAX_EMAIL_LENGTH = 100;
export const MAX_TEXT_LENGTH = 5000;
export const MAX_URL_LENGTH = 1000;

/** Các loại file được phép upload */
export const ALLOWED_UPLOAD_MIME = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/aac',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];
export const ALLOWED_UPLOAD_EXT =
  /\.(jpe?g|png|gif|webp|mp4|webm|mov|mp3|wav|aac|pdf|docx?|txt)$/i;
export const MAX_UPLOAD_SIZE = 50 * 1024 * 1024; // 50MB / file
export const MAX_UPLOAD_FILES = 10;
