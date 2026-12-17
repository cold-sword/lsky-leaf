<script lang="ts" setup>
import {computed, ref, watch} from "vue";
import {useSite} from "@/composables/useSite";
import LeafMark from "@/components/Leaf/LeafMark.vue";

const props = defineProps({
  // 是否显示站点名称
  showTitle: {type: Boolean, default: true},
  // 反色（用于深色背景）
  inverse: {type: Boolean, default: false},
  size: {type: String as () => 'sm' | 'md' | 'lg', default: 'md'},
})

const {title, logoHtml, iconUrl} = useSite()

// 图标加载失败时回退到内置叶子图标
const iconFailed = ref(false)
watch(iconUrl, () => (iconFailed.value = false))

// 使用内置叶子图标时，去掉站点名称开头的 emoji（例如「🍃绿叶图床」），避免重复
const displayTitle = computed(() =>
  (!iconUrl.value || iconFailed.value) ? title.value.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '') : title.value)

const boxSize = {sm: 'h-7 w-7', md: 'h-9 w-9', lg: 'h-11 w-11'}
const textSize = {sm: 'text-base', md: 'text-lg', lg: 'text-xl'}
</script>

<template>
  <div class="flex min-w-0 items-center gap-2.5">
    <!-- 后台填写了 Logo HTML 时优先使用 -->
    <div v-if="logoHtml" data-leaf-logo class="flex shrink-0 items-center [&_img]:max-h-10 [&_svg]:max-h-10" v-html="logoHtml"></div>

    <template v-else>
      <span
        data-leaf-logo
        :class="[boxSize[props.size], props.inverse ? 'bg-white/15 ring-white/20' : 'bg-leaf-50 ring-leaf-600/10 dark:bg-leaf-400/10 dark:ring-leaf-400/20']"
        class="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1"
      >
        <img
          v-if="iconUrl && !iconFailed"
          :src="iconUrl"
          alt=""
          class="h-[62%] w-[62%] object-contain"
          @error="iconFailed = true"
        />
        <LeafMark v-else class="!h-[78%] !w-[78%]"/>
      </span>

      <span
        v-if="props.showTitle && title"
        :class="[textSize[props.size], props.inverse ? 'text-white' : 'text-gray-900 dark:text-gray-50']"
        class="truncate pr-2.5 font-semibold tracking-tight"
      >{{ displayTitle }}</span>
    </template>
  </div>
</template>
