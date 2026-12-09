<template>
  <div class="grid grid-cols-8 w-full gap-6">
    <article class="policy lg:col-span-6 col-span-8 text-gray-200">
      <header class="policy-hero">
        <a-icon type="safety-certificate" class="text-4xl text-indigo-300" />
        <div>
          <h1 class="text-2xl font-bold text-white">
            Chính sách bảo mật & An toàn trực tuyến
          </h1>
          <p class="text-sm text-gray-400">
            DCOMM cam kết bảo vệ dữ liệu cá nhân của bạn theo Nghị định 13/2023/NĐ-CP.
          </p>
        </div>
      </header>

      <nav class="policy-toc">
        <a v-for="s in sections" :key="s.id" :href="`#${s.id}`">{{ s.title }}</a>
      </nav>

      <section id="du-lieu" class="policy-card">
        <h2>1. Dữ liệu chúng tôi thu thập</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div v-for="d in dataTypes" :key="d.title" class="policy-tile">
            <a-icon :type="d.icon" class="text-xl text-indigo-300" />
            <p class="font-medium text-white mt-2">
              {{ d.title }}
            </p>
            <p class="text-xs text-gray-400 mt-1">
              {{ d.text }}
            </p>
          </div>
        </div>
      </section>

      <section id="bao-ve" class="policy-card">
        <h2>2. Chúng tôi bảo vệ dữ liệu như thế nào</h2>
        <ul class="policy-list">
          <li v-for="p in protections" :key="p.title">
            <a-icon :type="p.icon" class="text-green-400 mt-1" />
            <div>
              <b class="text-white">{{ p.title }}</b>
              <p class="text-sm text-gray-400">
                {{ p.text }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section id="quyen" class="policy-card">
        <h2>3. Quyền của bạn</h2>
        <ul class="policy-list">
          <li><a-icon type="eye" class="text-indigo-300 mt-1" /><div><b class="text-white">Xem và chỉnh sửa</b><p class="text-sm text-gray-400">Thông tin cá nhân trong <nuxt-link to="/user-setting/profile" class="text-indigo-300">Cài đặt</nuxt-link>.</p></div></li>
          <li><a-icon type="history" class="text-indigo-300 mt-1" /><div><b class="text-white">Theo dõi hoạt động</b><p class="text-sm text-gray-400">Lịch sử đăng nhập và thiết bị trong <nuxt-link to="/user-setting/security" class="text-indigo-300">Bảo mật tài khoản</nuxt-link>.</p></div></li>
          <li><a-icon type="logout" class="text-indigo-300 mt-1" /><div><b class="text-white">Thu hồi phiên đăng nhập</b><p class="text-sm text-gray-400">Đăng xuất khỏi mọi thiết bị bất cứ lúc nào.</p></div></li>
          <li><a-icon type="flag" class="text-indigo-300 mt-1" /><div><b class="text-white">Báo cáo vi phạm</b><p class="text-sm text-gray-400">Dùng chức năng Report trên bài viết hoặc trang cá nhân; quản trị viên xử lý trong 24 giờ.</p></div></li>
        </ul>
      </section>

      <section id="an-toan" class="policy-card">
        <h2>4. Nhận diện lừa đảo & giữ an toàn</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div v-for="t in tips" :key="t.title" class="policy-tip" :class="t.bad ? 'border-red-500/40' : 'border-green-500/40'">
            <p class="font-medium" :class="t.bad ? 'text-red-300' : 'text-green-300'">
              <a-icon :type="t.bad ? 'close-circle' : 'check-circle'" class="mr-1" />{{ t.title }}
            </p>
            <p class="text-sm text-gray-400 mt-1">
              {{ t.text }}
            </p>
          </div>
        </div>
      </section>

      <section id="su-co" class="policy-card">
        <h2>5. Khi nghi ngờ tài khoản bị xâm nhập</h2>
        <ol class="list-decimal ml-5 space-y-1 text-sm">
          <li>Vào <nuxt-link to="/user-setting/security" class="text-indigo-300">Bảo mật tài khoản</nuxt-link>, bấm <b>Đăng xuất mọi thiết bị</b>.</li>
          <li>Đổi mật khẩu mới (8-64 ký tự, có chữ, số, ký tự đặc biệt), không dùng lại mật khẩu cũ.</li>
          <li>Kiểm tra bài viết, tin nhắn lạ được gửi từ tài khoản của bạn và xóa chúng.</li>
          <li>Báo cho quản trị viên qua chức năng Report để được hỗ trợ.</li>
        </ol>
        <p class="text-xs text-gray-500 mt-3">
          Khi có sự cố rò rỉ dữ liệu, DCOMM sẽ thông báo cho người dùng bị ảnh hưởng trong vòng 72 giờ.
        </p>
      </section>
    </article>
    <div class="col-span-2 lg:flex hidden">
      <MainRight class="sticky top-[142px] self-start" />
    </div>
  </div>
</template>

<script>
import MainRight from '~/components/main_layout/MainRight.vue'
export default {
  components: { MainRight },
  head () { return { title: 'Chính sách bảo mật · DCOMM' } },
  data () {
    return {
      sections: [
        { id: 'du-lieu', title: 'Dữ liệu thu thập' },
        { id: 'bao-ve', title: 'Cách bảo vệ' },
        { id: 'quyen', title: 'Quyền của bạn' },
        { id: 'an-toan', title: 'Nhận diện lừa đảo' },
        { id: 'su-co', title: 'Khi có sự cố' }
      ],
      dataTypes: [
        { icon: 'idcard', title: 'Thông tin tài khoản', text: 'Email, họ tên, ảnh đại diện, ngày sinh bạn tự cung cấp.' },
        { icon: 'file-text', title: 'Nội dung bạn tạo', text: 'Bài viết, bình luận, tin nhắn, ảnh/video tải lên.' },
        { icon: 'desktop', title: 'Dữ liệu kỹ thuật', text: 'IP, trình duyệt, thời gian đăng nhập — dùng để bảo vệ tài khoản.' }
      ],
      protections: [
        { icon: 'lock', title: 'Mã hóa đường truyền HTTPS', text: 'Toàn bộ kết nối qua chứng chỉ SSL, có tường lửa ứng dụng (WAF) Cloudflare chặn tấn công.' },
        { icon: 'key', title: 'Mật khẩu được băm bcrypt', text: 'Không ai, kể cả quản trị viên, đọc được mật khẩu của bạn.' },
        { icon: 'team', title: 'Phân quyền chặt chẽ', text: 'Chỉ quản trị viên được cấp quyền mới truy cập chức năng quản trị; mọi thao tác đều được ghi nhật ký.' },
        { icon: 'audit', title: 'Giám sát & ghi log tự động', text: 'Đăng nhập bất thường, dò mật khẩu, tấn công injection đều được ghi lại và cảnh báo.' },
        { icon: 'cloud-server', title: 'Sao lưu hằng ngày', text: 'Dữ liệu được sao lưu lúc 02:30 mỗi ngày, có kiểm tra toàn vẹn và quy trình phục hồi.' }
      ],
      tips: [
        { bad: true, title: 'Tin nhắn đòi mật khẩu / mã OTP', text: 'DCOMM không bao giờ hỏi mật khẩu hay OTP qua tin nhắn, email hay điện thoại.' },
        { bad: true, title: 'Link lạ "nhận quà", "xác minh tài khoản"', text: 'Không bấm. Kiểm tra tên miền trên thanh địa chỉ trước khi đăng nhập.' },
        { bad: false, title: 'Dùng mật khẩu riêng cho DCOMM', text: 'Không dùng lại mật khẩu của email, ngân hàng hay mạng xã hội khác.' },
        { bad: false, title: 'Xem lại thiết bị đăng nhập định kỳ', text: 'Thấy thiết bị lạ? Đăng xuất mọi thiết bị và đổi mật khẩu ngay.' },
        { bad: true, title: 'Đăng CCCD, số tài khoản công khai', text: 'Thông tin này có thể bị lợi dụng để giả mạo bạn.' },
        { bad: false, title: 'Báo cáo tài khoản giả mạo', text: 'Dùng nút Report — mỗi báo cáo giúp cộng đồng an toàn hơn.' }
      ]
    }
  }
}
</script>

<style lang="scss">
.policy { @apply flex flex-col gap-4 pb-10; }
.policy-hero { @apply flex items-center gap-4 p-5 rounded-2xl bg-gray_850 border border-indigo-500/30; }
.policy-toc { @apply flex flex-wrap gap-2; }
.policy-toc a { @apply text-xs px-3 py-1.5 rounded-full bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white; }
.policy-card { @apply p-5 rounded-2xl bg-gray_850 border border-gray-700 scroll-mt-24; }
.policy-card h2 { @apply text-lg font-semibold text-white mb-3; }
.policy-tile { @apply p-4 rounded-xl bg-gray-800/60 border border-gray-700; }
.policy-list { @apply space-y-3; }
.policy-list li { @apply flex gap-3; }
.policy-tip { @apply p-4 rounded-xl bg-gray-800/60 border; }
</style>
