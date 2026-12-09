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
  'Xem trang cá nhân': 'View profile', 'Giao diện tối': 'Dark mode', 'Giao diện sáng': 'Light mode',
  'Trang quản trị': 'Admin', 'Người theo dõi': 'Followers', 'Bạn bè': 'Friends', 'Bài viết': 'Posts',
  'Ảnh và video': 'Media', 'Chưa có nội dung': 'No Content', 'Giới thiệu': 'About', 'Xem thêm': 'Show more',
  'Chỉnh sửa ảnh bìa': 'Edit cover photo', 'Chỉnh sửa ảnh đại diện': 'Edit profile photo',
  'Chào Khanh, hoàn thiện tài khoản nhé!': 'Hi Khanh, finish setting up your account!',
  'hồ sơ đầy đủ giúp bạn bè dễ tìm thấy bạn hơn.': 'A complete profile helps friends find you.',
  'Thêm ảnh đại diện': 'Add a profile photo', 'Giúp bạn bè nhận ra bạn': 'Help friends recognize you',
  'Thêm ảnh bìa': 'Add a cover photo', 'Làm trang cá nhân nổi bật': 'Make your profile stand out',
  'Viết giới thiệu': 'Write a bio', 'Vài dòng về sở thích, công việc': 'A little about your interests and work',
  'Kết bạn đầu tiên': 'Add your first friend', 'Tìm người bạn có thể quen': 'Find people you may know',
  'Đăng bài đầu tiên': 'Create your first post', 'Chia sẻ điều bạn đang nghĩ': 'Share what is on your mind',
  'Kiểm tra bảo mật': 'Check your security', 'Xem thiết bị và lịch sử đăng nhập': 'Review devices and sign-in history',
  "What's happening?": 'Bạn đang nghĩ gì?', 'Image/Video': 'Ảnh/Video', 'Everyone': 'Mọi người',
  'Create post': 'Đăng bài', 'New': 'Mới nhất', 'Hot': 'Nổi bật',
  'Bảng tin của bạn đang trống': 'Your feed is empty',
  'Kết bạn và theo dõi mọi người để bài viết của họ xuất hiện ở đây,': 'Add friends and follow people to see their posts here,',
  'hoặc bắt đầu bằng một bài viết của chính bạn.': 'or start by creating your own post.',
  'Chưa có hashtag nào. Thêm #chủ_đề vào': 'No hashtags yet. Add a #topic to',
  'bài viết để tạo xu hướng.': 'a post to start a trend.', 'Xu hướng 7 ngày': '7-day trends',
  'Chính sách bảo mật · An toàn trực tuyến ·': 'Privacy policy · Online safety ·',
  'View profile': 'Xem trang cá nhân', 'Feed': 'Bảng tin', 'Personal': 'Cá nhân', 'System': 'Hệ thống'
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
