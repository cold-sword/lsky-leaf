<script lang="ts" setup>
import {NLayout, NLayoutContent} from 'naive-ui'
import {useThemeStore} from "@/stores/theme";
import Sidebar from "@/components/Sidebar.vue";
import Header from "@/components/Header.vue";
import {useUserStore} from "@/stores/user";
import {useConfigStore} from "@/stores/config";
import {type CSSProperties, type PropType, provide, ref, watch} from "vue";
import Footer from "@/components/Footer.vue";
import {useLayoutStore} from "@/stores/layout";

const layoutStore = useLayoutStore()
const themeStore = useThemeStore()
const userStore = useUserStore()
const configStore = useConfigStore()

const props = defineProps({
  // 是否显示 header
  showHeader: {
    type: Boolean,
    default: () => true,
  },
  // 是否显示 footer
  showFooter: {
    type: Boolean,
    default: () => true,
  },
  // header title
  headerTitle: {
    type: String,
    default: () => '',
  },
  // 滚动条切换显示 header
  toggleHeader: {
    type: Boolean,
    default: () => true,
  },
  // 滚动条滚动事件
  onScroll: {
    type: Function as PropType<(event: Event) => void>,
    default: () => {}
  },
  contentClass: {
    type: String,
    default: () => ''
  },
  contentStyle: {
    type: Object as PropType<CSSProperties>,
    default: () => ({})
  },
  // 页面顶部时 header 透明（滚动后变为毛玻璃）
  transparentHeader: {
    type: Boolean,
    default: () => false,
  },
  // 绿色光晕 + 网格的氛围背景（首页有动态叶子背景，传 false）
  ambient: {
    type: Boolean,
    default: () => true,
  },
})

const headerTransparent = ref<boolean>(props.transparentHeader)

const headerClass = ref<string[]>([props.toggleHeader ? '!-top-60' : ''])

// 监听 layoutState.toggleHeader 的变化
watch(
  () => props.toggleHeader,
  (newValue) => {
    if (newValue) {
      headerClass.value = ['!-top-60']
    } else {
      headerClass.value = [] // 清除类名
    }
  }
)

// 处理滚动事件
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement
  if (props.toggleHeader) {
    headerClass.value = target.scrollTop > 50 ? ['top-0'] : ['!-top-60']
  }
  if (props.transparentHeader) {
    headerTransparent.value = target.scrollTop < 24
  }

  if (props.onScroll) props.onScroll(e)
}

const scrollContainerRef = ref<HTMLElement | null>(null);

provide('scrollContainerRef', scrollContainerRef);
</script>

<template>
  <NLayout :key="layoutStore.key" :class="{dark: themeStore.isDark}" class="h-full min-h-screen" has-sider>
    <NLayout class="inset-0 h-full" has-sider position="absolute">
      <Sidebar v-if="userStore.isLoggedIn" />
      <NLayout>
        <Header
          :class="[...headerClass, {'is-transparent': headerTransparent}]"
          v-if="props.showHeader"
          :title="props.headerTitle"
          :show-upload-button="userStore.isLoggedIn || configStore.configs?.app?.guest_upload"
          :show-sidebar-button="userStore.isLoggedIn"
          :show-user-button="userStore.isLoggedIn"
        />

        <!-- main -->
        <NLayoutContent
          ref="scrollContainerRef"
          :native-scrollbar="true"
          class="w-full h-full"
          position="absolute"
          :on-scroll="handleScroll"
          :class="{'pt-16': props.showHeader && ! props.toggleHeader && ! props.transparentHeader, 'leaf-ambient': props.ambient}"
          :content-class="['h-full w-full bg-paper dark:bg-paper-dark', props.ambient ? 'leaf-ambient' : '', props.contentClass].join(' ')"
          :content-style="contentStyle"
        >

          <!-- content -->
          <slot/>

          <slot name="footer" v-if="props.showFooter">
            <Footer/>
          </slot>
        </NLayoutContent>
      </NLayout>
    </NLayout>
  </NLayout>
</template>
