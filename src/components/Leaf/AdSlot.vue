<script lang="ts" setup>
import type {PropType} from "vue";
import type {AdSlot} from "@/composables/useSite";

// 广告位：内容来自后台主题设置（XTheme 的 ads 字段），HTML 由管理员填写
const props = defineProps({
  ad: {type: Object as PropType<AdSlot>, required: true},
})
</script>

<template>
  <aside class="leaf-card overflow-hidden p-2 text-sm" aria-label="ad">
    <a
      v-if="props.ad.type === 'image'"
      :href="props.ad.link_url || undefined"
      target="_blank"
      rel="noopener sponsored"
      class="block overflow-hidden rounded-xl"
    >
      <img :src="props.ad.image_url!" alt="" loading="lazy" class="block h-auto w-full object-cover"/>
    </a>
    <div v-else class="[&_img]:max-w-full [&_img]:rounded-xl" v-html="props.ad.content"></div>
  </aside>
</template>
