<script setup lang="ts">
import {NCard} from "naive-ui";
import {computed, type PropType, type VNodeChild} from "vue";
import arr from "@/utils/arr";
import {useSite} from "@/composables/useSite";
import BrandMark from "@/components/Leaf/BrandMark.vue";

const props = defineProps({
  title: {
    type: String,
    default: () => ''
  }
})

const slots = defineSlots<{
  cover: PropType<() => VNodeChild>,
  content: PropType<string | (() => VNodeChild)>,
  footer: PropType<() => VNodeChild>,
  action: PropType<() => VNodeChild>,
  header: PropType<() => VNodeChild>,
  'header-extra': PropType<() => VNodeChild>,
}>()

const {site, description} = useSite()

// 后台设置了授权页背景图时，作为左侧品牌面板的背景
const bgImage = computed<string | null>(() => {
  if (site.value.auth_page_background_image_url) return site.value.auth_page_background_image_url
  const list: string[] = site.value.auth_page_background_images || []
  return list.length ? arr.randomItem(list) : null
})
</script>

<template>
  <div class="relative flex min-h-full w-full items-center py-24">
    <div class="pointer-events-none absolute inset-0 leaf-grid-bg [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"></div>

    <div class="relative mx-auto w-full max-w-5xl px-4 md:px-6">
      <div class="leaf-card grid overflow-hidden p-0 md:grid-cols-[1fr_1.15fr]">
        <!-- 品牌面板 -->
        <div class="relative hidden overflow-hidden bg-gradient-to-br from-leaf-700 via-leaf-600 to-emerald-500 p-10 text-white md:flex md:flex-col md:justify-between dark:from-leaf-900 dark:via-leaf-800 dark:to-emerald-800">
          <div v-if="bgImage" class="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-overlay" :style="{backgroundImage: `url(&quot;${bgImage}&quot;)`}"></div>
          <div class="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl"></div>
          <svg class="pointer-events-none absolute -bottom-10 -right-10 h-56 w-56 text-white/10" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
            <path d="M56 8C30 8 12 22 12 42c0 4 1 8 3 11 3-12 12-22 24-28-9 7-16 17-19 28 3 1 6 1 9 1 17 0 27-18 27-46Z"/>
          </svg>

          <BrandMark inverse data-leaf-home class="relative"/>

          <div class="relative space-y-5">
            <h2 class="text-3xl font-bold leading-tight tracking-tight">{{ $t('leaf.authTitle') }}</h2>
            <p class="text-sm leading-relaxed text-leaf-50/85">{{ description || $t('leaf.authDesc') }}</p>
            <ul class="space-y-2.5 text-sm text-leaf-50/90">
              <li class="flex items-center gap-2.5"><FontAwesomeIcon :icon="['fas', 'circle-check']"/>{{ $t('leaf.authPoint1') }}</li>
              <li class="flex items-center gap-2.5"><FontAwesomeIcon :icon="['fas', 'circle-check']"/>{{ $t('leaf.authPoint2') }}</li>
              <li class="flex items-center gap-2.5"><FontAwesomeIcon :icon="['fas', 'circle-check']"/>{{ $t('leaf.authPoint3') }}</li>
            </ul>
          </div>
        </div>

        <!-- 表单 -->
        <NCard
          :bordered="false"
          class="!rounded-none !bg-transparent"
          :title="props.title"
          header-class="!pt-8 !px-6 md:!px-10 !text-2xl !font-bold"
          content-class="!px-6 md:!px-10 !pb-8"
        >
          <template v-for="(slot, name) in slots" #[name]>
            <slot :name="name" />
          </template>
        </NCard>
      </div>
    </div>
  </div>
</template>
