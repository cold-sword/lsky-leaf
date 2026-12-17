<script lang="ts" setup>
import {type Component, computed, nextTick, onBeforeUnmount, onMounted, watch} from 'vue'
import {h, ref} from 'vue'
import type {MenuOption} from 'naive-ui'
import {NIcon, NLayoutSider, NMenu,} from 'naive-ui'
import {
  AlbumsOutline as AlbumsOutlineIcon,
  CartOutline as CartOutlineIcon,
  EarthOutline as EarthOutlineIcon,
  ImagesOutline as ImagesOutlineIcon,
  ListOutline as ListOutlineIcon,
  OptionsOutline as OptionsOutlineIcon,
  PieChartOutline as PieChartOutlineIcon,
  ShareSocialOutline as ShareSocialOutlineIcon,
  SearchOutline as SearchOutlineIcon,
  AnalyticsOutline as AnalyticsOutlineIcon,
  PersonOutline as PersonOutlineIcon,
} from '@vicons/ionicons5'
import {useLayoutStore} from "@/stores/layout"
import {useDeviceStore} from "@/stores/device";
import {useConfigStore} from "@/stores/config";
import number from "../utils/number";
import {useUserStore} from "@/stores/user";
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useSite} from "@/composables/useSite";
import LeafMark from "@/components/Leaf/LeafMark.vue";

const { t } = useI18n()

function renderIcon(icon: Component) {
  return () => h(NIcon, null, {default: () => h(icon)})
}

const menuOptions = computed<MenuOption[]>(() => {
  const options: MenuOption[] = []
  
  // 根据配置决定是否显示广场
  if (configStore.configs?.app?.enable_explore) {
    options.push({
      label: t('Square'),
      key: '/explore',
      icon: renderIcon(SearchOutlineIcon),
    })
  }
  
  options.push({
    label: t('Dashboard'),
    key: '/user/dashboard',
    icon: renderIcon(PieChartOutlineIcon),
  })
  
  options.push({
    type: 'group',
    label: t('General'),
    key: 'basic',
    children: [
      {
        label: t('My Photos'),
        key: '/user/photos',
        icon: renderIcon(ImagesOutlineIcon),
      },
      {
        label: t('My Albums'),
        key: '/user/albums',
        icon: renderIcon(AlbumsOutlineIcon),
      },
      {
        label: t('My Shares'),
        key: '/user/shares',
        icon: renderIcon(ShareSocialOutlineIcon),
      },
    ]
  })
  
  options.push({
    type: 'group',
    label: t('Finance'),
    key: 'finance',
    children: [
      {
        label: t('Purchase Subscription'),
        key: '/user/plans',
        icon: renderIcon(CartOutlineIcon),
      },
      {
        label: t('My Orders'),
        key: '/user/orders',
        icon: renderIcon(ListOutlineIcon),
      },
    ]
  })
  
  options.push({
    type: 'group',
    label: t('Others'),
    key: 'other',
    children: [
      {
        label: t('My Tickets'),
        key: '/user/tickets',
        icon: renderIcon(EarthOutlineIcon),
      },
      {
        label: t('My Tokens'),
        key: '/user/tokens',
        icon: renderIcon(AnalyticsOutlineIcon),
      },
      {
        label: t('Profile'),
        key: '/user/profile',
        icon: renderIcon(PersonOutlineIcon),
      },
      {
        label: t('Settings'),
        key: '/user/settings',
        icon: renderIcon(OptionsOutlineIcon),
      }
    ]
  })
  
  return options
})
const route = useRoute()
const activeKey = ref(route.path)
const layoutStore = useLayoutStore()
const deviceStore = useDeviceStore()
const configStore = useConfigStore()
const userStore = useUserStore()
const router = useRouter()
const {title: siteTitle} = useSite()
const changeMenu = (key: string, item: MenuOption) => {
  router.push(key).then(() => {
    if (deviceStore.isMobile) {
      layoutStore.setSidebarOpen(false)
    }
  })
}
watch(() => route.path, value => activeKey.value = value)

// ===== 选中滑块：跟随当前菜单项滑动 =====
const menuWrapRef = ref<HTMLElement | null>(null)
const indicator = ref({x: 0, y: 0, w: 0, h: 0, show: false, instant: true})

function updateIndicator(instant = false) {
  nextTick(() => {
    const wrap = menuWrapRef.value
    const el = wrap?.querySelector('.n-menu-item-content--selected') as HTMLElement | null
    if (!wrap || !el) {
      indicator.value = {...indicator.value, show: false}
      return
    }
    const wr = wrap.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    indicator.value = {
      x: r.left - wr.left + wrap.scrollLeft,
      y: r.top - wr.top + wrap.scrollTop,
      w: r.width,
      h: r.height,
      show: true,
      // 首次出现 / 侧栏刚展开时直接定位，不做滑动
      instant: instant || !indicator.value.show,
    }
  })
}

watch(activeKey, () => updateIndicator())
watch(() => layoutStore.isSidebarOpen, (open) => open && setTimeout(() => updateIndicator(true), 320))
// ===== 自适应密度：任何屏幕高度都完整显示全部菜单项 =====
const panelRef = ref<HTMLElement | null>(null)
const density = ref({itemH: 40, gap: 2, groupH: 30, icon: 30, compact: false, ultra: false})

function fitMenu() {
  const panel = panelRef.value
  const wrap = menuWrapRef.value
  if (!panel || !wrap) return
  // 面板很矮时（如手机横屏）：品牌区与容量卡片紧凑；极矮时隐藏品牌区（顶栏已有菜单按钮与 logo）
  // 按面板高度判断，与菜单密度无关，避免来回切换
  const compact = panel.clientHeight < 600
  const ultra = panel.clientHeight < 440
  if (compact !== density.value.compact || ultra !== density.value.ultra) {
    density.value = {...density.value, compact, ultra}
    nextTick(fitMenu)
    return
  }
  const items = wrap.querySelectorAll('.n-menu-item').length
  const groups = wrap.querySelectorAll('.n-menu-item-group-title').length
  if (!items) return
  const avail = wrap.clientHeight - 6
  const fits = (itemH: number, gap: number, groupH: number) => items * (itemH + gap) + groups * groupH <= avail
  // 优先保留分组标题、再压缩条目高度；最后才隐藏分组标题
  const plans: Array<[number, number, number]> = [[30, 40, 34], [20, 36, 28], [0, 40, 22]]
  let pick = {itemH: 22, gap: 0, groupH: 0}
  outer:
  for (const [groupH, maxH, minH] of plans) {
    for (let itemH = maxH; itemH >= minH; itemH--) {
      const gap = itemH >= 34 ? 2 : itemH >= 26 ? 1 : 0
      if (fits(itemH, gap, groupH)) {
        pick = {itemH, gap, groupH}
        break outer
      }
    }
  }
  const next = {...pick, icon: Math.max(18, Math.min(30, pick.itemH - 10)), compact, ultra}
  const cur = density.value
  if (next.itemH !== cur.itemH || next.groupH !== cur.groupH || next.gap !== cur.gap) {
    density.value = next
  }
  updateIndicator(true)
}

let fitObserver: ResizeObserver | null = null
const onResize = () => updateIndicator(true)
onMounted(() => {
  fitObserver = new ResizeObserver(() => fitMenu())
  if (panelRef.value) fitObserver.observe(panelRef.value)
  nextTick(fitMenu)
  updateIndicator(true)
  // 菜单渲染、字体加载后再校正一次
  setTimeout(() => updateIndicator(true), 300)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  fitObserver?.disconnect()
})

const storagePercent = computed(() => {
  const total = userStore.profile?.total_storage || 0
  return total > 0 ? Math.min(100, ((userStore.profile?.used_storage || 0) / total) * 100) : 0
})
</script>

<template>
  <Transition>
    <div
      v-if="deviceStore.isMobile && layoutStore.isSidebarOpen"
      class="fixed inset-0 z-[9] w-full bg-black/25 backdrop-blur-[3px]"
      @click="layoutStore.setSidebarOpen(false)"
    />
  </Transition>

  <NLayoutSider
    :collapsed="! layoutStore.isSidebarOpen"
    :collapsed-width="0"
    :native-scrollbar="true"
    :position="deviceStore.isMobile ? 'absolute' : 'static'"
    :width="264"
    class="leaf-sider z-10"
    collapse-mode="transform"
    content-class="h-full p-3"
  >
    <!-- 悬浮玻璃面板 -->
    <div
      ref="panelRef"
      class="leaf-sider-panel flex h-full flex-col overflow-hidden rounded-[26px] border fx-glass"
      :class="{'is-compact': density.compact, 'is-ultra': density.ultra, 'is-tight': density.groupH === 0}"
      :style="{
        '--leaf-item-h': `${density.itemH}px`,
        '--leaf-item-gap': `${density.gap}px`,
        '--leaf-group-h': `${density.groupH}px`,
        '--leaf-icon': `${density.icon}px`,
      }"
    >
      <!-- 品牌行：动态叶子 + 站点名 -->
      <button type="button" class="leaf-sider-brand mx-3 mt-3 flex h-[46px] shrink-0 items-center rounded-2xl pl-2 pr-3 text-left" @click="() => router.push('/')">
        <LeafMark data-leaf-home class="mr-2.5 text-[26px]"/>
        <span class="truncate text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-50">{{ siteTitle }}</span>
      </button>

      <div class="leaf-sider-divider mx-5 mb-1 mt-1.5 h-px shrink-0 bg-gradient-to-r from-transparent via-leaf-900/10 to-transparent dark:via-white/10"></div>

      <!-- 菜单：选中态由独立的滑块绘制，切换时滑动过去 -->
      <div ref="menuWrapRef" class="leaf-sider-menu relative min-h-0 flex-1 overflow-y-auto px-2 pb-1">
        <div
          class="leaf-sider-indicator"
          :class="{'is-instant': indicator.instant}"
          :style="{
            transform: `translate(${indicator.x}px, ${indicator.y}px)`,
            width: `${indicator.w}px`,
            height: `${indicator.h}px`,
            opacity: indicator.show ? 1 : 0,
          }"
        ></div>
        <NMenu
          v-model:value="activeKey"
          :collapsed="! layoutStore.isSidebarOpen"
          :collapsed-icon-size="20"
          :collapsed-width="0"
          :icon-size="18"
          :indent="0"
          :options="menuOptions"
          :root-indent="10"
          :on-update-value="changeMenu"
        />
      </div>

      <!-- 容量 -->
      <div class="leaf-sider-storage m-3 mt-1 shrink-0 rounded-2xl border border-white/70 bg-white/45 p-3 dark:border-white/[.06] dark:bg-white/[.04]">
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium text-gray-600 dark:text-gray-300">{{ $t('Storage Usage') }}</span>
          <span class="font-semibold text-leaf-700 dark:text-leaf-300">{{ storagePercent.toFixed(storagePercent < 10 ? 1 : 0) }}%</span>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-leaf-900/[.07] dark:bg-white/10">
          <div
            class="h-full rounded-full bg-gradient-to-r from-leaf-400 to-leaf-600 shadow-[0_0_10px_rgba(65,211,131,.6)] transition-all duration-700"
            :style="{width: `${Math.max(storagePercent, storagePercent > 0 ? 2 : 0)}%`}"
          ></div>
        </div>
        <p class="leaf-sider-storage-detail mt-2 text-[11px] text-gray-500 dark:text-gray-400">
          {{ number.fileSize((userStore.profile?.used_storage || 0) * 1024) }} / {{ number.fileSize((userStore.profile?.total_storage || 0) * 1024) }}
        </p>
      </div>
    </div>
  </NLayoutSider>
</template>

<style scoped>
.v-enter-active,
.v-leave-active {
  transition: opacity 0.25s ease;
}

.v-enter-from,
.v-leave-to {
  opacity: 0;
}
</style>