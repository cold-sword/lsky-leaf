<script setup lang="ts">
import {NIcon} from "naive-ui"
import {ref, watch} from "vue";
import app from "@/utils/app";

const props = defineProps<{
  provider: string
  icon?: string
}>()

// 自定义图标加载失败时回退到默认图标
const failed = ref(false)
watch(() => props.icon, () => failed.value = false)
</script>

<template>
  <img
    v-if="icon && !failed"
    :src="icon"
    alt=""
    class="w-full h-full object-contain"
    referrerpolicy="no-referrer"
    @error="failed = true"
  >
  <NIcon v-else :component="app.getSocialiteIcon(provider)"/>
</template>
