<script setup lang="ts">
import { type PropType, computed } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { type UserPhoto, type UserPhotoGroup, usePhotoStore } from "@/stores/photo";
import { useDayjs } from "@/hooks/useDayjs";
import { useI18n } from "vue-i18n";
import WaterfallLayout from "@/components/Common/WaterfallLayout.vue";
import PhotoSwipeAdapter from "@/components/Photo/Photo.vue";
import PhotoImage from "@/components/Common/PhotoImage.vue";

const props = defineProps({
  group: {
    type: Object as PropType<UserPhotoGroup>,
    default: () => {},
    required: true,
  },
})

const { toggleSelectAllByGroup } = usePhotoStore()
const { t } = useI18n()

const weeks = [t('Sunday'), t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday'), t('Saturday')]

// 转换图片数据为瀑布流格式
const waterfallItems = computed(() => {
  return props.group.photos.map(photo => ({
    ...photo,
    id: photo.key
  }))
})

</script>

<template>
  <div class="flex flex-col space-y-2">
    <!-- 分组头部 -->
    <div class="sticky top-[4.4rem] z-[3] my-1 py-2 px-3 fx-glass rounded-xl border flex space-x-2 items-center overflow-hidden group text-md">
      <FontAwesomeIcon
        :icon="props.group.selected ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle'"
        size="xl"
        class="cursor-pointer transition-all select-none"
        :class="props.group.selected ? 'text-leaf-600' : '!w-0 opacity-0 group-hover:!w-[1.25em] group-hover:opacity-100 text-gray-500/70'"
        @click="() => toggleSelectAllByGroup(props.group.date)"
      />
      <p class="font-bold">{{ useDayjs(props.group.date).format('L') }} {{ weeks[useDayjs(props.group.date).day()] }}</p>
    </div>
    
    <!-- 瀑布流布局 -->
    <WaterfallLayout
      :items="waterfallItems"
      :column-width="220"
      :gap="8"
      :showLoadMore="false"
    >
      <template #default="{ item }">
        <PhotoSwipeAdapter :photo="item as UserPhoto">
          <PhotoImage 
            :src="item.src" 
            :alt="item.name || ''"
            placeholder-text="拼命加载中..."
          />
        </PhotoSwipeAdapter>
      </template>
    </WaterfallLayout>
  </div>
</template>

<style scoped>
</style>