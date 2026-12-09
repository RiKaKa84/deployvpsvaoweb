const STORAGE_KEY = 'dcomm_language'
const translations = {
  'Search': 'Tìm kiếm', 'Home': 'Trang chủ', 'Following': 'Đang theo dõi', 'All posts': 'Tất cả bài viết',
  'Explore': 'Khám phá', 'Profile': 'Trang cá nhân', 'Friends': 'Bạn bè', 'Messages': 'Tin nhắn',
  'Notifications': 'Thông báo', 'Settings': 'Cài đặt', 'Account security': 'Bảo mật tài khoản',
  'Policy & Safety': 'Chính sách & An toàn', 'Admin': 'Quản trị', 'Feed': 'Bảng tin', 'Personal': 'Cá nhân',
  'System': 'Hệ thống', 'Language': 'Ngôn ngữ', 'Dark mode': 'Giao diện tối', 'Light mode': 'Giao diện sáng',
  'Edit cover photo': 'Chỉnh sửa ảnh bìa', 'Edit profile photo': 'Chỉnh sửa ảnh đại diện',
  'Posts': 'Bài viết', 'Tokens': 'Token', 'Medias': 'Ảnh và video', 'No Content': 'Chưa có nội dung',
  'About': 'Giới thiệu', 'Show more': 'Xem thêm', 'Member Since ': 'Thành viên từ năm ',
  'Follower': 'Người theo dõi', 'Post': 'Bài viết', 'Edit': 'Chỉnh sửa', 'Save': 'Lưu', 'Cancel': 'Hủy',
  'Delete': 'Xóa', 'Share': 'Chia sẻ', 'Like': 'Thích', 'Comment': 'Bình luận', 'Reply': 'Trả lời',
  'Write here...': 'Nhập nội dung...', 'Loading...': 'Đang tải...', 'No data': 'Không có dữ liệu',
  'Log out': 'Đăng xuất', 'My settings': 'Cài đặt của tôi', 'Administrators': 'Quản trị viên',
  'Xem trang cá nhân': 'View profile', 'Giao diện tối': 'Dark mode', 'Giao diện sáng': 'Light mode'
}
const reverseTranslations = Object.keys(translations).reduce((out, en) => { out[translations[en]] = en; return out }, {})
const originalText = new WeakMap()

function translateDom (lang) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) {
    const original = originalText.get(node) || node.nodeValue
    originalText.set(node, original)
    const trimmed = original.trim()
    const translated = lang === 'vi' ? (translations[trimmed] || reverseTranslations[trimmed]) : (reverseTranslations[trimmed] || trimmed)
    if (translated && translated !== trimmed) node.nodeValue = original.replace(trimmed, translated)
  }
}

export default (context, inject) => {
  const language = {
    current: 'vi',
    set (value) {
      this.current = value === 'en' ? 'en' : 'vi'
      localStorage.setItem(STORAGE_KEY, this.current)
      document.documentElement.lang = this.current
      translateDom(this.current)
      window.dispatchEvent(new CustomEvent('dcomm-language-change', { detail: this.current }))
    },
    t (vi, en) { return this.current === 'en' ? en : vi }
  }
  language.current = localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'vi'
  document.documentElement.lang = language.current
  const observer = new MutationObserver(() => translateDom(language.current))
  observer.observe(document.body, { childList: true, subtree: true })
  translateDom(language.current)
  inject('language', language)
}
