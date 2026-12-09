// Ảnh lỗi (404, link hỏng, file chưa có trên MinIO) → thay bằng ảnh mặc định,
// tránh hiện chữ "avatar"/"photo" và ô trống trên giao diện.
export default function () {
  const AVATAR = '/default-avatar.svg'
  const IMAGE = '/image-placeholder.svg'
  document.addEventListener('error', (e) => {
    const el = e.target
    if (!el || el.tagName !== 'IMG' || el.dataset.fallbackApplied) { return }
    el.dataset.fallbackApplied = '1'
    const hint = `${el.alt || ''} ${el.className || ''}`.toLowerCase()
    const isAvatar = hint.includes('avatar') || hint.includes('rounded-full')
    el.src = isAvatar ? AVATAR : IMAGE
  }, true)
}
