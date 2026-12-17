<script lang="ts" setup>
/**
 * 绿叶动态背景
 * - 跟随鼠标：附近的叶子被拨开，整体按景深产生视差
 * - 跟随滚动：每个首页区块对应一种叶子阵型（环绕 / 随风 / 飘落 / 退到两侧 / 螺旋汇聚），
 *   滚动时在阵型间平滑过渡；滚动越快，叶子被「吹」得越厉害
 * - 纯 Canvas 2D，无依赖；prefers-reduced-motion 时静止，标签页隐藏时暂停
 */
import {inject, onBeforeUnmount, onMounted, ref, watch, type Ref} from "vue";
import {useThemeStore} from "@/stores/theme";
import {heroSceneEnabled, heroSceneProgress} from "@/composables/useHeroScene";

const props = defineProps({
  // 叶子数量系数：low / medium / high
  density: {type: String, default: 'medium'},
})

type Formation = 'orbit' | 'stream' | 'fall' | 'sides' | 'spiral'

interface Leaf {
  seed: number          // 0..1 随机种子，决定在各阵型中的位置
  seed2: number
  depth: number         // 0.35..1 景深（越大越近、越大、越不透明）
  size: number
  x: number             // 当前屏幕坐标（px）
  y: number
  vx: number
  vy: number
  angle: number         // 平面旋转
  spin: number
  flip: number          // 翻转相位（模拟 3D 翻面）
  flipSpeed: number
  hue: number           // 色板索引
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
const scrollContainerRef = inject<Ref<any> | null>('scrollContainerRef', null)
const themeStore = useThemeStore()

// 首页正文列宽度（max-w-6xl = 72rem）
const CONTENT_WIDTH = 1152
// 各阵型中叶子落在正文列上方时的透明度系数（越小越不干扰阅读）
const CENTER_ALPHA: Record<Formation, number> = {orbit: 1, stream: 0.32, fall: 0.3, sides: 0.3, spiral: 0.7}

const LIGHT_COLORS = ['#41d383', '#1bb964', '#10994f', '#7ee8ad', '#34d399', '#a3e635']
const DARK_COLORS = ['#41d383', '#1bb964', '#7ee8ad', '#34d399', '#10b981', '#84cc16']

let leaves: Leaf[] = []
let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let dpr = 1
let raf = 0
let running = false
let lastTime = 0
let time = 0

const mouse = {x: -9999, y: -9999, active: false, sx: 0, sy: 0}
let scrollEl: HTMLElement | null = null
let lastScrollTop = 0
let scrollVelocity = 0          // 平滑后的滚动速度（px/帧）
let sections: {el: HTMLElement, formation: Formation}[] = []
let reducedMotion = false

function leafCount(): number {
  const base = width < 640 ? 28 : width < 1024 ? 38 : 54
  const k = props.density === 'low' ? 0.55 : props.density === 'high' ? 1.5 : 1
  return Math.round(base * k)
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function createLeaves() {
  const n = leafCount()
  leaves = Array.from({length: n}, () => {
    const depth = rand(0.35, 1)
    return {
      seed: Math.random(),
      seed2: Math.random(),
      depth,
      size: (width < 640 ? 9 : 12) + depth * (width < 640 ? 10 : 16),
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: 0,
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.4, 0.4),
      flip: rand(0, Math.PI * 2),
      flipSpeed: rand(0.6, 1.6),
      hue: Math.floor(Math.random() * LIGHT_COLORS.length),
    }
  })
  leaves.sort((a, b) => a.depth - b.depth)
}

/** 某阵型下叶子的目标位置（px） */
function target(leaf: Leaf, formation: Formation, t: number): [number, number] {
  const {seed, seed2, depth} = leaf
  const narrow = width < 1024
  switch (formation) {
    case 'orbit': {
      // 首屏：环绕上传面板（宽屏在右侧，窄屏在下半部分）
      // 宽屏环绕右侧上传面板；窄屏首屏没有面板，围绕屏幕中心、贴近四周，少挡文字
      const cx = narrow ? width * 0.5 : width * 0.7
      const cy = narrow ? height * 0.5 : height * 0.5
      const rx = (narrow ? width * 0.5 : width * 0.22) * (0.8 + seed2 * 0.45)
      const ry = (narrow ? height * 0.4 : height * 0.36) * (0.8 + seed2 * 0.45)
      const a = seed * Math.PI * 2 + t * (0.08 + depth * 0.07)
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
    }
    case 'stream': {
      // 随风：沿一条横向波浪从左往右飘
      const span = width * 1.3
      const x = ((seed * span + t * (40 + depth * 50)) % span) - width * 0.15
      const wave = Math.sin((x / width) * Math.PI * 2 + t * 0.6 + seed2 * 1.5)
      const y = height * (0.5 + (seed2 - 0.5) * 0.35) + wave * height * 0.12
      return [x, y]
    }
    case 'fall': {
      // 飘落：从上往下，左右轻摆
      const span = height * 1.25
      const y = ((seed2 * span + t * (22 + depth * 30)) % span) - height * 0.12
      const x = width * seed + Math.sin(t * 0.9 + seed * 12) * 28 * depth
      return [x, y]
    }
    case 'sides': {
      // 退到两侧页边，留出中间阅读区（页边太窄时贴着屏幕边缘）
      const left = seed < 0.5
      const band = Math.max(26, (width - CONTENT_WIDTH) / 2 - 24)
      const u = left ? seed * 2 : (seed - 0.5) * 2
      const x = left ? 8 + u * band : width - 8 - u * band
      const y = height * (0.08 + seed2 * 0.84) + Math.sin(t * 0.5 + seed * 9) * 14
      return [x, y]
    }
    case 'spiral': {
      // 螺旋汇聚到中心
      const r = Math.min(width, height) * (0.08 + seed * 0.42)
      const a = seed * 14 + t * (0.25 + (1 - seed) * 0.35)
      return [width * 0.5 + Math.cos(a) * r, height * 0.5 + Math.sin(a) * r * 0.75]
    }
  }
}

/** 根据各区块在视口中的位置，算出当前阵型与相邻阵型的混合比例 */
function currentBlend(): {a: Formation, b: Formation, k: number} {
  if (!sections.length) return {a: 'orbit', b: 'orbit', k: 0}
  const mid = height * 0.5
  let idx = 0
  for (let i = 0; i < sections.length; i++) {
    if (sections[i].el.getBoundingClientRect().top <= mid) idx = i
  }
  const cur = sections[idx]
  const next = sections[Math.min(idx + 1, sections.length - 1)]
  const r = cur.el.getBoundingClientRect()
  // 当前区块底部接近视口中线时，开始向下一阵型过渡
  const k = idx === sections.length - 1 ? 0
    : Math.min(1, Math.max(0, (mid - (r.bottom - height * 0.45)) / (height * 0.45)))
  return {a: cur.formation, b: next.formation, k: k * k * (3 - 2 * k)}
}

function drawLeaf(leaf: Leaf, px: number, py: number, fade = 1, scale = 1) {
  if (!ctx) return
  const colors = themeStore.isDark ? DARK_COLORS : LIGHT_COLORS
  const s = leaf.size * scale
  const flipScale = Math.cos(leaf.flip)                // -1..1，接近 0 时叶片侧对屏幕
  const alpha = (themeStore.isDark ? 0.16 : 0.22) + leaf.depth * (themeStore.isDark ? 0.42 : 0.5)

  ctx.save()
  ctx.translate(px, py)
  ctx.rotate(leaf.angle)
  ctx.scale(Math.max(0.12, Math.abs(flipScale)), 1)
  ctx.globalAlpha = alpha * fade * (0.55 + Math.abs(flipScale) * 0.45)

  // 叶片
  ctx.beginPath()
  ctx.moveTo(0, -s)
  ctx.bezierCurveTo(s * 0.62, -s * 0.55, s * 0.55, s * 0.45, 0, s)
  ctx.bezierCurveTo(-s * 0.55, s * 0.45, -s * 0.62, -s * 0.55, 0, -s)
  ctx.fillStyle = colors[leaf.hue]
  ctx.fill()

  // 叶脉
  ctx.globalAlpha *= 0.55
  ctx.strokeStyle = themeStore.isDark ? 'rgba(3,44,24,.8)' : 'rgba(255,255,255,.85)'
  ctx.lineWidth = Math.max(0.8, s * 0.06)
  ctx.beginPath()
  ctx.moveTo(0, -s * 0.85)
  ctx.quadraticCurveTo(s * 0.06, 0, 0, s * 1.25)
  ctx.stroke()
  ctx.restore()
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/**
 * 首屏过场中叶子的位置与缩放：汇聚 → 闪光 → 迎面迸发 → 落定到第二屏阵型
 */
function sceneTarget(leaf: Leaf, p: number, t: number): [number, number, number, number] {
  const cx = width / 2
  const cy = height / 2
  const dir = leaf.seed2 > 0.5 ? 1 : -1
  const A = smooth(p / 0.42)                       // 汇聚
  const B = smooth((p - 0.42) / 0.46)              // 迸发
  const C = smooth((p - 0.8) / 0.2)                // 落定
  const [ox, oy] = target(leaf, 'orbit', t)
  // 汇聚时绕着中央放大的主角叶子旋转（半径大于主角叶子）
  const coreR = Math.min(width, height) * (width < 640 ? 0.2 : 0.15)
  const ringR = (1 - A) * (28 + leaf.seed * 110) + A * (coreR * (1 + leaf.seed * 0.9))
  const twist = A * A * 7 * dir
  const ang = leaf.seed * Math.PI * 2 + t * 0.6 * dir + twist
  // 汇聚：从环绕阵型收拢成中心的旋转小环
  let x = ox + (cx + Math.cos(ang) * ringR - ox) * A
  let y = oy + (cy + Math.sin(ang) * ringR * 0.8 - oy) * A
  let scale = 1 - A * 0.35
  let alpha = 1
  if (B > 0) {
    // 迸发：沿径向飞出，越飞越大（迎面而来）
    const maxR = Math.hypot(width, height) * 0.72
    const r = ringR + Math.pow(B, 1.35) * maxR * (0.45 + leaf.seed2 * 0.9)
    x = cx + Math.cos(ang + B * 0.6 * dir) * r
    y = cy + Math.sin(ang + B * 0.6 * dir) * r * 0.85
    scale = 0.65 + B * (1.2 + leaf.depth * 3.2)
    alpha = 1 - smooth((B - 0.55) / 0.45) * 0.7
  }
  if (C > 0) {
    const [sx, sy] = target(leaf, 'stream', t)
    x += (sx - x) * C
    y += (sy - y) * C
    scale += (1 - scale) * C
    alpha += (1 - alpha) * C
  }
  return [x, y, scale, alpha]
}

/** 汇聚到最紧时的一道光 */
function drawFlash(p: number) {
  if (!ctx) return
  const f = Math.exp(-(((p - 0.44) / 0.075) ** 2))
  if (f < 0.01) return
  const cx = width / 2
  const cy = height / 2
  const r = Math.min(width, height) * (0.12 + 0.7 * f)
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
  const dark = themeStore.isDark
  g.addColorStop(0, dark ? `rgba(200,255,225,${0.85 * f})` : `rgba(255,255,255,${0.95 * f})`)
  g.addColorStop(0.25, dark ? `rgba(65,211,131,${0.45 * f})` : `rgba(126,232,173,${0.55 * f})`)
  g.addColorStop(1, 'rgba(65,211,131,0)')
  ctx.save()
  ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
}

/** 迸发时从中心拉出的速度线 */
function drawStreak(leaf: Leaf, px: number, py: number, p: number) {
  if (!ctx) return
  const B = smooth((p - 0.42) / 0.46)
  const k = B * (1 - B) * 4
  if (k < 0.05) return
  const cx = width / 2
  const cy = height / 2
  const dx = px - cx
  const dy = py - cy
  const len = Math.hypot(dx, dy)
  if (len < 20) return
  const tail = Math.min(len * 0.55, 60 + leaf.depth * 220) * k
  ctx.save()
  const g = ctx.createLinearGradient(px - (dx / len) * tail, py - (dy / len) * tail, px, py)
  g.addColorStop(0, 'rgba(65,211,131,0)')
  g.addColorStop(1, themeStore.isDark ? `rgba(126,232,173,${0.5 * k * leaf.depth})` : `rgba(16,153,79,${0.35 * k * leaf.depth})`)
  ctx.strokeStyle = g
  ctx.lineWidth = 1 + leaf.depth * 2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(px - (dx / len) * tail, py - (dy / len) * tail)
  ctx.lineTo(px, py)
  ctx.stroke()
  ctx.restore()
}

function step(now: number) {
  if (!running || !ctx) return
  const dt = Math.min(0.05, (now - (lastTime || now)) / 1000)
  lastTime = now
  time += dt

  // 滚动速度（随时间衰减）
  if (scrollEl) {
    const top = scrollEl.scrollTop
    const delta = top - lastScrollTop
    lastScrollTop = top
    scrollVelocity = scrollVelocity * 0.88 + delta * 0.12
  }
  // 鼠标视差（平滑）
  const mx = mouse.active ? (mouse.x / width - 0.5) : 0
  const my = mouse.active ? (mouse.y / height - 0.5) : 0
  mouse.sx += (mx - mouse.sx) * 0.06
  mouse.sy += (my - mouse.sy) * 0.06

  const sp = heroSceneEnabled.value ? heroSceneProgress.value : 0
  let {a, b, k} = currentBlend()
  // 过场开始前固定为首屏环绕阵型（过场容器本身标记的是过场结束后的阵型）
  if (heroSceneEnabled.value && sp <= 0.002) {
    a = 'orbit'
    b = 'orbit'
    k = 0
  }
  const centerA = CENTER_ALPHA[a]
  const centerB = CENTER_ALPHA[b]
  ctx.clearRect(0, 0, width, height)

  // ---- 首屏过场：叶子位置直接由滚动进度驱动 ----
  if (sp > 0.002 && sp < 0.998) {
    drawFlash(sp)
    const follow = Math.min(1, dt * 16)
    for (const leaf of leaves) {
      const [tx, ty, scale, alpha] = sceneTarget(leaf, sp, time)
      leaf.x += (tx - leaf.x) * follow
      leaf.y += (ty - leaf.y) * follow
      leaf.vx = 0
      leaf.vy = 0
      const dir = leaf.seed2 > 0.5 ? 1 : -1
      leaf.angle += dt * (0.6 + sp * 5) * dir
      leaf.flip += dt * (1.5 + sp * 6) * leaf.flipSpeed
      drawStreak(leaf, leaf.x, leaf.y, sp)
      // 第二屏标题出现后，经过正文列的叶子变淡
      const textK = smooth((sp - 0.55) / 0.2)
      let fade = alpha
      if (textK > 0) {
        const half = Math.min(width, CONTENT_WIDTH) / 2
        const nearX = Math.min(1, Math.max(0, (Math.abs(leaf.x - width / 2) - (half - 260)) / 200))
        const nearY = Math.min(1, Math.max(0, (Math.abs(leaf.y - height / 2) - 150) / 140))
        const outside = Math.max(nearX, nearY)
        fade *= 1 - textK * (1 - outside) * 0.72
      }
      drawLeaf(leaf, leaf.x, leaf.y, fade, scale)
    }
    raf = requestAnimationFrame(step)
    return
  }

  const repelR = width < 640 ? 0 : 150
  for (const leaf of leaves) {
    const [ax, ay] = target(leaf, a, time)
    const [bx, by] = k > 0 ? target(leaf, b, time) : [ax, ay]
    const tx = ax + (bx - ax) * k
    const ty = ay + (by - ay) * k

    // 弹簧拉向目标位置（近处的叶子更灵敏）
    const stiffness = 1.6 + leaf.depth * 1.4
    leaf.vx += (tx - leaf.x) * stiffness * dt
    leaf.vy += (ty - leaf.y) * stiffness * dt

    // 滚动「阵风」：往滚动反方向拖拽，并加快翻转
    leaf.vy -= scrollVelocity * leaf.depth * 2.2 * dt * 60 * 0.08
    leaf.vx += Math.sin(leaf.seed * 20 + time) * Math.abs(scrollVelocity) * 0.05

    // 鼠标拨开
    if (mouse.active && repelR) {
      const dx = leaf.x - mouse.x
      const dy = leaf.y - mouse.y
      const d2 = dx * dx + dy * dy
      if (d2 < repelR * repelR && d2 > 1) {
        const d = Math.sqrt(d2)
        const f = (1 - d / repelR) * 900 * leaf.depth * dt
        leaf.vx += (dx / d) * f
        leaf.vy += (dy / d) * f
        leaf.spin += (dx > 0 ? 1 : -1) * 0.02
      }
    }

    // 阻尼与积分
    leaf.vx *= 0.9
    leaf.vy *= 0.9
    leaf.x += leaf.vx * dt * 60 * 0.12
    leaf.y += leaf.vy * dt * 60 * 0.12

    // 旋转：朝运动方向摆动 + 自转；翻转速度随滚动与运动加快
    const speed = Math.min(30, Math.hypot(leaf.vx, leaf.vy))
    leaf.spin *= 0.98
    leaf.angle += (leaf.spin + Math.sin(time * 0.7 + leaf.seed * 10) * 0.25) * dt + leaf.vx * 0.0008
    leaf.flip += (leaf.flipSpeed * 0.8 + speed * 0.05 + Math.abs(scrollVelocity) * 0.06) * dt

    // 视差：越近的叶子随鼠标移动越多
    const px = leaf.x - mouse.sx * 60 * leaf.depth
    const py = leaf.y - mouse.sy * 40 * leaf.depth

    // 叶子在正文列上方时变淡，避免压住文字
    const half = Math.min(width, CONTENT_WIDTH) / 2
    const dx = Math.abs(px - width / 2)
    const outside = Math.min(1, Math.max(0, (dx - (half - 70)) / 110))
    const centerAlpha = centerA + (centerB - centerA) * k
    drawLeaf(leaf, px, py, centerAlpha + (1 - centerAlpha) * outside)
  }

  raf = requestAnimationFrame(step)
}

function drawStatic() {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  for (const leaf of leaves) {
    const [x, y] = target(leaf, 'orbit', 0)
    leaf.x = x
    leaf.y = y
    drawLeaf(leaf, x, y)
  }
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx = canvas.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  const before = leaves.length
  if (!before || Math.abs(before - leafCount()) > 6) createLeaves()
  if (reducedMotion) drawStatic()
}

function collectSections() {
  sections = Array.from(document.querySelectorAll<HTMLElement>('[data-leaf]'))
    .map((el) => ({el, formation: (el.dataset.leaf as Formation) || 'orbit'}))
}

function start() {
  if (running || reducedMotion) return
  running = true
  lastTime = 0
  raf = requestAnimationFrame(step)
}

function stop() {
  running = false
  cancelAnimationFrame(raf)
}

function onPointerMove(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  mouse.x = e.clientX
  mouse.y = e.clientY
  mouse.active = true
}

function onPointerLeave() {
  mouse.active = false
}

function onVisibility() {
  if (document.hidden) stop()
  else start()
}

let motionQuery: MediaQueryList | null = null
function onMotionChange() {
  reducedMotion = !!motionQuery?.matches
  if (reducedMotion) {
    stop()
    drawStatic()
  } else {
    start()
  }
}

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  motionQuery.addEventListener?.('change', onMotionChange)

  resize()
  collectSections()
  // 滚动容器是 Layout 里的 NLayoutContent
  const container = scrollContainerRef?.value
  scrollEl = (container?.scrollbarInstRef?.containerRef || container?.$el?.querySelector?.('.n-layout-scroll-container') ||
    document.querySelector('.n-layout-scroll-container')) as HTMLElement | null
  if (!scrollEl) {
    const all = Array.from(document.querySelectorAll<HTMLElement>('.n-layout-scroll-container'))
    scrollEl = all.sort((x, y) => y.scrollHeight - x.scrollHeight)[0] || null
  }
  lastScrollTop = scrollEl?.scrollTop || 0

  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointerMove, {passive: true})
  document.addEventListener('pointerleave', onPointerLeave)
  document.addEventListener('visibilitychange', onVisibility)

  if (reducedMotion) drawStatic()
  else start()
})

// 主题切换时静态模式需要重绘
watch(() => themeStore.isDark, () => reducedMotion && drawStatic())
watch(() => props.density, () => { createLeaves(); if (reducedMotion) drawStatic() })

onBeforeUnmount(() => {
  stop()
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerleave', onPointerLeave)
  document.removeEventListener('visibilitychange', onVisibility)
  motionQuery?.removeEventListener?.('change', onMotionChange)
})
</script>

<template>
  <canvas ref="canvasRef" class="pointer-events-none fixed inset-0 z-0" aria-hidden="true"></canvas>
</template>
