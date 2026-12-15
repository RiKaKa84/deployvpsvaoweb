export function isValidEmail (email) {
  // eslint-disable-next-line no-useless-escape
  const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
  return re.test(email)
}

export function isValidUserName (name) {
  // eslint-disable-next-line no-useless-escape
  const re = /^[a-zA-Z][a-zA-Z\s]*$/
  return re.test(name)
}

function removeAscent (str) {
  if (str === null || str === undefined) { return str }
  str = str.toLowerCase()
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a')
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e')
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i')
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o')
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u')
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y')
  str = str.replace(/đ/g, 'd')
  return str
}

export function isValidNameVN (string) {
  // Chỉ cho phép chữ cái (có dấu tiếng Việt), khoảng trắng, dấu chấm/nháy/gạch; 1-50 ký tự
  // (khớp với NAME_REGEX ở backend: src/common/validation/validation.constants.ts)
  if (!string) { return false }
  string = String(string).normalize('NFC')
  if (string.length > 50) { return false }
  const re = /^[a-zA-Z][a-zA-Z\s'.-]{0,49}$/
  return re.test(removeAscent(string.trim()))
}

export function isValidName (name) {
  // eslint-disable-next-line no-useless-escape
  const re = /^[a-zA-Z0-9]([._](?![._])|[a-zA-Z0-9]){6,18}[a-zA-Z0-9]$/
  return re.test(name)
}
export function isValidPassword (pass) {
  // eslint-disable-next-line no-useless-escape
  // const re = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/
  // 8-64 ký tự, có chữ, số và ký tự đặc biệt — khớp PASSWORD_REGEX ở backend
  const re = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,64}$/
  return re.test(pass)
}

export function isValidCost (price) {
  // eslint-disable-next-line no-useless-escape
  const re = /^\d+(\.\d{2})?$/
  return re.test(price)
}
export function isValidPhone (phone) {
  // eslint-disable-next-line no-useless-escape
  const re = /\(?([0-9]{3})\)?([ .-]?)([0-9]{3})\2([0-9]{4})/

  return re.test(phone)
}

// map object thanh key=value

export function valiQuery (query) {
  return Object.entries(query)
    .map(([key, value]) =>
          `${key}=${value}`
    )
    .join('&')
}

// ---- Bổ sung validation đầu vào ----

// Giới hạn độ dài nội dung (bài viết, bình luận, tin nhắn)
export const MAX_TEXT_LENGTH = 5000
export function isValidText (text, max = MAX_TEXT_LENGTH) {
  return typeof text === 'string' && text.trim().length > 0 && text.length <= max
}

export function isValidOtp (otp) {
  return /^[A-Za-z0-9]{6}$/.test(otp)
}

// Kiểm tra file trước khi upload (backend cũng kiểm tra lại)
export const ALLOWED_UPLOAD_EXT = /\.(jpe?g|png|gif|webp|mp4|webm|mov|mp3|wav|aac|pdf|docx?|txt)$/i
export const MAX_UPLOAD_SIZE = 50 * 1024 * 1024
export function isValidUploadFile (file) {
  return !!file && ALLOWED_UPLOAD_EXT.test(file.name || '') && file.size <= MAX_UPLOAD_SIZE
}

// Escape HTML khi buộc phải chèn chuỗi người dùng vào v-html
export function escapeHtml (str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
