<script lang="ts" setup>
import { NAvatar, NButton, NIcon } from 'naive-ui'
import { Heart, HeartOutline as HeartOutlineIcon } from '@vicons/ionicons5'
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome"
import { h, ref, computed } from 'vue'
import { useExploreStore } from '@/stores/explore'
import { useRouter } from 'vue-router'
import { useLayoutStore } from '@/stores/layout'
import { PhotoViewer, type PhotoViewerConfig } from '@/components/PhotoViewer'
import Report from './Report.vue'
import app from '@/utils/app'
import number from '@/utils/number'

const props = defineProps({
  photo: {
    type: Object,
    required: true,
    default: () => {}
  },
  photos: {
    type: Array,
    required: false,
    default: () => []
  },
  showUserInfo: {
    type: Boolean,
    required: false,
    default: () => true,
  },
  showLike: {
    type: Boolean,
    required: false,
    default: () => true,
  },
  showReport: {
    type: Boolean,
    required: false,
    default: () => true,
  }
})

const showViewer = ref(false)
const reportRef = ref<any>(null)
const currentPhotoId = ref<string | number>()

// PhotoViewer配置
const config: PhotoViewerConfig = {
  showThumbnails: true,
  showDrawer: true,
  drawerConfig: {
    defaultOpen: true,
    title: '图片信息'
  },
  controls: {
    showClose: true,
    showInfo: true,
    showNavigation: true
  }
}

// 转换图片数组格式供新组件使用
const photos = computed(() => {
  // 如果传入了photos数组，使用它；否则使用当前单张图片
  const photoList = props.photos.length > 0 ? props.photos : [props.photo]
  
  return photoList.map((photo: any) => ({
    id: photo.id,
    src: photo.public_url || photo.src,
    thumbnail: photo.thumbnail_url,
    name: photo.name,
    width: photo.width,
    height: photo.height,
    size: photo.size,
    extension: photo.extension,
    tags: photo.tags,
    user: photo.user,
    is_liked: photo.is_liked,
    is_public: photo.is_public,
    created_at: photo.created_at,
    updated_at: photo.updated_at
  }))
})
const imageLoading = ref(true)
const imageError = ref(false)
const exploreStore = useExploreStore()
const router = useRouter()
const layoutStore = useLayoutStore()

function like() {
  if (props.photo.is_liked) {
    exploreStore.photoUnlinked(props.photo.id)
    props.photo.is_liked = false
    // 同步更新photos数组中相同id的图片
    if (props.photos.length > 0) {
      const photoInList = props.photos.find((p: any) => p.id === props.photo.id)
      if (photoInList) {
        (photoInList as any).is_liked = false
      }
    }
  } else {
    exploreStore.photoLiked(props.photo.id)
    props.photo.is_liked = true
    // 同步更新photos数组中相同id的图片
    if (props.photos.length > 0) {
      const photoInList = props.photos.find((p: any) => p.id === props.photo.id)
      if (photoInList) {
        (photoInList as any).is_liked = true
      }
    }
  }
}

// PhotoViewer中当前显示图片的点赞函数
function likeCurrentPhoto(currentPhoto: any) {
  if (currentPhoto.is_liked) {
    exploreStore.photoUnlinked(currentPhoto.id)
    currentPhoto.is_liked = false
    // 同步更新photos数组中相同id的图片
    if (props.photos.length > 0) {
      const photoInList = props.photos.find((p: any) => p.id === currentPhoto.id)
      if (photoInList) {
        (photoInList as any).is_liked = false
      }
    }
    // 同步更新props.photo（如果是同一张图片）
    if (props.photo.id === currentPhoto.id) {
      props.photo.is_liked = false
    }
  } else {
    exploreStore.photoLiked(currentPhoto.id)
    currentPhoto.is_liked = true
    // 同步更新photos数组中相同id的图片
    if (props.photos.length > 0) {
      const photoInList = props.photos.find((p: any) => p.id === currentPhoto.id)
      if (photoInList) {
        (photoInList as any).is_liked = true
      }
    }
    // 同步更新props.photo（如果是同一张图片）
    if (props.photo.id === currentPhoto.id) {
      props.photo.is_liked = true
    }
  }
}

function toUser() {
  router.push(`/explore/@${props.photo.user.username}`).then(() => layoutStore.setSidebarOpen(false))
}

function report() {
  reportRef.value?.open({
    path: {
      id: props.photo.id
    }
  })
}

// PhotoViewer中当前显示图片的举报函数
function reportCurrentPhoto(currentPhoto: any) {
  reportRef.value?.open({
    path: {
      id: currentPhoto.id
    }
  })
}

// 打开查看器时设置当前图片ID
function openViewer() {
  currentPhotoId.value = props.photo.id
  showViewer.value = true
}

// 图片加载处理
function onImageLoad() {
  imageLoading.value = false
  imageError.value = false
}

function onImageError() {
  imageLoading.value = false
  imageError.value = true
}

// 计算图片容器的宽高比
function getAspectRatio() {
  if (props.photo.width && props.photo.height) {
    return (props.photo.height / props.photo.width) * 100
  }
  return 75 // 默认 4:3 比例
}

</script>

<template>
  <div 
    class="relative group overflow-hidden w-full cursor-zoom-in bg-gray-100 dark:bg-gray-800 rounded-sm" 
    @click="openViewer"
    :style="{ paddingBottom: `${getAspectRatio()}%` }"
  >
    <!-- 占位符和加载状态 -->
    <div 
      v-if="imageLoading || imageError" 
      class="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-sm"
    >
      <div v-if="imageLoading" class="text-gray-500 dark:text-gray-400 text-xs text-center px-2">
        努力加载中...
      </div>
      <div v-else-if="imageError" class="text-gray-500 dark:text-gray-400 text-xs text-center px-2">
        加载失败
      </div>
    </div>
    
    <!-- 实际图片 -->
    <img 
      :src="props.photo.thumbnail_url" 
      :alt="props.photo.name" 
      class="absolute inset-0 w-full h-full object-cover transition-all duration-300 group-hover:scale-105"
      :class="{ 'opacity-0': imageLoading || imageError, 'opacity-100': !imageLoading && !imageError }"
      loading="lazy"
      @load="onImageLoad"
      @error="onImageError"
    >
    
    <!-- 遮罩层 -->
    <div 
      class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300"
      :class="{ 'pointer-events-none': imageLoading || imageError }"
    ></div>
    
    <!-- 悬浮信息层 -->
    <div 
      class="absolute bottom-0 left-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white"
      :class="{ 'pointer-events-none': imageLoading || imageError }"
    >
      <!-- 底部信息层 -->
      <div class="bg-gradient-to-t from-black via-black/80 to-transparent p-2 space-y-1">
        <!-- 第一行：名称 -->
        <div class="text-xs font-medium truncate">{{ props.photo.name || 'Untitled' }}</div>
        
        <!-- 第二行：格式、尺寸、大小 - 移动端换行显示 -->
        <div class="text-xs opacity-90">
          <div class="sm:hidden space-y-0.5">
            <div>{{ (props.photo.extension || 'Unknown').toUpperCase() }}</div>
            <div>{{ props.photo.width || 0 }} × {{ props.photo.height || 0 }}</div>
            <div>{{ number.fileSize((props.photo.size || 0) * 1024) }}</div>
          </div>
          <div class="hidden sm:block truncate">
            {{ (props.photo.extension || 'Unknown').toUpperCase() }} • 
            {{ props.photo.width || 0 }} × {{ props.photo.height || 0 }} • 
            {{ number.fileSize((props.photo.size || 0) * 1024) }}
          </div>
        </div>
        
        <!-- 第三行：标签 -->
        <div class="flex gap-1 flex-wrap" v-if="props.photo.tags && props.photo.tags.length > 0">
          <span 
            v-for="tag in props.photo.tags.slice(0, 2)" 
            :key="tag.id" 
            class="bg-white bg-opacity-20 rounded px-1 text-xs max-w-16 truncate"
          >
            {{ tag.name }}
          </span>
          <span v-if="props.photo.tags.length > 2" class="text-xs opacity-70">+{{ props.photo.tags.length - 2 }}</span>
        </div>

        <!-- 第四行：用户信息和按钮 -->
        <div class="flex items-center justify-between space-x-2 pt-1">
          <div class="flex items-center min-w-0 flex-1" v-if="props.showUserInfo">
            <NAvatar
              class="shrink-0 cursor-pointer z-10"
              round
              :size="16"
              :src="app.getUserAvatar(props.photo.user.avatar_url)"
              @click.stop="toUser"
            />
            <div class="ml-2 min-w-0">
              <a href="javascript:void(0)" @click.stop="toUser" class="text-white text-xs truncate block hover:text-gray-200">{{ props.photo.user.name }}</a>
            </div>
          </div>
          <div class="shrink-0" v-if="props.showLike">
            <NButton
              quaternary
              size="tiny"
              class="z-10 relative"
              :type="props.photo.is_liked ? 'error' : 'default'"
              :render-icon="() => h(NIcon, { size: 12 }, { default: () => h(props.photo.is_liked ? Heart : HeartOutlineIcon)} )"
              @click.stop="like"
            >
              <span class="text-white text-xs hidden sm:inline">{{ $t('Like') }}</span>
            </NButton>
          </div>
        </div>
      </div>
    </div>
  </div>

  <PhotoViewer 
    v-model:show="showViewer"
    v-model:current-photo-id="currentPhotoId"
    :photos="photos"
    :config="config"
    @photo:change="(photo) => {}"
  >
    <!-- 自定义右上角按钮 -->
    <template #top-right="{ photo }">
      <div class="flex gap-2">
        <button
          v-if="props.showLike"
          class="viewer-button"
          @click="likeCurrentPhoto(photo)"
        >
          <FontAwesomeIcon 
            :icon="photo.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'" 
            class="text-sm"
            :class="{ 'text-red-500': photo.is_liked, 'text-white': !photo.is_liked }"
          />
        </button>
        
        <button
          v-if="props.showReport"
          class="viewer-button"
          @click="reportCurrentPhoto(photo)"
        >
          <FontAwesomeIcon 
            icon="fa-solid fa-flag" 
            class="text-sm text-white"
          />
        </button>
      </div>
    </template>
    
    <!-- 左上角显示用户信息 -->
    <template #top-left="{ photo }">
      <div v-if="props.showUserInfo && photo.user" class="flex items-center gap-2 cursor-pointer bg-gray-600/80 hover:bg-gray-600/60 rounded-full px-3 py-2" @click="toUser">
        <NAvatar
          round
          :size="20"
          :src="app.getUserAvatar(photo.user.avatar_url)"
        />
        <span class="text-white text-xs">{{ photo.user.name }}</span>
      </div>
    </template>
    
    <!-- 自定义抽屉内容 -->
    <template #drawer-content="{ photo }">
      <div class="explore-photo-info">
        <!-- 用户信息 -->
        <div v-if="props.showUserInfo && photo.user" class="user-section">
          <h4 class="section-title">上传者</h4>
          <div class="user-card" @click="toUser">
            <NAvatar
              round
              :size="40"
              :src="app.getUserAvatar(photo.user.avatar_url)"
            />
            <div class="user-details">
              <div class="user-name">{{ photo.user.name }}</div>
              <div class="user-username">@{{ photo.user.username }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </PhotoViewer>
  
  <Teleport to="body">
    <Report ref="reportRef" type="photo" />
  </Teleport>
</template>

<style scoped>

.explore-photo-info {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--n-text-color);
  margin: 0 0 12px 0;
}

.user-section .user-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--n-color-embedded);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.user-section .user-card:hover {
  background: var(--n-color-embedded-popover);
}

.user-details {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--n-text-color);
  margin-bottom: 2px;
}

.user-username {
  font-size: 12px;
  color: var(--n-text-color-2);
}


.viewer-button {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(107, 114, 128, 0.8);
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.viewer-button:hover {
  background: rgba(107, 114, 128, 0.6);
}
</style>