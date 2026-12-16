<script setup lang="ts">
// 图片组件，支持以下快捷键功能：
// 1. Ctrl/Command(⌘)+点击可以多选图片
// 2. Shift+点击可以连续选择图片
// 3. 在管理页面中按Ctrl/Command(⌘)+A可以全选图片
import {type Component, computed, h, nextTick, ref, watch} from 'vue'
import {FontAwesomeIcon} from "@fortawesome/vue-fontawesome";
import {type UserPhoto, usePhotoStore} from "@/stores/photo";
import {NDropdown, NIcon, NInputNumber, NModal, useDialog, useMessage, NButton} from "naive-ui";
import type {DropdownMixedOption} from "naive-ui/es/dropdown/src/interface";
import {AlbumsOutline, ColorWandOutline, CopyOutline, LockClosedOutline, OpenOutline, ShareOutline} from "@vicons/ionicons5";
import {DeleteOutlined, EditOutlined} from "@vicons/antd";
import {useI18n} from "vue-i18n";
import {useRoute} from "vue-router";
import {deleteUserAlbumsByIdPhotos} from "@/api";
import {useUserStore} from "@/stores/user";
import {useConfigStore} from "@/stores/config";
import { useAiDrivers } from '@/composables/useAiDrivers'
import { PhotoViewer, type PhotoViewerConfig } from '@/components/PhotoViewer'
import str from '@/utils/str'
import { client } from '@/api/client.gen'

const emit = defineEmits(['onToggleSelect'])

const props = defineProps<{
  photo: UserPhoto
}>()
const userStore = useUserStore()
const photo = computed<UserPhoto & any>(() => props.photo)
const photoStore = usePhotoStore()
const { t } = useI18n()
const message = useMessage()
const dialog = useDialog()
const route = useRoute()
const configStore = useConfigStore()
const isInAlbumDetail = computed(() => route.path.includes('/user/albums/'))
const isAiEnabled = computed(() => !!(configStore.group as any)?.group?.options?.ai_enabled)
const { fetchDrivers, driversWithCapability } = useAiDrivers()
if (isAiEnabled.value) fetchDrivers()

// 存储最后选择的图片key，用于Shift+点击连续选择
const lastSelectedPhotoKey = ref<string | null>(null)

// 添加图片查看器相关状态
const showViewer = ref(false)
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

// 转换为新 PhotoViewer 组件需要的格式
const viewerPhotos = computed(() => {
  // 从 photoStore 获取所有图片数据
  const allPhotos = photoStore.groups.flatMap(group => group.photos)
  return allPhotos.map(p => ({
    id: p.key,
    src: p.public_url || p.src,
    thumbnail: p.thumbnail_url || p.src,
    name: p.name,
    width: p.width,
    height: p.height,
    size: p.size,
    extension: p.extension,
    created_at: p.created_at || undefined,
    is_public: p.is_public,
    tags: p.tags || [],
    public_url: p.public_url,
    thumbnail_url: p.thumbnail_url,
  }))
})

// 图片链接格式
function getPhotoLinks(photo: any) {
  const url = photo.public_url || photo.src
  const thumbUrl = photo.thumbnail_url || url
  return [
    { label: 'URL', value: url },
    { label: 'HTML', value: `<img src="${url}" alt="${photo.name || ''}" />` },
    { label: 'BBCode', value: `[img]${url}[/img]` },
    { label: 'Markdown', value: `![${photo.name || ''}](${url})` },
    { label: 'Markdown with Link', value: `[![${photo.name || ''}](${url})](${url})` },
    { label: 'Thumbnail URL', value: thumbUrl },
  ]
}

// 复制链接到剪贴板
const copiedIndex = ref<number | null>(null)
function copyPhotoLink(value: string, index: number) {
  str.copyText(value).then(() => {
    message.success(t('Copy successful'))
    copiedIndex.value = index
    setTimeout(() => {
      copiedIndex.value = null
    }, 2000)
  }).catch(() => {
    message.error(t('Copy failed'))
  })
}

// 私有链接弹窗
const showPrivateLinkModal = ref(false)
const privateLinkMinutes = ref(120)
const privateLinkLoading = ref(false)
const generatedPrivateLink = ref('')
const privateLinkExpiredAt = ref('')

async function generatePrivateLink() {
  const targetPhoto = photo.value
  if (!targetPhoto) return

  const minutes = Math.floor(privateLinkMinutes.value)
  privateLinkLoading.value = true
  try {
    const res = await client.post({
      url: '/user/photos/{id}/private-url',
      path: { id: targetPhoto.id },
      body: { minutes },
      responseType: 'json',
      throwOnError: true,
    })
    const data = (res.data as any)?.data
    if (data?.private_url) {
      generatedPrivateLink.value = data.private_url
      privateLinkExpiredAt.value = data.expired_at || ''
      try {
        await str.copyText(data.private_url)
        message.success(t('Link generated and copied to clipboard'))
      } catch {
        message.success(t('Generate') + ' ✓')
      }
    } else {
      message.error(t('Generate failed'))
    }
  } catch {
    message.error(t('Generate failed'))
  } finally {
    privateLinkLoading.value = false
  }
}

// 处理图片选择，支持Ctrl/Command和Shift键
function handlePhotoSelect(event?: MouseEvent) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  
  // 获取当前图片key
  const currentKey = photo.value.key;
  
  // Ctrl键或Command键多选 (Windows/Linux 使用 ctrlKey, macOS 使用 metaKey)
  if (event && (event.ctrlKey || event.metaKey)) {
    photoStore.toggleSelect(currentKey);
    lastSelectedPhotoKey.value = currentKey;
    return;
  }
  
  // Shift键连续选择
  if (event && event.shiftKey && lastSelectedPhotoKey.value) {
    selectPhotoRange(lastSelectedPhotoKey.value, currentKey);
    return;
  }
  
  photoStore.toggleSelect(currentKey);
  lastSelectedPhotoKey.value = currentKey;
}

// 处理图片点击 - 区分选择和查看
function handlePhotoClick(event: MouseEvent) {
  // 如果是特殊键，进行选择操作
  if (event.ctrlKey || event.metaKey || event.shiftKey) {
    handlePhotoSelect(event);
    return;
  }
  
  // 普通点击打开查看器
  event.preventDefault();
  currentPhotoId.value = photo.value.key;
  showViewer.value = true;
}

// 选择一个范围内的图片
function selectPhotoRange(startKey: string, endKey: string) {
  // 先寻找开始和结束的图片在哪个组和索引
  let startGroupIndex = -1, startPhotoIndex = -1;
  let endGroupIndex = -1, endPhotoIndex = -1;
  
  const groups = photoStore.groups;
  
  // 查找起始和结束图片的位置
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    for (let j = 0; j < group.photos.length; j++) {
      if (group.photos[j].key === startKey) {
        startGroupIndex = i;
        startPhotoIndex = j;
      }
      if (group.photos[j].key === endKey) {
        endGroupIndex = i;
        endPhotoIndex = j;
      }
    }
  }
  
  // 如果找不到起始或结束位置，则退出
  if (startGroupIndex === -1 || endGroupIndex === -1) return;
  
  // 确保start在end之前
  if (startGroupIndex > endGroupIndex || (startGroupIndex === endGroupIndex && startPhotoIndex > endPhotoIndex)) {
    // 交换开始和结束位置
    [startGroupIndex, endGroupIndex] = [endGroupIndex, startGroupIndex];
    [startPhotoIndex, endPhotoIndex] = [endPhotoIndex, startPhotoIndex];
  }
  
  // 选择范围内的所有图片
  for (let i = startGroupIndex; i <= endGroupIndex; i++) {
    const group = groups[i];
    const start = i === startGroupIndex ? startPhotoIndex : 0;
    const end = i === endGroupIndex ? endPhotoIndex : group.photos.length - 1;
    
    for (let j = start; j <= end; j++) {
      const photoKey = group.photos[j].key;
      // 如果图片没有被选中，则选中它
      if (!group.photos[j].selected) {
        photoStore.toggleSelect(photoKey);
      }
    }
  }
}

function renderIcon(icon: Component) {
  return () => h(NIcon, null, {default: () => h(icon)})
}

const options = computed(() => <DropdownMixedOption[]>[
  {
    label: t('Copy Image'),
    key: 'copy',
    disabled: photoStore.selections.length > 1,
    icon: renderIcon(CopyOutline)
  },
  {
    label: t('Copy Link'),
    key: 'copy-urls',
    icon: renderIcon(CopyOutline),
    children: [
      {
        label: 'Url',
        key: 'copy-url',
      },
      {
        label: 'Html',
        key: 'copy-html'
      },
      {
        label: 'BBCode',
        key: 'copy-bbcode',
      },
      {
        label: 'Markdown',
        key: 'copy-markdown'
      },
      {
        label: 'Markdown with link',
        key: 'copy-markdown_with_link'
      },
      {
        label: 'Thumbnail url',
        key: 'copy-thumbnail_url'
      },
    ],
  },
  {
    label: t('Generate Private Link'),
    key: 'private-link',
    disabled: photoStore.selections.length > 1,
    icon: renderIcon(LockClosedOutline)
  },
  {
    label: t('Open in New Window'),
    key: 'open',
    disabled: photoStore.selections.length > 1,
    icon: renderIcon(OpenOutline)
  },
  {
    label: t('Edit Information'),
    key: 'edit',
    icon: renderIcon(EditOutlined)
  },
  {
    label: t('Share'),
    key: 'share',
    icon: renderIcon(ShareOutline)
  },
  ...(() => {
    if (!isAiEnabled.value) return []
    const children = [
      ...(driversWithCapability('image_enhance').length ? [{ label: t('AI Enhance'), key: 'ai-enhance' }] : []),
      ...(driversWithCapability('tagging').length ? [{ label: t('AI Generate Tags'), key: 'ai-tags' }] : []),
      ...(driversWithCapability('description').length ? [{ label: t('AI Generate Description'), key: 'ai-description' }] : []),
    ]
    if (!children.length) return []
    return [{ label: 'AI', key: 'ai', icon: renderIcon(ColorWandOutline), children }]
  })(),
  ...(isInAlbumDetail.value 
    ? [{
        label: t('Remove from Album'),
        key: 'remove-from-album',
        icon: renderIcon(AlbumsOutline)
      }] 
    : [{
        label: t('Add to Album'),
        key: 'to-album',
        icon: renderIcon(AlbumsOutline)
      }]
  ),
  {
    type: 'divider',
    key: 'd1'
  },
  {
    label: t('Delete'),
    key: 'delete',
    icon: renderIcon(DeleteOutlined)
  },
])

const showDropdownRef = ref(false)
const xRef = ref(0)
const yRef = ref(0)

function handleSelect(key: string | number) {
  showDropdownRef.value = false
  const name = String(key)
  switch (name) {
    case 'copy':
      photoStore.copyImage(photo.value.src)
        .then(() => {
          message.success(t('Copy successful'))
        })
        .catch((error) => {
          console.error('复制图片失败:', error)
          message.error(t('Copy failed'))
        })
      break;
    case 'copy-url':
    case 'copy-html':
    case 'copy-bbcode':
    case 'copy-markdown':
    case 'copy-markdown_with_link':
    case 'copy-thumbnail_url':
      photoStore.copyLink(name.replace('copy-', '') as 'url' | 'html' | 'bbcode' | 'markdown' | 'markdown_with_link' | 'thumbnail_url').then(() => {
        message.success(t('Copy successful'))
      }).catch(() => {
        message.error(t('Copy failed'))
      })
      break;
    case 'private-link':
      generatedPrivateLink.value = ''
      privateLinkExpiredAt.value = ''
      showPrivateLinkModal.value = true
      break;
    case 'open':
      photoStore.openPhoto(photo.value)
      break;
    case 'edit':
      photoStore.setEditModalActive(true)
      break;
    case 'share':
      photoStore.setShareModalActive(true)
      break;
    case 'ai-enhance':
      photoStore.setAiEnhanceModalActive(true)
      break;
    case 'ai-tags':
      photoStore.setAiTaskModal(true, 'tagging')
      break
    case 'ai-description':
      photoStore.setAiTaskModal(true, 'description')
      break
    case 'to-album':
      photoStore.albumSelectorRef?.open()
      break;
    case 'remove-from-album':
      const albumId = Number(route.params.id)
      if (albumId) {
        const d = dialog.warning({
          title: t('Warning'),
          content: t('Are you sure you want to remove the selected {count} photos from the album?', {count: photoStore.selections.length}),
          positiveText: t('Confirm'),
          negativeText: t('Cancel'),
          onPositiveClick: () => {
            d.loading = true
            return deleteUserAlbumsByIdPhotos({
              path: {
                id: albumId,
              },
              body: photoStore.selections.map((photo: any) => photo.id),
            }).then(() => {
              message.success(t('Removed successfully'))
              photoStore.deletePhotos(photoStore.selections.map(photo => photo.key))
              const userStore = useUserStore()
              if (userStore.isLoggedIn) {
                userStore.fetchUserProfile()
              }
            })
          },
        })
      }
      break;
    case 'delete':
      const d = dialog.warning({
        title: t('Warning'),
        content: t('Are you sure you want to delete the selected {count} photos?', {count: photoStore.selections.length}),
        positiveText: t('Confirm'),
        negativeText: t('Cancel'),
        onPositiveClick: () => {
          d.loading = true
          return photoStore.deleteSelectedPhotos().then(() => {
            message.success(t('Deleted successfully'))
          })
        },
      })
  }
}

function handleContextMenu(e: MouseEvent) {
  e.preventDefault()
  showDropdownRef.value = false
  nextTick().then(() => {
    showDropdownRef.value = true
    xRef.value = e.clientX
    yRef.value = e.clientY
  })

  if (! photo.value.selected) {
    photoStore.unselectAll()
    setTimeout(() => {
      photoStore.toggleSelect(photo.value.key)
    }, 10)
  }
}

function onClickOutside() {
  showDropdownRef.value = false
}

// 编辑照片的处理函数
function handleEdit() {
  // 确保当前照片被选中，以便编辑模态框能正确显示数据
  if (!photo.value.selected) {
    photoStore.unselectAll()
    photoStore.toggleSelect(photo.value.key)
  }
  photoStore.setEditModalActive(true)
}

// PhotoViewer中当前显示图片的编辑函数
function editCurrentPhoto(currentPhoto: any) {
  // 根据当前显示的图片ID找到对应的本地图片数据
  const localPhoto = photoStore.groups.flatMap(group => group.photos).find(p => p.key === currentPhoto.id)
  if (localPhoto) {
    // 临时保存当前的选中状态
    const originalSelections = photoStore.selections.slice()
    
    // 清除所有选中，只选中当前图片
    photoStore.unselectAll()
    photoStore.toggleSelect(localPhoto.key)
    
    // 打开编辑模态框
    photoStore.setEditModalActive(true)
    
    // 监听编辑模态框关闭，恢复原始选中状态
    const unwatch = watch(() => photoStore.editModalActive, (isActive) => {
      if (!isActive) {
        // 编辑模态框关闭时，恢复原来的选中状态
        photoStore.unselectAll()
        originalSelections.forEach(photo => {
          photoStore.toggleSelect(photo.key)
        })
        unwatch() // 停止监听
      }
    })
  }
}

// PhotoViewer中当前显示图片的分享函数
function shareCurrentPhoto(currentPhoto: any) {
  // 根据当前显示的图片ID找到对应的本地图片数据
  const localPhoto = photoStore.groups.flatMap(group => group.photos).find(p => p.key === currentPhoto.id)
  if (localPhoto) {
    // 临时保存当前的选中状态
    const originalSelections = photoStore.selections.slice()
    
    // 清除所有选中，只选中当前图片
    photoStore.unselectAll()
    photoStore.toggleSelect(localPhoto.key)
    
    // 打开分享模态框
    photoStore.setShareModalActive(true)
    
    // 监听分享模态框关闭，恢复原始选中状态
    const unwatch = watch(() => photoStore.shareModalActive, (isActive) => {
      if (!isActive) {
        // 分享模态框关闭时，恢复原来的选中状态
        photoStore.unselectAll()
        originalSelections.forEach(photo => {
          photoStore.toggleSelect(photo.key)
        })
        unwatch() // 停止监听
      }
    })
  }
}

// 删除照片的处理函数
function handleDeletePhoto() {
  const d = dialog.warning({
    title: t('Warning'),
    content: t('Are you sure you want to delete this photo?'),
    positiveText: t('Confirm'),
    negativeText: t('Cancel'),
    onPositiveClick: () => {
      d.loading = true
      // 临时选中当前照片进行删除
      if (!photo.value.selected) {
        photoStore.toggleSelect(photo.value.key)
      }
      return photoStore.deleteSelectedPhotos().then(() => {
        message.success(t('Deleted successfully'))
        showViewer.value = false
      })
    },
  })
}
</script>

<template>
  <a
    href="javascript:void(0)"
    @contextmenu="handleContextMenu"
    @click="handlePhotoClick"
  >
    <NDropdown
      placement="bottom-start"
      trigger="manual"
      :x="xRef"
      :y="yRef"
      :options="options"
      :show="showDropdownRef"
      :on-clickoutside="onClickOutside"
      @select="handleSelect"
    />

    <div class="relative group bg-gray-200 dark:bg-gray-700">
      <div class="transition-all absolute w-full top-0 h-1/2 bg-gradient-to-b from-black/30 opacity-0 group-hover:opacity-100"></div>

      <div class="absolute inset-0 flex justify-between z-[2] select-none">
      <FontAwesomeIcon
          class="rounded-full cursor-pointer absolute top-2 left-2"
          :class="photo.selected ? 'text-violet-500 bg-white outline outline-1 outline-white dark:outline-gray-500' : 'hidden group-hover:block text-white/70 hover:text-white'"
          icon="fa-solid fa-circle-check"
          size="xl"
          @click.prevent.stop="handlePhotoSelect"
        />

        <div class="absolute top-2 right-2">
          <FontAwesomeIcon v-if="photo.is_public" class="text-red-500" icon="fa-solid fa-eye" :title="$t('Public')" />
        </div>
      </div>

      <div class="overflow-hidden transition-all" :class="photo.selected ? 'scale-90 rounded-lg' : ''">
        <slot />
      </div>
    </div>
  </a>

  <!-- 新的图片查看器 -->
  <PhotoViewer 
    v-model:show="showViewer"
    v-model:current-photo-id="currentPhotoId"
    :photos="viewerPhotos"
    :config="config"
    @photo:change="(photo) => {}"
  >
    <!-- 自定义右上角按钮 - 图片管理功能 -->
    <template #top-right="{ photo }">
      <div class="flex gap-2">
        <button
          class="viewer-button"
          @click="editCurrentPhoto(photo)"
        >
          <FontAwesomeIcon 
            icon="fa-solid fa-edit" 
            class="text-sm text-white"
          />
        </button>
        
        <button
          class="viewer-button"
          @click="shareCurrentPhoto(photo)"
        >
          <FontAwesomeIcon 
            icon="fa-solid fa-share" 
            class="text-sm text-white"
          />
        </button>
      </div>
    </template>
    
    <!-- 自定义抽屉内容 - 图片链接 -->
    <template #drawer-content="{ photo }">
      <div v-if="photo" class="links-section">
        <div class="links-title">{{ t('Image Links') }}</div>
        <div class="links-list">
          <div
            v-for="(link, index) in getPhotoLinks(photo)"
            :key="link.label"
            class="link-item"
          >
            <div class="link-header">
              <span class="link-label">{{ link.label }}</span>
              <button
                class="copy-btn"
                :class="{ copied: copiedIndex === index }"
                @click="copyPhotoLink(link.value, index)"
              >
                <FontAwesomeIcon
                  :icon="copiedIndex === index ? 'fa-solid fa-check' : 'fa-solid fa-copy'"
                  class="text-xs"
                />
              </button>
            </div>
            <div class="link-value" @click="copyPhotoLink(link.value, index)">
              {{ link.value }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </PhotoViewer>

  <!-- 私有链接弹窗 -->
  <Teleport to="body">
    <NModal
      v-model:show="showPrivateLinkModal"
      :title="t('Generate Private Link')"
      preset="card"
      size="small"
      :bordered="false"
      class="max-w-sm mx-4 md:mx-auto"
    >
      <div class="flex flex-col gap-4">
        <div>
          <label class="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{{ t('Expiration (minutes)') }}</label>
          <NInputNumber
            v-model:value="privateLinkMinutes"
            :min="0"
            :max="43200"
            :precision="0"
            :placeholder="t('0 means permanent')"
            class="w-full"
          />
          <p class="text-xs text-gray-400 mt-1">{{ t('0 means permanent') }}</p>
        </div>

        <div v-if="generatedPrivateLink" class="bg-gray-50 dark:bg-gray-800 p-3 rounded">
          <div class="text-xs text-gray-500 mb-1">
            {{ privateLinkExpiredAt ? `${t('Expires at')}: ${privateLinkExpiredAt}` : t('Permanent') }}
          </div>
          <div
            class="text-sm break-all cursor-pointer text-blue-600 dark:text-blue-400 hover:underline"
            @click="str.copyText(generatedPrivateLink).then(() => message.success(t('Copy successful')))"
          >
            {{ generatedPrivateLink }}
          </div>
        </div>
      </div>

      <template #action>
        <div class="flex justify-end gap-2">
          <NButton tertiary @click="showPrivateLinkModal = false">{{ t('Cancel') }}</NButton>
          <NButton type="primary" :loading="privateLinkLoading" @click="generatePrivateLink">{{ t('Generate') }}</NButton>
        </div>
      </template>
    </NModal>
  </Teleport>
</template>

<style scoped>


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

.links-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.links-title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
}

.links-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.link-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.link-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.link-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
}

.copy-btn {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.copy-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.copy-btn.copied {
  background: rgba(34, 197, 94, 0.3);
  color: rgb(34, 197, 94);
}

.link-value {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(0, 0, 0, 0.2);
  padding: 6px 8px;
  border-radius: 4px;
  word-break: break-all;
  cursor: pointer;
  transition: background-color 0.2s;
  line-height: 1.4;
}

.link-value:hover {
  background: rgba(0, 0, 0, 0.3);
}
</style>