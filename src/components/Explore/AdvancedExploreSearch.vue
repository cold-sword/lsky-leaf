<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { NInput, NSelect, NButton, NIcon, NSpace, NCheckbox, NCard, NCollapse, NCollapseItem, useMessage } from 'naive-ui'
import { SearchOutline as SearchOutlineIcon, FunnelOutline as FilterIcon, CloseOutline as CloseIcon } from '@vicons/ionicons5'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { getExplorePhotosPopularTags } from '@/api'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const message = useMessage()

// 搜索参数
const searchParams = ref({
  q: '',
  order: 'newest',
  tags: '',
  has_tags: false
})

// 排序选项
const orderOptions = [
  { label: t('Latest'), value: 'newest' },
  { label: t('Oldest'), value: 'oldest' },
  { label: t('Most Liked'), value: 'most_liked' },
  { label: t('Least Liked'), value: 'least_liked' }
]

// 显示高级筛选
const showAdvanced = ref(false)

// 热门标签
const popularTags = ref<Array<{ id: number; name: string }>>([])

// 从路由参数初始化搜索参数
function initFromRoute() {
  searchParams.value.q = (route.query.q as string) || ''
  searchParams.value.order = (route.query.order as string) || 'newest'
  searchParams.value.tags = (route.query.tags as string) || ''
  searchParams.value.has_tags = route.query.has_tags === '1'
}

// 构建查询字符串
const queryString = computed(() => {
  const params = new URLSearchParams()
  if (searchParams.value.q) params.set('q', searchParams.value.q)
  if (searchParams.value.order && searchParams.value.order !== 'newest') {
    params.set('order', searchParams.value.order)
  }
  if (searchParams.value.tags) params.set('tags', searchParams.value.tags)
  if (searchParams.value.has_tags) params.set('has_tags', '1')
  return params.toString()
})

// 检查是否有活动的筛选条件
const hasActiveFilters = computed(() => {
  return searchParams.value.order !== 'newest' || 
         searchParams.value.tags || 
         searchParams.value.has_tags
})

// 搜索方法
function handleSearch() {
  const query = queryString.value
  router.push(`/explore${query ? '?' + query : ''}`)
}

// 清除筛选条件
function clearFilters() {
  searchParams.value.order = 'newest'
  searchParams.value.tags = ''
  searchParams.value.has_tags = false
  handleSearch()
}

// 添加标签到搜索
function addTag(tag: string) {
  const currentTags = searchParams.value.tags.split(',').filter(t => t.trim())
  if (!currentTags.includes(tag)) {
    currentTags.push(tag)
    searchParams.value.tags = currentTags.join(',')
  }
}

// 从搜索中移除标签
function removeTag(tag: string) {
  const currentTags = searchParams.value.tags.split(',').filter(t => t.trim() && t !== tag)
  searchParams.value.tags = currentTags.join(',')
}

// 获取当前选中的标签列表
const selectedTags = computed(() => {
  return searchParams.value.tags.split(',').filter(t => t.trim())
})

// 获取热门标签
async function fetchPopularTags() {
  try {
    const response = await getExplorePhotosPopularTags({
      query: { limit: 8 }
    })
    if (response.data?.status === 'success') {
      popularTags.value = response.data.data || []
    }
  } catch (error) {
    console.error('Failed to fetch popular tags:', error)
    // 如果获取失败，使用默认标签
    popularTags.value = [
      { id: 1, name: '风景' },
      { id: 2, name: '人像' },
      { id: 3, name: '动物' },
      { id: 4, name: '建筑' },
      { id: 5, name: '美食' },
      { id: 6, name: '旅行' },
      { id: 7, name: '艺术' },
      { id: 8, name: '自然' }
    ]
  }
}

// 初始化
initFromRoute()

// 组件挂载时获取热门标签
onMounted(() => {
  fetchPopularTags()
})

// 监听路由变化
watch(() => route.query, () => {
  initFromRoute()
})

// 监听搜索参数变化，自动搜索（除了关键词）
watch(() => [searchParams.value.order, searchParams.value.tags, searchParams.value.has_tags], () => {
  handleSearch()
}, { deep: true })
</script>

<template>
  <div class="w-full">
    <div class="flex flex-col items-center space-y-4">
      <!-- 主搜索区域 -->
      <div class="flex w-full max-w-4xl items-center gap-3">
        <div class="flex-1">
          <NInput
            v-model:value="searchParams.q"
            round
            size="large"
            :placeholder="$t('Enter keywords and press Enter to search...')"
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <NIcon :component="SearchOutlineIcon" />
            </template>
          </NInput>
        </div>

        <NButton
          size="large"
          :type="showAdvanced ? 'primary' : 'default'"
          round
          @click="showAdvanced = !showAdvanced"
        >
          <template #icon>
            <NIcon :component="FilterIcon" />
          </template>
          {{ $t('Filter') }}
        </NButton>
      </div>

      <!-- 活动筛选条件显示 -->
      <div v-if="hasActiveFilters" class="flex flex-wrap items-center gap-2 text-sm">
        <span class="text-gray-500">{{ $t('Active filters') }}:</span>
        
        <span v-if="searchParams.order !== 'newest'" class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
          {{ orderOptions.find(o => o.value === searchParams.order)?.label }}
        </span>
        
        <span v-for="tag in selectedTags" :key="tag" class="bg-green-100 text-green-800 px-2 py-1 rounded-full flex items-center gap-1">
          {{ tag }}
          <NButton text size="tiny" @click="removeTag(tag)">
            <NIcon :component="CloseIcon" />
          </NButton>
        </span>
        
        <span v-if="searchParams.has_tags" class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full">
          {{ $t('Has tags only') }}
        </span>

        <NButton text size="small" @click="clearFilters" class="text-gray-500">
          {{ $t('Clear all') }}
        </NButton>
      </div>

      <!-- 高级搜索面板 -->
      <div v-if="showAdvanced" class="w-full max-w-4xl">
        <NCard>
          <div class="space-y-4">
            <!-- 排序方式 -->
            <div>
              <label class="block text-sm font-medium mb-2">{{ $t('Sort by') }}</label>
              <NSelect
                v-model:value="searchParams.order"
                :options="orderOptions"
                class="w-full"
              />
            </div>

            <!-- 标签筛选 -->
            <div>
              <label class="block text-sm font-medium mb-2">{{ $t('Tags') }}</label>
              <NInput
                v-model:value="searchParams.tags"
                :placeholder="$t('Enter tags separated by commas')"
                class="mb-2"
              />
              
              <!-- 常用标签快捷选择 -->
              <div class="space-y-2">
                <div class="text-sm text-gray-500">{{ $t('Popular tags') }}:</div>
                <div class="flex flex-wrap gap-2">
                  <NButton
                    v-for="tag in popularTags"
                    :key="tag.id"
                    size="small"
                    :type="selectedTags.includes(tag.name) ? 'primary' : 'default'"
                    round
                    @click="selectedTags.includes(tag.name) ? removeTag(tag.name) : addTag(tag.name)"
                  >
                    {{ tag.name }}
                  </NButton>
                </div>
              </div>
            </div>

            <!-- 其他选项 -->
            <div class="space-y-2">
              <NCheckbox v-model:checked="searchParams.has_tags">
                {{ $t('Show only photos with tags') }}
              </NCheckbox>
            </div>
          </div>
        </NCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.search-container {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
</style>