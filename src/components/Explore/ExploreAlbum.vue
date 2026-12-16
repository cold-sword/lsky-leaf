<script setup lang="ts">
import number from "../../utils/number";
import EmptyImage from "../../assets/empty-image.png"
import {FontAwesomeIcon} from "@fortawesome/vue-fontawesome";

const props = defineProps({
  album: {
    type: Object,
    required: true,
    default: () => {},
  }
})

function open(path: string) {
  window.open(path, "_blank")
}
</script>

<template>
  <div class="flex flex-col w-full hover:opacity-75 transition-all cursor-pointer" @click="() => open(`/explore/albums/${props.album.id}`)">
    <!-- 未解锁的加密相册不返回封面 -->
    <div v-if="props.album.is_locked" class="flex flex-col items-center justify-center rounded-md h-[200px] bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 space-y-3">
      <FontAwesomeIcon icon="fa-solid fa-lock" size="2x" />
      <span class="text-sm">{{ $t('Encrypted') }}</span>
    </div>
    <div v-else class="flex overflow-hidden rounded-md h-[200px]">
      <div class="flex basis-2/3 border-r shrink-0">
        <img :src="props.album.covers[0] || EmptyImage" alt="Album Cover" class="w-full h-full object-cover">
      </div>
      <div class="flex basis-1/3 flex-col">
        <img :src="props.album.covers[1] || EmptyImage" alt="Album Cover" class="w-full h-full border-b object-cover shrink-0 overflow-hidden basis-1/2">
        <img :src="props.album.covers[2] || EmptyImage" alt="Album Cover" class="w-full h-full object-cover shrink-0 overflow-hidden basis-1/2">
      </div>
    </div>
    <div class="flex flex-col w-full mt-4 space-y-2">
      <p class="text-base truncate">
        <FontAwesomeIcon v-if="props.album.has_password" icon="fa-solid fa-lock" size="xs" class="mr-1 text-gray-400" />
        {{ props.album.name }}
      </p>
      <p class="text-md text-gray-500 dark:text-gray-400">{{ $t('{count} photos', {count: number.format(props.album.photo_count || 0)}) }} · Curated by {{ props.album.user.name }}</p>
    </div>
  </div>
</template>