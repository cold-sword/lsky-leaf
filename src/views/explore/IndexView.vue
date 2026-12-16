<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue'
import { NEmpty, useMessage } from 'naive-ui'
import { useRoute, useRouter } from 'vue-router'
import { getExplorePhotos } from '@/api'
import { useConfigStore } from '@/stores/config'
import ExploreImage from '@/components/Explore/ExploreImage.vue'
import AdvancedExploreSearch from '@/components/Explore/AdvancedExploreSearch.vue'
import WaterfallLayout from '@/components/Common/WaterfallLayout.vue'
import Layout from '@/components/Layout.vue'
import Content from '@/components/Content.vue'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const configStore = useConfigStore()

// 检查广场功能是否启用
if (configStore.configs && !configStore.configs?.app?.enable_explore) {
  router.replace('/404')
}

// 状态管理
const photos = ref<any>([])
const searchParams = ref({
  q: '',
  order: 'newest',
  tags: '',
  has_tags: false
})
const page = ref(1)
const loading = ref(false)
const noMore = ref(false)

// 重置数据
function resetData() {
  photos.value = []
  page.value = 1
  loading.value = false
  noMore.value = false
}

// 获取数据
async function getData() {
  if (loading.value || noMore.value) {
    return
  }
  
  loading.value = true

  try {
    const queryParams: any = {
      page: page.value,
      per_page: 40
    }

    // 添加搜索参数
    if (searchParams.value.q) {
      queryParams.q = searchParams.value.q
    }
    if (searchParams.value.order && searchParams.value.order !== 'newest') {
      queryParams.order = searchParams.value.order
    }
    if (searchParams.value.tags) {
      queryParams.tags = searchParams.value.tags
    }
    if (searchParams.value.has_tags) {
      queryParams.has_tags = 1
    }

    const response = await getExplorePhotos({
      query: queryParams
    })

    if (response.data?.status === 'error') {
      message.error(response.data?.message)
      return
    }

    const newData = response.data?.data.data || []
    photos.value.push(...newData)
    
    // 只有成功加载数据后才递增页码
    if (newData.length > 0) {
      page.value++
    }
    
    noMore.value = response.data?.data.meta.last_page === response.data?.data.meta.current_page
  } catch (error) {
    console.error('Error loading explore photos:', error)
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


// 生命周期
onMounted(() => {
  initSearchParamsFromRoute()
  getData()
})

// 从路由初始化搜索参数
function initSearchParamsFromRoute() {
  searchParams.value.q = (route.query.q as string) || ''
  searchParams.value.order = (route.query.order as string) || 'newest'
  searchParams.value.tags = (route.query.tags as string) || ''
  searchParams.value.has_tags = route.query.has_tags === '1'
}

// 监听路由参数变化
watch(() => route.query, () => {
  resetData()
  initSearchParamsFromRoute()
  getData()
  window.scrollTo(0, 0)
}, { deep: true })

</script>


<template>
  <Layout
    :toggle-header="false"
    :show-footer="true"
    :header-title="$t('Square')"
    :on-scroll="onScroll"
  >
    <Content>
      <div class="w-full">
        <div class="container mx-auto p-4 sm:p-8">
          <AdvancedExploreSearch />
        </div>

        <div v-if="photos.length > 0" style="padding-left: 6px; padding-right: 6px;">
          <WaterfallLayout
            :items="photos.map((photo: any) => ({ ...photo, id: photo.id }))"
            :column-width="200"
            :gap="6"
            :loading="loading"
            :show-load-more="!noMore"
            @load-more="getData"
          >
            <template #default="{ item }">
              <ExploreImage :photo="item" :photos="photos" />
            </template>
          </WaterfallLayout>
        </div>

        <div class="flex justify-center mt-20 container mx-auto" v-else>
          <NEmpty :description="$t('No data available')" size="large" />
        </div>
      </div>
    </Content>
  </Layout>
</template>