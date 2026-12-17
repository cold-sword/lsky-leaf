<script lang="ts" setup>
import {NLayoutHeader} from 'naive-ui'
import MoreButton from "@/components/NavBarMenus/MoreButton.vue";
import UserButton from "@/components/NavBarMenus/UserButton.vue";
import UploadButton from "@/components/NavBarMenus/UploadButton.vue";
import SidebarButton from "@/components/NavBarMenus/SidebarButton.vue";
import HeaderTitle from "@/components/NavBarMenus/HeaderTitle.vue";
import LeafMark from "@/components/Leaf/LeafMark.vue";
import {useRoute} from "vue-router";
import LoginButton from "@/components/NavBarMenus/LoginButton.vue";
import {useUserStore} from "@/stores/user";
import ExploreButton from "@/components/NavBarMenus/ExploreButton.vue";
import {useConfigStore} from "@/stores/config";
import {useSite} from "@/composables/useSite";
import {computed} from "vue";
import {useLayoutStore} from "@/stores/layout";
import {useDeviceStore} from "@/stores/device";

const props = defineProps({
  title: {
    type: String,
    required: false,
  },
  showSidebarButton: {
    type: Boolean,
    default: () => false,
  },
  showUploadButton: {
    type: Boolean,
    default: () => false,
  },
  showUserButton: {
    type: Boolean,
    default: () => false,
  },
  bordered: {
    type: Boolean,
    default: () => false,
  },
})

const userStore = useUserStore()
const configStore = useConfigStore()
const {title: siteTitle} = useSite()
const layoutStore = useLayoutStore()
const deviceStore = useDeviceStore()

// 桌面端侧栏展开时，叶子标识在侧栏品牌行里，顶栏不再重复
const route = useRoute()
const isHome = computed(() => route.name === 'home')

const sidebarDocked = computed(() => props.showSidebarButton && !!layoutStore.isSidebarOpen && !deviceStore.isMobile)

// 没有侧边栏时在顶栏显示品牌；标题与站点名称相同时不重复显示
const showBrand = computed(() => !props.showSidebarButton)
const pageTitle = computed(() => (props.title && props.title !== siteTitle.value ? props.title : ''))

// 液态玻璃胶囊：高光跟随鼠标
function onGlassMove(e: PointerEvent) {
  const el = (e.target as HTMLElement | null)?.closest?.('.glass-capsule') as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}
</script>

<template>
  <NLayoutHeader
    class="leaf-float-header pointer-events-none flex h-16 w-full items-center justify-between gap-3 pr-3 transition-all duration-300 md:h-[72px] md:pr-5 z-[2]"
    :class="'pl-3 md:pl-5'"
    position="absolute"
    @pointermove="onGlassMove"
  >
    <!-- 左：品牌 / 侧栏按钮 / 页面标题 -->
    <div
      class="glass-capsule pointer-events-auto min-w-0 max-w-[70%] gap-2 px-1.5"
      :class="{'!invisible': isHome && !props.showSidebarButton}"
    >
      <SidebarButton v-if="props.showSidebarButton"/>

      <!-- 电脑端：标题前不带外框的动态叶子（首页的叶子在大标题前；侧栏展开时在侧栏里） -->
      <LeafMark v-if="!isHome && !sidebarDocked" data-leaf-home class="ml-2 text-[22px]" :class="{'-mr-1': !!pageTitle || showBrand}"/>

      <RouterLink v-if="showBrand && !pageTitle" to="/" class="min-w-0 truncate px-3 text-base font-semibold tracking-tight text-gray-900 dark:text-gray-50" :title="siteTitle">
        {{ siteTitle }}
      </RouterLink>

      <HeaderTitle v-if="pageTitle" :title="pageTitle" class="!text-base pr-3" :class="{'pl-3': !props.showSidebarButton}"/>
    </div>

    <!-- 右：每个功能一个独立胶囊 -->
    <div class="pointer-events-auto flex shrink-0 items-center gap-2">
      <div v-if="configStore.configs?.app?.enable_explore" class="glass-capsule glass-icon">
        <ExploreButton/>
      </div>
      <div v-if="showUploadButton" class="glass-capsule glass-icon">
        <UploadButton/>
      </div>
      <div class="glass-capsule glass-icon">
        <MoreButton/>
      </div>
      <div v-if="!userStore.isLoggedIn" class="glass-capsule glass-text">
        <LoginButton/>
      </div>
      <div v-if="showUserButton && userStore.isLoggedIn" class="glass-capsule glass-icon">
        <UserButton/>
      </div>
    </div>
  </NLayoutHeader>
</template>
