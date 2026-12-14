<template>
  <div class="dc-muted p-6">
    Đang chuyển tới Ví token…
  </div>
</template>

<script>
// Trang cũ đã được thay bằng Ví token (/wallet): nạp bằng QR, tặng token, lịch sử
export default {
  middleware ({ redirect }) {
    return redirect("/wallet")
  }
}
</script>
