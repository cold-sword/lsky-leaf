<script lang="ts" setup>
import {
  darkTheme,
  dateZhCN,
  dateEnUS,
  lightTheme,
  NConfigProvider,
  NGlobalStyle,
  NModalProvider,
  NDialogProvider,
  NMessageProvider,
  NNotificationProvider,
  zhCN,
  enUS,
  type GlobalThemeOverrides,
} from 'naive-ui';
import {useThemeStore} from "@/stores/theme";
import {computed, onMounted, watch} from "vue";
import Boot from "@/Boot.vue";
import {useLocaleStore} from "@/stores/locale";

const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const theme = computed(() => themeStore.isDark ? darkTheme : lightTheme)
// 绿叶主题配色（与 tailwind.config.js 中 leaf 色板一致）
const fontFamily = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif'
const lightOverrides: GlobalThemeOverrides = {
  common: {
    fontFamily,
    fontWeightStrong: '600',
    primaryColor: '#10994f',
    primaryColorHover: '#1bb964',
    primaryColorPressed: '#107842',
    primaryColorSuppl: '#1bb964',
    infoColor: '#0f8f7e',
    infoColorHover: '#14a893',
    infoColorPressed: '#0b7365',
    infoColorSuppl: '#14a893',
    successColor: '#10994f',
    successColorHover: '#1bb964',
    successColorPressed: '#107842',
    successColorSuppl: '#1bb964',
    borderRadius: '10px',
    borderRadiusSmall: '6px',
    bodyColor: '#f5f8f5',
  },
  Card: {
    borderRadius: '16px',
  },
  Menu: {
    itemColorActive: 'rgba(16, 153, 79, .10)',
    itemColorActiveHover: 'rgba(16, 153, 79, .14)',
    itemTextColorActive: '#107842',
    itemIconColorActive: '#10994f',
    borderRadius: '10px',
  },
}
const darkOverrides: GlobalThemeOverrides = {
  common: {
    fontFamily,
    fontWeightStrong: '600',
    primaryColor: '#41d383',
    primaryColorHover: '#7ee8ad',
    primaryColorPressed: '#1bb964',
    primaryColorSuppl: '#7ee8ad',
    infoColor: '#2dd4bf',
    infoColorHover: '#5eead4',
    infoColorPressed: '#14b8a6',
    infoColorSuppl: '#5eead4',
    successColor: '#41d383',
    successColorHover: '#7ee8ad',
    successColorPressed: '#1bb964',
    successColorSuppl: '#7ee8ad',
    borderRadius: '10px',
    borderRadiusSmall: '6px',
    bodyColor: '#0e1411',
    cardColor: '#151c18',
    modalColor: '#151c18',
    popoverColor: '#1a231e',
  },
  Card: {
    borderRadius: '16px',
  },
  Layout: {
    color: '#0e1411',
    siderColor: '#111814',
    headerColor: '#111814',
  },
  Menu: {
    itemColorActive: 'rgba(65, 211, 131, .12)',
    itemColorActiveHover: 'rgba(65, 211, 131, .16)',
    itemTextColorActive: '#7ee8ad',
    itemIconColorActive: '#41d383',
    borderRadius: '10px',
  },
}
const themeOverrides = computed(() => themeStore.isDark ? darkOverrides : lightOverrides)

const setBodyTheme = (isDark: boolean) => {
  if (isDark) {
    document.body.classList.add('dark')
  } else {
    document.body.classList.remove('dark')
  }
}

// ===== 悬浮玻璃：阴影与高光跟随鼠标（全站，见 index.css「悬浮玻璃」） =====
const FX_SELECTOR = '.leaf-card, .leaf-btn, .fx-float, .leaf-ambient .n-card:not(.n-modal)'
let fxActive: HTMLElement[] = []
let fxRaf = 0
let fxEvent: PointerEvent | null = null

function fxReset(el: HTMLElement) {
  el.style.removeProperty('--fx-mx')
  el.style.removeProperty('--fx-my')
  el.style.removeProperty('--fx-sx')
  el.style.removeProperty('--fx-sy')
}

function fxUpdate() {
  fxRaf = 0
  const e = fxEvent
  if (!e) return
  const chain: HTMLElement[] = []
  let el = (e.target as Element | null)?.closest?.(FX_SELECTOR) as HTMLElement | null
  while (el) {
    chain.push(el)
    el = el.parentElement?.closest(FX_SELECTOR) as HTMLElement | null
  }
  for (const old of fxActive) if (!chain.includes(old)) fxReset(old)
  fxActive = chain
  for (const node of chain) {
    const r = node.getBoundingClientRect()
    if (!r.width || !r.height) continue
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    // 鼠标像一盏灯：阴影朝鼠标的反方向偏移
    const k = Math.min(1, 260 / Math.max(r.width, r.height))
    node.style.setProperty('--fx-mx', `${(x * 100).toFixed(1)}%`)
    node.style.setProperty('--fx-my', `${(y * 100).toFixed(1)}%`)
    node.style.setProperty('--fx-sx', `${((0.5 - x) * 26 * (0.5 + k)).toFixed(1)}px`)
    node.style.setProperty('--fx-sy', `${(12 + (0.5 - y) * 20 * (0.5 + k)).toFixed(1)}px`)
  }
}

function onFxMove(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  fxEvent = e
  if (!fxRaf) fxRaf = requestAnimationFrame(fxUpdate)
}

function onFxLeave() {
  fxActive.forEach(fxReset)
  fxActive = []
}

onMounted(() => {
  document.addEventListener('pointermove', onFxMove, {passive: true})
  document.documentElement.addEventListener('pointerleave', onFxLeave)

  // 设置 body 上的 dark 类
  // 这么做是因为 native ui 中使用编程式 api 的组件时，dom 在 app 外，会导致 tailwindcss 的 dark 失效
  setBodyTheme(themeStore.isDark)
  watch(() => themeStore.isDark, value => setBodyTheme(value))
})

</script>

<template>
  <NConfigProvider
    :date-locale="localeStore.locale === 'zh-CN' ? dateZhCN : dateEnUS"
    :locale="localeStore.locale === 'zh-CN' ? zhCN : enUS"
    :theme="theme"
    :theme-overrides="themeOverrides"
    abstract
  >
    <NGlobalStyle/>

    <NModalProvider>
      <NNotificationProvider placement="top-right" :max="6">
        <NMessageProvider placement="bottom-right">
          <NDialogProvider>
            <Boot/>
          </NDialogProvider>
        </NMessageProvider>
      </NNotificationProvider>
    </NModalProvider>
  </NConfigProvider>
</template>
