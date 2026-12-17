<script lang="ts" setup>
/**
 * 首页大标题
 * 静止：渐变缓慢流动 + 定时扫光
 * 悬停：随鼠标 3D 倾斜，鼠标处出现跟随的亮光，光晕加深
 * 三层效果（亮光 / 扫光 / 底色）都是同一段文字的背景层，只做一次 background-clip: text，
 * 避免叠加多层文字时部分浏览器裁剪失效出现色块。
 */
import {ref} from "vue";

const props = defineProps({
  text: {type: String, required: true},
})

const el = ref<HTMLElement | null>(null)
const hovering = ref(false)
const style = ref<Record<string, string>>({})
const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function onMove(e: PointerEvent) {
  if (!el.value || e.pointerType === 'touch') return
  const r = el.value.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width
  const y = (e.clientY - r.top) / r.height
  hovering.value = true
  style.value = {
    '--mx': `${(x * 100).toFixed(1)}%`,
    '--my': `${(y * 100).toFixed(1)}%`,
    '--rx': reduced ? '0deg' : `${((0.5 - y) * 10).toFixed(2)}deg`,
    '--ry': reduced ? '0deg' : `${((x - 0.5) * 14).toFixed(2)}deg`,
  }
}

function onLeave() {
  hovering.value = false
  style.value = {...style.value, '--rx': '0deg', '--ry': '0deg'}
}
</script>

<template>
  <span
    ref="el"
    class="leaf-title"
    :class="{'is-hover': hovering}"
    :style="style"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >{{ props.text }}</span>
</template>

<style>
/* 可动画的自定义属性（不支持 @property 的浏览器会退化为无过渡） */
@property --leaf-flow-x { syntax: '<percentage>'; inherits: false; initial-value: 0%; }
@property --leaf-shine-x { syntax: '<percentage>'; inherits: false; initial-value: 130%; }
@property --leaf-spot-a { syntax: '<number>'; inherits: false; initial-value: 0; }

.leaf-title {
  --mx: 50%;
  --my: 50%;
  --rx: 0deg;
  --ry: 0deg;
  --leaf-c1: #0b6b3a;
  --leaf-c2: #10994f;
  --leaf-c3: #2fc977;
  --leaf-c4: #a3e635;
  --leaf-c5: #41d383;
  --leaf-spot-1: 255, 255, 255;
  --leaf-spot-2: 214, 255, 228;
  display: inline-block;
  cursor: default;
  background-image:
    radial-gradient(150px circle at var(--mx) var(--my),
      rgba(var(--leaf-spot-1), calc(.95 * var(--leaf-spot-a))),
      rgba(var(--leaf-spot-2), calc(.7 * var(--leaf-spot-a))) 30%,
      rgba(var(--leaf-spot-2), 0) 62%),
    linear-gradient(105deg, rgba(255, 255, 255, 0) 42%, rgba(255, 255, 255, .85) 50%, rgba(255, 255, 255, 0) 58%),
    linear-gradient(110deg, var(--leaf-c1) 0%, var(--leaf-c2) 18%, var(--leaf-c3) 34%, var(--leaf-c4) 46%, var(--leaf-c5) 56%, var(--leaf-c2) 74%, var(--leaf-c1) 100%);
  background-size: 100% 100%, 320% 100%, 260% 100%;
  background-position: 0 0, var(--leaf-shine-x) 0, var(--leaf-flow-x) 50%;
  background-repeat: no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
  transform: perspective(900px) rotateX(var(--rx)) rotateY(var(--ry));
  filter: drop-shadow(0 8px 22px rgba(16, 153, 79, .16));
  transition:
    transform .55s cubic-bezier(.2, .8, .2, 1),
    filter .5s ease,
    letter-spacing .5s ease,
    --leaf-spot-a .35s ease;
  animation:
    leaf-title-flow 14s ease-in-out infinite alternate,
    leaf-title-sweep 7.5s cubic-bezier(.6, 0, .3, 1) 1.2s infinite;
}
.leaf-title.is-hover {
  --leaf-spot-a: 1;
  letter-spacing: .015em;
  filter: drop-shadow(0 14px 32px rgba(16, 153, 79, .34));
  transition:
    transform .12s ease-out,
    filter .5s ease,
    letter-spacing .5s ease,
    --leaf-spot-a .35s ease;
}

.dark .leaf-title {
  --leaf-c1: #41d383;
  --leaf-c2: #7ee8ad;
  --leaf-c3: #d9fbe6;
  --leaf-c4: #bef264;
  --leaf-c5: #7ee8ad;
  --leaf-spot-2: 190, 242, 100;
  filter: drop-shadow(0 8px 26px rgba(65, 211, 131, .18));
}
.dark .leaf-title.is-hover { filter: drop-shadow(0 14px 36px rgba(65, 211, 131, .36)); }

@keyframes leaf-title-flow {
  from { --leaf-flow-x: 0%; }
  to { --leaf-flow-x: 100%; }
}
@keyframes leaf-title-sweep {
  0% { --leaf-shine-x: 130%; }
  35%, 100% { --leaf-shine-x: -30%; }
}

@media (prefers-reduced-motion: reduce) {
  .leaf-title { animation: none; }
}
</style>
