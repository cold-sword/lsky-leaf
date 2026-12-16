<script setup lang="ts">
import { onMounted, ref, watch, computed } from 'vue'
import type { Ref } from 'vue'
import type { UploadFileInfo } from 'naive-ui'
import { NTabs, NTab, NIcon, NButton, NUpload, useMessage } from 'naive-ui'
import { useRoute, useRouter } from 'vue-router'
import {
  AlbumsOutline as AlbumsOutlineIcon,
  ImageOutline as ImageOutlineIcon,
  TrashOutline as TrashOutlineIcon
} from '@vicons/ionicons5'
import { getExploreUsersByUsernameAlbums, getExploreUsersByUsernamePhotos, getExploreUsersByUsername, postUserBackground, deleteUserBackground } from '@/api'
import { useConfigStore } from '@/stores/config'
import { useUserStore } from '@/stores/user'
import UserInfo from '@/components/User/UserInfo.vue'
import ExploreImage from '@/components/Explore/ExploreImage.vue'
import ExploreAlbum from '@/components/Explore/ExploreAlbum.vue'
import WaterfallLayout from '@/components/Common/WaterfallLayout.vue'
import Content from '@/components/Content.vue'
import Layout from '@/components/Layout.vue'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const configStore = useConfigStore()
const userStore = useUserStore()

// 检查广场功能是否启用
if (configStore.configs && !configStore.configs?.app?.enable_explore) {
  router.replace('/404')
}

// 状态管理
const user = ref<any>({})
const tab = ref<'photo' | 'album'>('photo')
const data: Ref<any[]> = ref([])
const q = ref('')
const page = ref(1)
const loading = ref(false)
const noMore = ref(false)
const backgroundTimestamp = ref(Date.now())

// 重置数据
function resetData() {
  data.value = []
  q.value = ''
  page.value = 1
  loading.value = false
  noMore.value = false
}

// 获取用户数据（照片或相册）
async function getData(query: any = {}) {
  if (loading.value || noMore.value) {
    return
  }
  
  loading.value = true

  try {
    const methods = {
      photo: getExploreUsersByUsernamePhotos,
      album: getExploreUsersByUsernameAlbums,
    }

    const response = await methods[tab.value]({
      path: {
        username: user.value.username,
      },
      query: {
        ...{ q: q.value, page: page.value, per_page: 20 },
        ...query,
      },
    })
    
    if (response.data?.status === 'error') {
      message.error(response.data?.message)
      loading.value = false
      return
    }

    const newData = response.data?.data.data || []
    data.value.push(...newData)
    
    noMore.value = response.data?.data.meta.last_page === response.data?.data.meta.current_page
    
    // 只有成功加载数据后才递增页码
    if (newData.length > 0) {
      page.value++
    }
  } catch (error) {
    console.error('Error loading user data:', error)
    message.error('加载失败，请重试')
  } finally {
    loading.value = false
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
      getData()
    }
  }
}


// 监听标签切换
watch(tab, () => {
  resetData()
  getData()
})

// 检查当前用户是否是页面用户本人
const isCurrentUser = computed(() => {
  return userStore.isLoggedIn && userStore.profile?.username === user.value.username
})

// 处理背景图片上传
async function handleBackgroundUpload(options: { file: UploadFileInfo }) {
  try {
    const response = await postUserBackground({ 
      body: {
        background: options.file.file as File
      }
    })
    if (response.data?.status === 'success') {
      message.success('背景图片设置成功')
      // 更新时间戳避免缓存
      backgroundTimestamp.value = Date.now()
      // 刷新用户信息
      await userStore.fetchUserProfile()
      // 重新获取页面用户信息
      await fetchUserInfo()
    } else {
      message.error((response.data?.message as string) || '设置失败')
    }
  } catch (error) {
    message.error('设置失败，请重试')
  }
}

// 移除背景图片
async function removeBackground() {
  try {
    const response = await deleteUserBackground()
    if (response.data?.status === 'success') {
      message.success('背景图片已移除')
      // 更新时间戳避免缓存
      backgroundTimestamp.value = Date.now()
      // 刷新用户信息
      await userStore.fetchUserProfile()
      // 重新获取页面用户信息
      await fetchUserInfo()
    } else {
      message.error((response.data?.message as string) || '移除失败')
    }
  } catch (error) {
    message.error('移除失败，请重试')
  }
}

// 获取用户信息
async function fetchUserInfo() {
  try {
    const response = await getExploreUsersByUsername({
      path: {
        username: route.params.username.toString(),
      }
    })
    
    if (response.data?.status === 'error') {
      router.back()
      return message.error(response.data?.message)
    }

    user.value = response.data?.data
    getData()
  } catch (error) {
    console.error('Error fetching user info:', error)
    message.error('获取用户信息失败')
  }
}

// 生命周期
onMounted(() => {
  fetchUserInfo()
})
</script>


<template>
  <Layout
    :toggle-header="false"
    :show-footer="true"
    :header-title="$t('Square')"
    :on-scroll="onScroll"
  >
    <Content>
      <div 
        class="relative flex w-full justify-center mb-4 xl:px-60 overflow-hidden py-10"
        :class="[
          user.background_url ? 'text-white' : '',
        ]"
        :style="user.background_url ? {
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(${user.background_url}?t=${backgroundTimestamp})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        } : {}"
      >
        <!-- 背景图片控制按钮 (仅当前用户可见) -->
        <div v-if="isCurrentUser" class="absolute top-4 right-4 z-10">
          <!-- 没有背景图片时显示设置背景按钮 -->
          <NUpload
            v-if="!user.background_url"
            :show-file-list="false"
            accept="image/*"
            :max="1"
            :custom-request="handleBackgroundUpload"
          >
            <NButton 
              quaternary 
              size="small"
              class="bg-black/20 text-gray-700 hover:bg-black/30 hover:text-gray-800 border border-gray-300"
            >
              <template #icon>
                <NIcon :component="ImageOutlineIcon" />
              </template>
              设置背景
            </NButton>
          </NUpload>
          
          <!-- 有背景图片时显示移除背景按钮 -->
          <NButton 
            v-else
            quaternary 
            size="small"
            class="bg-black/20 text-white hover:bg-black/40 hover:text-white border border-white/30"
            @click="removeBackground"
          >
            <template #icon>
              <NIcon :component="TrashOutlineIcon" />
            </template>
            移除背景
          </NButton>
        </div>

        <UserInfo :user="user" :show-background-controls="false" />
      </div>

      <div class="w-full px-2">
        <NTabs type="line" animated v-model:value="tab">
          <NTab name="photo">
            <div class="flex items-center space-x-2 text-md">
              <NIcon :size="20" :component="ImageOutlineIcon"/>
              <span>{{ $t('Photo') }} {{ user.photo_count > 999 ? '999+' : user.photo_count }}</span>
            </div>
          </NTab>
          <NTab name="album">
            <div class="flex items-center space-x-2 text-md">
              <NIcon :size="20" :component="AlbumsOutlineIcon"/>
              <span>{{ $t('Album') }} {{ user.album_count > 999 ? '999+' : user.album_count }}</span>
            </div>
          </NTab>
        </NTabs>
      </div>

      <div class="my-4">
        <div v-if="tab === 'photo'" class="px-2">
          <WaterfallLayout
            :items="data.map((photo: any) => ({ ...photo, id: photo.id }))"
            :column-width="200"
            :gap="6"
          >
            <template #default="{ item }">
              <ExploreImage :photo="item" :photos="data" />
            </template>
          </WaterfallLayout>
        </div>

        <div v-if="tab === 'album'" class="px-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-8">
            <ExploreAlbum :album="album" v-for="album in data" />
          </div>
        </div>
      </div>
    </Content>
  </Layout>
</template>