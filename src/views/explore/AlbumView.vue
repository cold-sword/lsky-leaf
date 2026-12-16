<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import type { Ref } from 'vue'
import { NAvatar, NButton, NCard, NIcon, NInput, NInputGroup, useMessage } from 'naive-ui'
import { useRoute, useRouter } from 'vue-router'
import { getExploreAlbumsById, getExploreAlbumsByIdPhotos, postExploreAlbumsByIdUnlock } from '@/api'
import { useConfigStore } from '@/stores/config'
import ExploreImage from '@/components/Explore/ExploreImage.vue'
import WaterfallLayout from '@/components/Common/WaterfallLayout.vue'
import Content from '@/components/Content.vue'
import Layout from '@/components/Layout.vue'
import Report from '@/components/Explore/Report.vue'
import { AlertCircle } from '@vicons/ionicons5'
import { useI18n } from 'vue-i18n'
import app from '@/utils/app'
import api from '@/utils/api'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const configStore = useConfigStore()
const { t } = useI18n()

// 检查广场功能是否启用
if (configStore.configs && !configStore.configs?.app?.enable_explore) {
  router.replace('/404')
}

// 状态管理
const albumId = Number(route.params.id)
const reportRef = ref<any>(null)
const album = ref<any>({})
const total = ref(0)
const photos: Ref<any[]> = ref([])
const q = ref('')
const page = ref(1)
const loading = ref(false)
const noMore = ref(false)
// 加密相册是否需要输入密码
const locked = computed(() => Boolean(album.value?.is_locked))
const password = ref('')
const unlocking = ref(false)
// 相册加载失败（不存在、已删除或服务异常）时的提示
const loadError = ref('')

// 相册访问令牌保存在当前标签页，关闭后需重新输入密码
const tokenKey = `album-access-token:${albumId}`
let memoryToken: string | null = getToken()

function getToken(): string | null {
  try {
    return sessionStorage.getItem(tokenKey)
  } catch {
    return null
  }
}

function setToken(token: string | null) {
  try {
    token ? sessionStorage.setItem(tokenKey, token) : sessionStorage.removeItem(tokenKey)
  } catch {
    // 浏览器禁用存储时仅在本次访问中有效
  }
  memoryToken = token
}

function accessHeaders() {
  return memoryToken ? { 'X-Album-Token': memoryToken } : undefined
}

// 获取相册信息，成功时返回 true
async function getAlbum(): Promise<boolean> {
  try {
    const result = await getExploreAlbumsById({
      path: {
        id: albumId,
      },
      headers: accessHeaders(),
    })

    const error = api.getError(result, t('Album not found or unavailable'))
    if (error || !result.data?.data) {
      loadError.value = error || t('Album not found or unavailable')
      return false
    }

    loadError.value = ''
    album.value = result.data.data

    // 令牌已过期或密码已修改，清除失效的令牌
    if (locked.value && memoryToken) {
      setToken(null)
    }

    return true
  } catch (error) {
    console.error('Error loading album:', error)
    loadError.value = t('Album not found or unavailable')
    return false
  }
}

// 获取相册照片
async function getPhotos(query: any = {}) {
  if (loading.value || noMore.value || locked.value) {
    return
  }

  loading.value = true

  try {
    const response = await getExploreAlbumsByIdPhotos({
      path: {
        id: albumId,
      },
      headers: accessHeaders(),
      query: {
        ...{ q: q.value, page: page.value, per_page: 20 },
        ...query,
      },
    })

    // 令牌过期或相册密码已修改，需要重新输入密码
    if (response.data?.status === 'error' && (response.data as any)?.data?.is_locked) {
      setToken(null)
      album.value.is_locked = true
      return
    }

    const error = api.getError(response, t('Operation failed'))
    if (error) {
      message.error(error)
      return
    }

    const newData = response.data?.data.data || []
    photos.value.push(...newData)

    total.value = response.data?.data.meta?.total || 0
    noMore.value = response.data?.data.meta?.last_page === response.data?.data.meta?.current_page

    // 只有成功加载数据后才递增页码
    if (newData.length > 0) {
      page.value++
    }
  } catch (error) {
    console.error('Error loading album photos:', error)
    message.error('加载失败，请重试。')
  } finally {
    loading.value = false
  }
}

// 输入密码解锁相册
async function unlock() {
  // 与后端一致，去除首尾空白
  const value = password.value.trim()
  if (!value || unlocking.value) {
    return
  }

  unlocking.value = true

  try {
    const result = await postExploreAlbumsByIdUnlock({
      path: {
        id: albumId,
      },
      body: {
        password: value,
      },
    })

    const error = api.getError(result, t('Incorrect password'))
    const token = result.data?.data?.token
    if (error || !token) {
      message.error(error || t('Incorrect password'))
      return
    }

    setToken(token)
    password.value = ''

    // 相册信息已加载，解锁后直接加载图片；令牌无效时图片接口会返回锁定状态
    album.value.is_locked = false
    photos.value = []
    page.value = 1
    noMore.value = false
    await getPhotos()
  } catch {
    message.error(t('Operation failed'))
  } finally {
    unlocking.value = false
  }
}

// 滚动加载更多数据
function onScroll(event: Event) {
  const container = event.target as HTMLElement;
  const scrollTop = container.scrollTop;
  const clientHeight = container.clientHeight;
  const scrollHeight = container.scrollHeight;

  if (100 + scrollTop + clientHeight >= scrollHeight) {
    if (!loading.value && !noMore.value) {
      getPhotos()
    }
  }
}


// 举报功能
function report() {
  reportRef.value?.open({
    path: {
      id: route.params.id
    }
  })
}

// 生命周期
onMounted(async () => {
  // 相册加载失败时不再请求图片，避免重复提示错误
  if (await getAlbum()) {
    await getPhotos()
  }
})
</script>


<template>
  <Report ref="reportRef" type="album" />

  <Layout
    :toggle-header="false"
    :show-footer="true"
    :header-title="$t('Album Details')"
    :on-scroll="onScroll"
  >
    <Content>
      <div v-if="loadError" class="flex flex-col justify-center items-center mt-20 text-gray-500 space-y-3">
        <NIcon :component="AlertCircle" :size="32" />
        <span>{{ loadError }}</span>
      </div>
      <div v-else class="w-full">
        <div class="container mx-auto p-4 sm:p-8">
          <div class="flex flex-col sm:flex-row sm:justify-between mb-10 w-full">
            <div class="flex flex-col">
              <p class="text-2xl mb-4 font-bold">{{ album.name }}</p>
              <div class="flex items-center w-full">
                <NAvatar
                  class="shrink-0"
                  round
                  size="medium"
                  :src="app.getUserAvatar(album.user?.avatar_url)"
                />
                <div class="flex flex-col ml-2 w-full overflow-hidden">
                  {{ album.user?.name }}
                </div>
              </div>
              <p class="mt-4">{{ album.intro }}</p>
            </div>
            <div class="flex justify-end mt-2 sm:mt-0">
              <NButton secondary strong size="small" @click="report">{{ $t('Report') }}</NButton>
            </div>
          </div>

          <p v-if="! locked" class="my-4">{{ $t('Total {count} photos', {count: total}) }}</p>
        </div>

        <div v-if="locked" class="container mx-auto p-4 sm:p-8 w-full">
          <div class="flex flex-col justify-center items-center mt-10">
            <div class="w-[300px] md:w-[400px]">
              <NCard size="small">
                <p class="flex items-center space-x-1 text-gray-500 mb-2">
                  <NIcon :component="AlertCircle" :size="16" />
                  <span>{{ $t('This content requires a password to access') }}</span>
                </p>
                <NInputGroup>
                  <NInput
                    type="password"
                    @keyup.enter="unlock"
                    v-model:value="password"
                    :maxlength="32"
                    :placeholder="$t('Please enter the access password')"
                    show-password-on="click"
                  />
                  <NButton :loading="unlocking" @click="unlock">{{ $t('Open Album') }}</NButton>
                </NInputGroup>
              </NCard>
            </div>
          </div>
        </div>

        <div v-else style="padding-left: 6px; padding-right: 6px;">
          <WaterfallLayout
            :items="photos.map((photo: any) => ({ ...photo, id: photo.id }))"
            :column-width="200"
            :gap="6"
          >
            <template #default="{ item }">
              <ExploreImage :photo="item" />
            </template>
          </WaterfallLayout>
        </div>
      </div>
    </Content>
  </Layout>
</template>