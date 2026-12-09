// Chặn truy cập trang quản trị ở phía giao diện.
// Lưu ý: đây chỉ là lớp UX — quyền thật được backend kiểm tra bằng RolesGuard (ADMIN).
export default function (context) {
  const isAdmin = localStorage.getItem('isAdmin')
  const token = localStorage.getItem('access_token')
  if (!token || isAdmin !== 'true') {
    context.redirect('/')
    return false
  }
  return true
}
