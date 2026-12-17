<script lang="ts" setup>
/**
 * 动态叶子标识（不带外框）：单片叶子绕叶柄随风摆动、翻面；悬停时风变大
 */
import {leafLogoSvg} from "@/components/Leaf/leafLogo";

const svg = leafLogoSvg()
</script>

<template>
  <span class="leaf-mark" aria-hidden="true" v-html="svg"></span>
</template>

<style>
.leaf-mark {
  display: inline-flex;
  flex-shrink: 0;
  width: 1em;
  height: 1em;
  vertical-align: -0.14em;
  cursor: default;
  position: relative;
  isolation: isolate;
}
/* 柔光用径向渐变的伪元素实现，不用 CSS filter：filter 会让叶子被栅格化成位图，放大后边缘发虚、出现锯齿 */
.leaf-mark::before {
  content: "";
  position: absolute;
  inset: -28%;
  z-index: -1;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(65, 211, 131, calc(.42 * var(--leaf-halo, 1))), rgba(65, 211, 131, 0));
  pointer-events: none;
  animation: leaf-mark-halo 3.6s ease-in-out infinite;
}
.leaf-mark svg {
  width: 100%;
  height: 100%;
  overflow: visible;
  shape-rendering: geometricPrecision;
}
/* 叶子绕叶柄随风摆动，叶面略微转向（左右收窄）再展开，与背景叶子的运动方式一致 */
.leaf-mark .lm-leaf {
  transform-box: view-box;
  transform-origin: 9px 56px;
  animation: leaf-mark-sway 5.2s ease-in-out infinite;
}
.leaf-mark:hover .lm-leaf { animation-duration: 1.7s; }
.dark .leaf-mark .lm-vein { stroke: #032c18; stroke-opacity: .55; }

@keyframes leaf-mark-sway {
  0%, 100% { transform: rotate(-3deg) scale(1, 1); }
  28% { transform: rotate(5deg) scale(.9, 1.02); }
  52% { transform: rotate(2deg) scale(.97, 1); }
  76% { transform: rotate(-5deg) scale(.93, 1.01); }
}
@keyframes leaf-mark-halo {
  0%, 100% { opacity: .55; transform: scale(.9); }
  50% { opacity: 1; transform: scale(1.05); }
}

/* 加载界面期间、以及加载叶子尚未落地时隐藏落点（落地瞬间直接出现，不做渐变，避免出现两片叶子） */
.leaf-booting [data-leaf-home],
.leaf-landing [data-leaf-home] { opacity: 0 !important; transition: none !important; }

/* 落地：轻轻一弹 + 一圈光 */
.leaf-mark.leaf-logo-land { animation: leaf-mark-land .7s cubic-bezier(.34, 1.56, .64, 1); }
.leaf-mark.leaf-logo-land::before { animation: leaf-mark-land-halo .7s ease-out; }
@keyframes leaf-mark-land {
  0% { transform: scale(.86); }
  45% { transform: scale(1.14); }
  100% { transform: scale(1); }
}
@keyframes leaf-mark-land-halo {
  0% { opacity: 0; transform: scale(.6); }
  45% { opacity: 1; transform: scale(1.5); }
  100% { opacity: .55; transform: scale(.9); }
}

@media (prefers-reduced-motion: reduce) {
  .leaf-mark::before, .leaf-mark .lm-leaf { animation: none; }
}
</style>
