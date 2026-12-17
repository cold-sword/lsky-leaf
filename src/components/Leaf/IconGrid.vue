<script lang="ts" setup>
import type {PropType} from "vue";
import {faIcon, type IconItem} from "@/composables/useSite";

const props = defineProps({
  items: {type: Array as PropType<IconItem[]>, required: true},
  // card：卡片网格；list：带序号的横向条目
  variant: {type: String as PropType<'card' | 'list'>, default: 'card'},
})
</script>

<template>
  <div
    v-if="props.variant === 'card'"
    class="grid gap-5 sm:grid-cols-2"
    :class="props.items.length % 3 === 0 && props.items.length !== 6 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'"
  >
    <article
      v-for="(item, index) in props.items"
      :key="index"
      class="leaf-card leaf-card-hover group relative overflow-hidden p-6"
    >
      <div class="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-leaf-400/10 blur-2xl transition group-hover:bg-leaf-400/20"></div>
      <span class="relative inline-flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-50 text-leaf-600 ring-1 ring-leaf-600/10
                   transition group-hover:bg-leaf-600 group-hover:text-white
                   dark:bg-leaf-400/10 dark:text-leaf-300 dark:ring-leaf-400/20 dark:group-hover:bg-leaf-400 dark:group-hover:text-leaf-950">
        <FontAwesomeIcon :icon="faIcon(item.icon)" class="text-lg"/>
      </span>
      <h3 class="relative mt-5 text-base font-semibold text-gray-900 dark:text-gray-50">{{ item.title }}</h3>
      <p v-if="item.desc" class="relative mt-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{{ item.desc }}</p>
    </article>
  </div>

  <div v-else class="grid gap-4 md:grid-cols-2">
    <article
      v-for="(item, index) in props.items"
      :key="index"
      class="leaf-card leaf-card-hover flex items-start gap-4 p-5"
    >
      <span class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-leaf-400 to-leaf-600 text-white shadow-[0_8px_20px_-10px_rgba(16,153,79,.8)]
                   dark:from-leaf-300 dark:to-leaf-500 dark:text-leaf-950">
        <FontAwesomeIcon :icon="faIcon(item.icon)" class="text-lg"/>
      </span>
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <span class="font-mono text-xs text-leaf-600/70 dark:text-leaf-300/60">{{ String(index + 1).padStart(2, '0') }}</span>
          <h3 class="truncate text-base font-semibold text-gray-900 dark:text-gray-50">{{ item.title }}</h3>
        </div>
        <p v-if="item.desc" class="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{{ item.desc }}</p>
      </div>
    </article>
  </div>
</template>
