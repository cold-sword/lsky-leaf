<script setup lang="ts">
import {useRouter} from "vue-router";
import LeafMark from "@/components/Leaf/LeafMark.vue";

const router = useRouter()
function goHome() {
  router.push('/')
}
function goBack() {
  if (window.history.length > 1) router.back()
  else goHome()
}
</script>

<template>
  <div class="leaf-ambient nf-page relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-16">
    <!-- 几片缓缓飘落的叶子 -->
    <span v-for="i in 6" :key="i" class="nf-fall" :style="{'--i': i}" aria-hidden="true"></span>

    <div class="leaf-card relative w-full max-w-md px-6 py-10 text-center sm:px-10">
      <LeafMark class="nf-mark text-[64px]"/>
      <h1 class="nf-code mt-4">404</h1>
      <h2 class="mt-2 text-lg font-semibold text-gray-800 dark:text-gray-100 md:text-xl">{{ $t('Sorry, page not found') }}</h2>
      <p class="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-gray-500 dark:text-gray-400">
        {{ $t('The page you are looking for does not exist.') }}<br />
        {{ $t('Please check if the URL is correct or return to the homepage.') }}
      </p>
      <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button type="button" class="leaf-btn-primary" @click="goHome">{{ $t('Return to Homepage') }}</button>
        <button type="button" class="leaf-btn-ghost" @click="goBack">返回上一页</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nf-code {
  font-size: clamp(64px, 14vw, 96px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: .04em;
  background: linear-gradient(135deg, #10994f 10%, #41d383 55%, #a3e635);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.nf-mark { animation: nf-sway 4.5s ease-in-out infinite; transform-origin: 30% 90%; }
@keyframes nf-sway { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg) translateY(-4px); } }

/* 背景飘落的小叶子（与首页背景叶同一画法的简化版） */
.nf-fall {
  position: absolute;
  top: -40px;
  left: calc(var(--i) * 15% - 6%);
  width: calc(14px + var(--i) * 3px);
  height: calc(14px + var(--i) * 3px);
  border-radius: 0 100% 0 100%;
  background: linear-gradient(135deg, #7ee8ad, #1bb964);
  opacity: .55;
  animation: nf-fall calc(9s + var(--i) * 1.7s) linear calc(var(--i) * -2.3s) infinite;
  pointer-events: none;
}
.nf-fall:nth-child(even) { background: linear-gradient(135deg, #d9f99d, #84cc16); opacity: .45; }
@keyframes nf-fall {
  0% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(40px, 25vh) rotate(90deg); }
  50% { transform: translate(-20px, 52vh) rotate(200deg); }
  75% { transform: translate(35px, 80vh) rotate(290deg); }
  100% { transform: translate(0, 112vh) rotate(380deg); }
}
@media (prefers-reduced-motion: reduce) {
  .nf-fall, .nf-mark { animation: none; }
  .nf-fall { display: none; }
}
</style>
