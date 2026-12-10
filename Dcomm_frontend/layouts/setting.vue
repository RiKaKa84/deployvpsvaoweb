<template>
  <div class="flex flex-col min-h-[100vh]">
    <header class="app-topbar">
      <div class="relative z-10 w-full flex justify-center bg-[#121212]">
        <MainHeader class="max-w-[1400px] animation-default-header px-1" />
      </div>
      <TopNav />
    </header>
    <div class="grid grid-cols-10 max-w-[1280px] mx-auto app-content--setting gap-4 lg:gap-8 w-full px-2 lg:px-4">
      <div class="st-side col-span-10 lg:col-span-2 shrink">
        <LeftBar class="overflow-y-auto lg:sticky lg:top-[142px] xl:w-[250px] md:w-[220px]" />
      </div>
      <div class="col-span-10 lg:col-span-8 flex min-w-0">
        <nuxt />
      </div>
    </div>
    <Follower v-if="isOpenFollower" />
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import LeftBar from '@/components/user-setting/LeftBar.vue'
import TopNav from '@/components/main_layout/TopNav.vue'
import MainHeader from '@/components/main_layout/MainHeader.vue'
import Follower from '@/components/modal/Follower.vue'
import SocketioService from '@/socket/socketio.service'

export default {
  components: { LeftBar, MainHeader, Follower, TopNav },
  middleware: ['auth'],
  computed: {
    ...mapGetters(['isOpenFollower'])

  },
  beforeDestroy () {
    SocketioService.disconnect()
  },
  beforeMount () {
    if (window.localStorage.getItem('access_token')) {
      SocketioService.setupSocketConnection()
    }
  }
}
</script>

  <style lang="scss">
  #__nuxt{
    font-family: "Inter";
    background-color: #131720;
  }
  .bg-main_color{
    @apply bg-[#131720]
  }
  .bg-btn-hover{
    @apply bg-[#374151]
  }
  @keyframes scaleDefaultAnimation {
    0% {
      transform: scaleX(1.18);
    }
    100% {
      transform: scaleX(1);
    }
  }
  .animation-default-header{
    animation-name: scaleDefaultAnimation;
    animation-duration: 0.6s;
    transition: all ease-in-out;
  }

  body::-webkit-scrollbar
  {
    @apply w-[10px] bg-gray-700 rounded-lg ;
  }

  body::-webkit-scrollbar-thumb
  {
    @apply border-2 border-solid border-gray-600 bg-gray-600 rounded-lg  ;
  }
  </style>
