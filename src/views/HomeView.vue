<script lang="ts" setup>
import Layout from "@/components/Layout.vue";
import {NNumberAnimation, useMessage, type NumberAnimationInst} from "naive-ui"
import {computed, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {useUserStore} from "@/stores/user";
import number from "../utils/number";
import {useLayoutStore} from "@/stores/layout";
import {useRouter} from "vue-router";
import arr from "@/utils/arr";
import {useI18n} from 'vue-i18n'
import eventBus, {EVENTS} from '@/utils/eventBus'
import {useSite} from "@/composables/useSite";
import HomeSection from "@/components/Leaf/HomeSection.vue";
import IconGrid from "@/components/Leaf/IconGrid.vue";
import AdSlot from "@/components/Leaf/AdSlot.vue";
import LeafField from "@/components/Leaf/LeafField.vue";
import LeafTitle from "@/components/Leaf/LeafTitle.vue";
import LeafMark from "@/components/Leaf/LeafMark.vue";
import {heroSceneEnabled, heroSceneProgress} from "@/composables/useHeroScene";

const router = useRouter()
const layoutStore = useLayoutStore()
const userStore = useUserStore()
const message = useMessage()
const i18n = useI18n()
const {site, app, heroTitle, heroDescription, features, scenarios, faq, ad, leafEffect, leafDensity} = useSite()

const numberAnimationInstRef = ref<NumberAnimationInst | null>(null)
// v-for 中的 ref 是数组
const statsAnimationRef = ref<NumberAnimationInst[]>([])

const canUpload = computed(() => !!(app.value.guest_upload || userStore.isLoggedIn))

// 后台设置了首页背景图时作为 hero 的柔和背景
const heroImage = computed<string | null>(() => {
  if (site.value.homepage_background_image_url) return site.value.homepage_background_image_url
  const list: string[] = site.value.homepage_background_images || []
  return list.length ? arr.randomItem(list) : null
})

// 标题开头的 emoji 不参与渐变（渐变裁剪会把彩色 emoji 变成色块）
const heroParts = computed(() => {
  const m = heroTitle.value.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u)
  return m ? {emoji: m[1], text: m[2]} : {emoji: '', text: heroTitle.value}
})

const storageText = computed(() => number.fileSize((app.value.photo_size || 0) * 1024))

const stats = computed(() => [
  {key: 'count', label: i18n.t('leaf.statPhotos'), icon: 'images'},
  {key: 'size', label: i18n.t('leaf.statStorage'), value: storageText.value, icon: 'database'},
  {
    key: 'guest', label: i18n.t('leaf.statGuest'), icon: 'user-clock',
    value: app.value.guest_upload ? i18n.t('leaf.open') : i18n.t('leaf.loginRequired'),
  },
  {
    key: 'register', label: i18n.t('leaf.statRegister'), icon: 'user-plus',
    value: app.value.enable_registration ? i18n.t('leaf.open') : i18n.t('leaf.closed'),
  },
])

const formats = ['JPG', 'PNG', 'GIF', 'WebP', 'AVIF', 'SVG']

// ================= 首屏 → 第二屏过场 =================
// 首屏固定在视口内，滚动推进过场：首屏内容后退虚化 → 叶子汇聚、闪光、迎面迸发 → 第二屏标题浮现
// 启用绿叶动态背景、且访客未开启「减少动态效果」时启用（手机首屏已精简为一屏，同样启用）
const sceneRef = ref<HTMLElement | null>(null)
const reducedMotion = ref(false)
const sceneOn = computed(() => leafEffect.value && !reducedMotion.value)
const sceneP = heroSceneProgress

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}
const heroFade = computed(() => (sceneOn.value ? smooth((sceneP.value - 0.03) / 0.33) : 0))
const heroContentStyle = computed(() => {
  const e = heroFade.value
  if (e <= 0) return {}
  return {
    opacity: String(1 - e),
    transform: `translateY(${-50 * e}px) scale(${1 - 0.1 * e})`,
    filter: e > 0.02 ? `blur(${(7 * e).toFixed(2)}px)` : undefined,
    pointerEvents: e > 0.5 ? 'none' as const : undefined,
  }
})
const statementIn = computed(() => (sceneOn.value ? smooth((sceneP.value - 0.5) / 0.2) : 0))
const statementStyle = computed(() => ({
  opacity: String(statementIn.value),
  transform: `translateY(${(1 - statementIn.value) * 40}px) scale(${0.94 + 0.06 * statementIn.value})`,
}))
const photoCountText = computed(() => Number(app.value.photo_count || 0).toLocaleString())

// ===== 过场主角：大标题前的叶子 =====
// 滚动时叶子脱离标题 → 像落叶一样飘到屏幕中央并放大（周围叶子绕它汇聚）→ 闪光 → 迸发 → 钟摆般荡着落到第二屏标题上方
const stageRef = ref<HTMLElement | null>(null)
const heroMarkRef = ref<any>(null)
const leafSlotRef = ref<HTMLElement | null>(null)
const sceneLeaf = ref({x: 0, y: 0, s: 0, rot: 0, flip: 1, glow: 0, show: false})
let leafRaf = 0
let leafStart: {x: number, y: number, s: number} | null = null

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function measureLeafStart() {
  const stage = stageRef.value
  const mark = heroMarkRef.value?.$el as HTMLElement | undefined
  if (!stage || !mark) return
  const sr = stage.getBoundingClientRect()
  const r = mark.getBoundingClientRect()
  if (r.width < 2) return
  leafStart = {x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2, s: r.width}
}

function updateSceneLeaf(p: number) {
  const stage = stageRef.value
  if (!sceneOn.value || !stage || p <= 0.003) {
    // 停在首屏时以标题前的真实叶子为准，并记录它的位置作为起点
    if (p <= 0.003) measureLeafStart()
    if (sceneLeaf.value.show) sceneLeaf.value = {...sceneLeaf.value, show: false}
    return
  }
  if (!leafStart) measureLeafStart()
  if (!leafStart) return
  const w = stage.clientWidth
  const h = stage.clientHeight
  const big = Math.min(w, h) * (w < 640 ? 0.36 : 0.26)
  const t = performance.now() / 1000
  const a = smooth(p / 0.36)                         // 飘向中央并放大
  const b = smooth((p - 0.5) / 0.24)                 // 落到第二屏
  const glow = Math.exp(-(((p - 0.44) / 0.06) ** 2)) // 闪光
  // 不滚动时也随风轻晃、偶尔翻面（像真实的叶子）
  const idleRot = Math.sin(t * 1.25) * 5 + Math.sin(t * 2.1 + 1) * 2
  const idleFlip = 0.1 * (1 - Math.cos(t * 1.6)) / 2
  // 飘向中央：S 形侧漂，倾斜跟随漂移方向，途中翻面
  let x = lerp(leafStart.x, w / 2, a) + Math.sin(a * Math.PI * 2) * w * 0.04
  let y = lerp(leafStart.y, h / 2, a) - Math.sin(a * Math.PI) * h * 0.08
  let size = lerp(leafStart.s, big, a)
  let rot = Math.cos(a * Math.PI * 2) * 20 * Math.sin(a * Math.PI) + idleRot
  // 途中翻面一次，抵达中央时完全展开（主角完整亮相）
  let flip = 1 - 0.5 * Math.abs(Math.sin(a * Math.PI * 2)) - idleFlip
  if (b > 0) {
    const slot = leafSlotRef.value?.getBoundingClientRect()
    const sr = stage.getBoundingClientRect()
    const ex = slot ? slot.left - sr.left + slot.width / 2 : w / 2
    const ey = slot ? slot.top - sr.top + slot.height / 2 : h * 0.3
    const es = slot ? slot.width : 56
    // 钟摆式飘落：左右荡、倾斜与侧移同相，摆幅逐渐衰减到摆正
    const swing = Math.sin(b * Math.PI * 2.5) * (1 - b)
    x = lerp(x, ex, b) + swing * w * (w < 640 ? 0.08 : 0.05)
    y = lerp(y, ey, b)
    size = lerp(size, es, b)
    rot = lerp(rot, idleRot * 0.6, b) + swing * 28
    flip = lerp(flip, 1 - idleFlip, b) - Math.abs(Math.sin(b * Math.PI * 2)) * 0.4 * (1 - b)
  }
  size *= 1 + glow * 0.14
  sceneLeaf.value = {x, y, s: size, rot, flip: Math.max(0.3, flip), glow, show: true}
  // 可见期间持续逐帧更新（时间驱动的轻晃）
  if (!leafRaf) {
    const tick = () => {
      leafRaf = 0
      if (!sceneLeaf.value.show) return
      updateSceneLeaf(sceneP.value)
    }
    leafRaf = requestAnimationFrame(tick)
  }
}

const sceneLeafStyle = computed(() => {
  const l = sceneLeaf.value
  return {
    width: `${l.s}px`,
    height: `${l.s}px`,
    fontSize: `${l.s}px`,
    opacity: l.show ? '1' : '0',
    transform: `translate(${l.x - l.s / 2}px, ${l.y - l.s / 2}px) rotate(${l.rot}deg) scaleX(${l.flip})`,
    // 柔光强度交给 LeafMark 的伪元素（不用 filter，放大时叶子保持矢量清晰）
    '--leaf-halo': String(0.9 + l.glow * 1.4),
  }
})

function updateScene() {
  const el = sceneRef.value
  if (!el || !sceneOn.value) {
    sceneP.value = 0
    updateSceneLeaf(0)
    return
  }
  const r = el.getBoundingClientRect()
  const total = r.height - window.innerHeight
  sceneP.value = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0
  updateSceneLeaf(sceneP.value)
}

let sceneRaf = 0
function onScroll() {
  if (sceneRaf) return
  sceneRaf = requestAnimationFrame(() => {
    sceneRaf = 0
    updateScene()
  })
}

let motionQuery: MediaQueryList | null = null
const onMediaChange = () => {
  reducedMotion.value = !!motionQuery?.matches
}
watch(sceneOn, (on) => {
  heroSceneEnabled.value = on
  requestAnimationFrame(updateScene)
})

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  onMediaChange()
  motionQuery.addEventListener?.('change', onMediaChange)
  window.addEventListener('resize', onScroll)
  heroSceneEnabled.value = sceneOn.value
  updateScene()

  // 默认关闭左侧导航
  layoutStore.setSidebarOpen(false)
  setTimeout(() => {
    numberAnimationInstRef.value?.play()
    statsAnimationRef.value.forEach((inst) => inst?.play())
  }, 400)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(leafRaf)
  heroSceneEnabled.value = false
  sceneP.value = 0
  cancelAnimationFrame(sceneRaf)
  motionQuery?.removeEventListener?.('change', onMediaChange)
  window.removeEventListener('resize', onScroll)
})

// 处理上传按钮点击
function handleUploadClick() {
  if (!canUpload.value) {
    message.error(i18n.t('Please login before uploading images'))
    router.push({name: 'Login'})
    return
  }
  // 触发全局事件，让 UploadButton 组件响应
  eventBus.emit(EVENTS.TRIGGER_UPLOAD_BUTTON)
}
</script>

<template>
  <Layout
    :toggle-header="false"
    :transparent-header="true"
    :ambient="false"
    :show-footer="true"
    :on-scroll="onScroll"
  >
    <!-- 绿叶动态背景（固定在视口，内容在其上方） -->
    <LeafField v-if="leafEffect" :density="leafDensity"/>

    <div class="relative z-[1]">
    <!-- ================= Hero（宽屏时为固定在视口的过场舞台） ================= -->
    <div
      ref="sceneRef"
      class="relative"
      :class="sceneOn ? 'h-[220vh] lg:h-[260vh]' : ''"
      :data-leaf="sceneOn ? 'stream' : undefined"
    >
    <section
      ref="stageRef"
      class="relative overflow-hidden"
      :class="sceneOn ? 'sticky top-0 h-[100svh]' : ''"
      :data-leaf="sceneOn ? undefined : 'orbit'"
    >
      <div class="pointer-events-none absolute inset-0 leaf-grid-bg [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"></div>
      <div class="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-gradient-to-b from-leaf-300/40 via-leaf-200/20 to-transparent blur-3xl dark:from-leaf-500/20 dark:via-leaf-700/10"></div>
      <div v-if="heroImage" class="pointer-events-none absolute inset-0 bg-cover bg-center opacity-[.12] dark:opacity-[.08]" :style="{backgroundImage: `url(&quot;${heroImage}&quot;)`}"></div>

      <div
        class="relative mx-auto grid min-h-[100svh] max-w-6xl items-center gap-12 px-6 pb-16 pt-28 will-change-transform lg:grid-cols-[1.1fr_1fr] lg:pt-20 [&>*]:min-w-0"
        :style="heroContentStyle"
      >
        <!-- 文案（加载界面结束后依次浮现） -->
        <div class="space-y-7 text-center lg:text-left">
          <span class="leaf-eyebrow leaf-enter" style="--leaf-d: 80ms">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf-400 opacity-60"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-leaf-500"></span>
            </span>
            <i18n-t keypath="leaf.heroBadge" scope="global">
              <template #count>
                <NNumberAnimation ref="numberAnimationInstRef" :to="app.photo_count || 0" :active="false" show-separator/>
              </template>
            </i18n-t>
          </span>

          <h1 style="--leaf-d: 160ms" class="leaf-enter text-4xl font-extrabold leading-[1.15] tracking-tight text-gray-900 sm:text-5xl lg:text-6xl dark:text-white break-words">
            <span v-if="heroParts.emoji" class="mr-1">{{ heroParts.emoji }}</span>
            <LeafMark ref="heroMarkRef" data-leaf-home class="mr-3 !h-[.92em] !w-[.92em]" :style="{opacity: sceneLeaf.show ? 0 : undefined}"/>
            <LeafTitle :text="heroParts.text"/>
          </h1>

          <p style="--leaf-d: 240ms" class="leaf-enter mx-auto max-w-xl text-lg leading-relaxed text-gray-600 lg:mx-0 dark:text-gray-300">{{ heroDescription }}</p>

          <div class="leaf-enter flex flex-col justify-center gap-3 sm:flex-row lg:justify-start" style="--leaf-d: 320ms">
            <button type="button" class="leaf-btn-primary h-12 px-6 text-base" @click="handleUploadClick">
              <FontAwesomeIcon data-leaf-upload-btn :icon="['fas', 'cloud-arrow-up']"/>
              {{ $t('Upload Now') }}
            </button>
            <button v-if="userStore.isLoggedIn" type="button" class="leaf-btn-ghost h-12 px-6 text-base" @click="router.push('/user/dashboard')">
              <FontAwesomeIcon :icon="['fas', 'gauge-high']"/>
              {{ $t('User Center') }}
            </button>
            <button v-else type="button" class="leaf-btn-ghost h-12 px-6 text-base" @click="router.push({name: 'Login'})">
              <FontAwesomeIcon :icon="['fas', 'right-to-bracket']"/>
              {{ $t('leaf.loginOrRegister') }}
            </button>
            <button v-if="app.enable_explore" type="button" class="leaf-btn-ghost h-12 px-6 text-base" @click="router.push('/explore')">
              <FontAwesomeIcon :icon="['far', 'compass']"/>
              {{ $t('Exploration Square') }}
            </button>
          </div>

          <ul style="--leaf-d: 400ms" class="leaf-enter flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-gray-500 lg:justify-start dark:text-gray-400">
            <li class="inline-flex items-center gap-2"><FontAwesomeIcon :icon="['fas', 'circle-check']" class="text-leaf-500"/>{{ $t('leaf.pointPaste') }}</li>
            <li class="inline-flex items-center gap-2"><FontAwesomeIcon :icon="['fas', 'circle-check']" class="text-leaf-500"/>{{ $t('leaf.pointFormats') }}</li>
            <li class="inline-flex items-center gap-2"><FontAwesomeIcon :icon="['fas', 'circle-check']" class="text-leaf-500"/>{{ $t('leaf.pointApi') }}</li>
          </ul>
        </div>

        <!-- 上传面板 -->
        <div class="leaf-enter leaf-enter-card relative mx-auto hidden w-full max-w-md lg:block lg:max-w-none" style="--leaf-d: 260ms">
          <svg class="pointer-events-none absolute -left-8 -top-10 h-20 w-20 animate-sway text-leaf-400/70 dark:text-leaf-500/50" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
            <path d="M56 8C30 8 12 22 12 42c0 4 1 8 3 11 3-12 12-22 24-28-9 7-16 17-19 28 3 1 6 1 9 1 17 0 27-18 27-46Z"/>
          </svg>
          <svg class="pointer-events-none absolute -bottom-8 -right-4 h-14 w-14 animate-sway text-emerald-300/80 [animation-delay:-3s] dark:text-emerald-500/40" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
            <path d="M56 8C30 8 12 22 12 42c0 4 1 8 3 11 3-12 12-22 24-28-9 7-16 17-19 28 3 1 6 1 9 1 17 0 27-18 27-46Z"/>
          </svg>

          <div class="leaf-card relative p-3">
            <button
              type="button"
              class="group flex w-full flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-leaf-500/30 bg-gradient-to-b from-leaf-50/60 to-white/30 px-6 py-14 text-center transition
                     hover:border-leaf-500/60 hover:from-leaf-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500/50
                     dark:border-leaf-400/25 dark:from-leaf-400/[.06] dark:to-transparent dark:hover:border-leaf-400/50"
              @click="handleUploadClick"
            >
              <span data-leaf-upload class="inline-flex h-16 w-16 animate-float items-center justify-center rounded-2xl bg-leaf-600 text-2xl text-white shadow-[0_12px_30px_-10px_rgba(16,153,79,.9)] transition group-hover:scale-105 dark:bg-leaf-400 dark:text-leaf-950">
                <FontAwesomeIcon :icon="['fas', 'cloud-arrow-up']"/>
              </span>
              <span>
                <span class="block text-base font-semibold text-gray-900 dark:text-gray-50">{{ canUpload ? $t('leaf.dropTitle') : $t('Please login before uploading images') }}</span>
                <span class="mt-1 block text-sm text-gray-500 dark:text-gray-400">{{ $t('leaf.dropHint') }}</span>
              </span>
              <span class="flex flex-wrap justify-center gap-1.5">
                <span v-for="f in formats" :key="f" class="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-leaf-700 ring-1 ring-leaf-600/15 dark:bg-white/5 dark:text-leaf-300 dark:ring-leaf-400/20">{{ f }}</span>
              </span>
            </button>

            <!-- 外链示意 -->
            <div class="mt-3 space-y-2 rounded-xl bg-gray-50 p-3 dark:bg-black/20">
              <div class="flex items-center gap-2 text-xs text-gray-400">
                <FontAwesomeIcon :icon="['fas', 'link']"/>
                <span>{{ $t('leaf.linkFormats') }}</span>
              </div>
              <div class="flex items-center gap-2 overflow-hidden rounded-lg bg-white px-3 py-2 font-mono text-xs text-gray-600 ring-1 ring-gray-900/5 dark:bg-white/5 dark:text-gray-300 dark:ring-white/10">
                <span class="shrink-0 rounded bg-leaf-50 px-1.5 py-0.5 text-[10px] font-semibold text-leaf-700 dark:bg-leaf-400/10 dark:text-leaf-300">MD</span>
                <span class="truncate">![photo]({{ app.url || 'https://example.com' }}/uploads/2026/12/leaf.webp)</span>
              </div>
              <div class="flex items-center gap-2 overflow-hidden rounded-lg bg-white px-3 py-2 font-mono text-xs text-gray-600 ring-1 ring-gray-900/5 dark:bg-white/5 dark:text-gray-300 dark:ring-white/10">
                <span class="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">URL</span>
                <span class="truncate">{{ app.url || 'https://example.com' }}/uploads/2026/12/leaf.webp</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 过场主角：从标题前脱离的叶子 -->
      <div v-if="sceneOn" class="leaf-scene-actor pointer-events-none absolute left-0 top-0 z-[3]" :style="sceneLeafStyle" aria-hidden="true">
        <LeafMark class="!h-full !w-full"/>
      </div>

      <!-- 第二屏：过场迸发后浮现 -->
      <div
        v-if="sceneOn"
        class="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center px-6 text-center"
        :style="statementStyle"
        :aria-hidden="statementIn < 0.5"
      >
        <div class="max-w-3xl">
          <span ref="leafSlotRef" class="mx-auto mb-5 block h-14 w-14 md:h-16 md:w-16" aria-hidden="true"></span>
          <span class="leaf-eyebrow mb-6"><span class="h-1.5 w-1.5 rounded-full bg-leaf-500"></span>{{ $t('leaf.sceneEyebrow') }}</span>
          <div class="bg-gradient-to-br from-leaf-700 via-leaf-500 to-emerald-400 bg-clip-text text-7xl font-extrabold tracking-tight text-transparent md:text-8xl dark:from-leaf-200 dark:via-leaf-400 dark:to-emerald-300">
            {{ photoCountText }}
          </div>
          <p class="mt-4 text-2xl font-semibold text-gray-900 md:text-3xl dark:text-white">{{ $t('leaf.sceneTitle') }}</p>
          <p class="mt-3 text-base text-gray-500 dark:text-gray-400">{{ $t('leaf.sceneDesc', {size: storageText}) }}</p>
        </div>
      </div>

      <!-- 滚动提示 -->
      <div
        class="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 whitespace-nowrap text-xs tracking-[.2em] text-gray-400"
        :style="{opacity: String(1 - heroFade)}"
      >
        <span>{{ sceneOn ? $t('leaf.sceneHint') : $t('leaf.scrollDown') }}</span>
        <span class="relative h-10 w-px overflow-hidden bg-gray-900/10 dark:bg-white/15">
          <span class="absolute inset-x-0 top-0 h-1/2 animate-[leaf-scroll-line_1.8s_ease-in-out_infinite] bg-leaf-500"></span>
        </span>
      </div>
    </section>
    </div>

    <!-- ================= 数据统计 ================= -->
    <section class="relative" data-leaf="stream">
      <div class="mx-auto w-full px-6" :class="ad('stats', 'left') || ad('stats', 'right') ? 'max-w-[90rem]' : 'max-w-6xl'">
        <div class="grid items-stretch gap-6" :class="ad('stats', 'left') || ad('stats', 'right') ? 'xl:grid-cols-[13rem_minmax(0,1fr)_13rem]' : ''">
          <div v-if="ad('stats', 'left') || ad('stats', 'right')" class="order-2 xl:order-1">
            <AdSlot v-if="ad('stats', 'left')" :ad="ad('stats', 'left')!"/>
          </div>
          <div class="fx-float order-1 xl:order-2 overflow-hidden rounded-3xl border border-white/30 bg-gradient-to-br from-leaf-700/85 via-leaf-600/80 to-emerald-500/80 p-1 backdrop-blur-xl backdrop-saturate-150 [--fx-rgb:16,153,79] [--fx-a:.45] dark:border-white/10 dark:from-leaf-800/80 dark:via-leaf-700/75 dark:to-emerald-700/75">
            <div class="grid grid-cols-2 gap-px overflow-hidden rounded-[1.25rem] bg-white/15 lg:grid-cols-4">
              <div v-for="stat in stats" :key="stat.key" class="bg-leaf-700/40 p-6 text-white backdrop-blur-sm md:p-8 dark:bg-black/20">
                <FontAwesomeIcon :icon="['fas', stat.icon]" class="text-lg text-leaf-100/80"/>
                <div class="mt-4 text-2xl font-bold tracking-tight md:text-3xl">
                  <NNumberAnimation v-if="stat.key === 'count'" ref="statsAnimationRef" :to="app.photo_count || 0" :active="false" show-separator/>
                  <template v-else>{{ stat.value }}</template>
                </div>
                <div class="mt-1 text-sm text-leaf-50/80">{{ stat.label }}</div>
              </div>
            </div>
          </div>
          <div v-if="ad('stats', 'left') || ad('stats', 'right')" class="order-3">
            <AdSlot v-if="ad('stats', 'right')" :ad="ad('stats', 'right')!"/>
          </div>
        </div>
      </div>
    </section>

    <!-- ================= 核心能力 ================= -->
    <HomeSection
      id="features"
      data-leaf="stream"
      ad-module="features"
      :eyebrow="$t('leaf.featuresEyebrow')"
      :title="$t('leaf.featuresTitle')"
      :description="$t('leaf.featuresDesc')"
    >
      <IconGrid :items="features"/>
    </HomeSection>

    <!-- ================= 应用场景 ================= -->
    <div class="border-y border-leaf-900/[.05] bg-white/60 dark:border-white/[.04] dark:bg-white/[.015]" data-leaf="fall">
      <HomeSection
        id="scenarios"
        ad-module="scenarios"
        :eyebrow="$t('leaf.scenariosEyebrow')"
        :title="$t('leaf.scenariosTitle')"
        :description="$t('leaf.scenariosDesc')"
      >
        <IconGrid :items="scenarios" variant="list"/>
      </HomeSection>
    </div>

    <!-- ================= FAQ ================= -->
    <HomeSection id="faq" ad-module="faq" data-leaf="sides">
      <div class="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div class="space-y-4 text-center lg:text-left">
          <span class="leaf-eyebrow"><span class="h-1.5 w-1.5 rounded-full bg-leaf-500"></span>FAQ</span>
          <h2 class="leaf-section-title">{{ $t('leaf.faqTitle') }}</h2>
          <p class="leaf-section-desc">{{ $t('leaf.faqDesc') }}</p>
          <button v-if="userStore.isLoggedIn" type="button" class="leaf-btn-ghost" @click="router.push('/user/tickets')">
            <FontAwesomeIcon :icon="['far', 'life-ring']"/>{{ $t('leaf.contactUs') }}
          </button>
        </div>
        <div class="space-y-3">
          <details
            v-for="(item, index) in faq"
            :key="index"
            class="leaf-card group px-5 [&_summary::-webkit-details-marker]:hidden"
            :open="index === 0"
          >
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-medium text-gray-900 dark:text-gray-50">
              <span>{{ item.question }}</span>
              <span class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-leaf-600 transition group-open:rotate-45 dark:bg-leaf-400/10 dark:text-leaf-300">
                <FontAwesomeIcon :icon="['fas', 'plus']" class="text-xs"/>
              </span>
            </summary>
            <p class="whitespace-pre-line pb-5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{{ item.answer }}</p>
          </details>
        </div>
      </div>
    </HomeSection>

    <!-- ================= CTA ================= -->
    <section class="px-6 pb-20" data-leaf="spiral">
      <div class="fx-float relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-white/10 bg-gray-900/85 px-8 py-14 text-center backdrop-blur-xl backdrop-saturate-150 md:px-16 dark:bg-ink-card/70">
        <div class="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-leaf-500/30 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl"></div>
        <h2 class="relative text-2xl font-bold tracking-tight text-white md:text-3xl">{{ $t('leaf.ctaTitle') }}</h2>
        <p class="relative mx-auto mt-3 max-w-xl text-gray-300">{{ $t('leaf.ctaDesc') }}</p>
        <div class="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" class="leaf-btn-primary h-12 px-6 text-base" @click="handleUploadClick">
            <FontAwesomeIcon :icon="['fas', 'cloud-arrow-up']"/>{{ $t('Upload Now') }}
          </button>
          <button v-if="!userStore.isLoggedIn && app.enable_registration" type="button"
                  class="leaf-btn h-12 border border-white/15 px-6 text-base text-white hover:bg-white/10"
                  @click="router.push('/register')">
            {{ $t('Register Account') }}
          </button>
        </div>
      </div>
    </section>
    </div>
  </Layout>
</template>
