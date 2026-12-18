<script lang="ts" setup>
import {onMounted, ref} from "vue";
import type {Ref} from "vue";
import ExploreImage from "@/components/Explore/ExploreImage.vue";
import WaterfallLayout from "@/components/Common/WaterfallLayout.vue";
import {NCard, NIcon, NAvatar, NButton, NInputGroup, NInput, useMessage} from "naive-ui";
import {getSharesBySlug, getSharesBySlugPhotos} from "@/api";
import {useRoute, useRouter} from "vue-router";
import Content from "@/components/Content.vue";
import Layout from "@/components/Layout.vue";
import Report from "@/components/Explore/Report.vue";
import {AlertCircle, LockClosedOutline, ImagesOutline} from "@vicons/ionicons5";
import LeafMark from "@/components/Leaf/LeafMark.vue";
import {useLayoutStore} from "@/stores/layout";
import app from "@/utils/app";
import {useI18n} from "vue-i18n";

const route = useRoute()
const router = useRouter()
const message = useMessage()
const layoutStore = useLayoutStore()
const { t } = useI18n()

const password = ref<string>(String(route.query.p || ''))
const reportRef = ref<any>(null)
const share = ref<any>({})
const total = ref(0)
const photos: Ref<any[]> = ref([])
const q = ref('')
const page = ref(1)
const loading = ref(false)
const verification = ref(true)
const noMore = ref(false)
// 分享不存在或已失效（接口返回错误）
const missing = ref(false)

async function getShare() {
  const result = await getSharesBySlug({
    path: {
      slug: route.params.slug.toString(),
    },
    query: {
      password: password.value,
    }
  }).catch(() => null)

  if (!result || result.data?.status === 'error' || !result.data?.data) {
    missing.value = true
    return {}
  }

  if (! result.data.data.is_valid && password.value) {
    message.error(t('Incorrect password'))
  }

  return result.data.data
}

async function getData(query: any = {}) {
  if (loading.value || noMore.value) {
    return
  }
  
  loading.value = true

  try {
    if (share.value.is_valid) {
      const response = await getSharesBySlugPhotos({
        path: {
          slug: share.value.slug,
        },
        query: {
          ...{q: q.value, page: page.value, password: password.value, per_page: 20},
          ...query,
        },
      })

      if (response.data?.status === 'error') {
        message.error(response.data?.message)
        return
      }

      if (! response.data?.data.is_valid && password.value) {
        message.error(t('Incorrect password'))
      } else {
        const newData = response.data?.data.data || []
        photos.value.push(...newData)
        // 密码校验未通过时不返回分页信息
        total.value = response.data?.data.meta?.total || 0
        noMore.value = response.data?.data.meta?.last_page === response.data?.data.meta?.current_page
        
        if (newData.length > 0) {
          page.value++
        }
      }
    }
  } catch (error) {
    console.error('Error loading share photos:', error)
    if (!missing.value) message.error('加载失败，请重试')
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

function report() {
  reportRef.value?.open({
    path: {
      slug: route.params.slug.toString()
    }
  })
}

async function submit() {
  share.value = await getShare()
  await getData()

  if (share.value.is_valid) {
    await router.replace(`/shares/${route.params.slug}?p=${password.value}`)
  }
}

function toUser() {
  router.push(`/explore/@${share.value.user.username}`).then(() => layoutStore.setSidebarOpen(false))
}

onMounted(async () => {
  verification.value = true
  share.value = await getShare()
  verification.value = false
  await getData()
})
</script>


<template>
  <Report ref="reportRef" type="share" />

  <Layout
    :toggle-header="false"
    :show-footer="true"
    :header-title="$t('Share Details')"
    :on-scroll="onScroll"
  >
    <Content>
      <div class="container mx-auto p-4 sm:p-8 w-full" v-if="verification">
        <div class="mt-24 flex flex-col items-center justify-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <LeafMark class="share-wait text-[40px]"/>
          {{ $t('Verifying...') }}
        </div>
      </div>

      <div class="container mx-auto w-full p-4 sm:p-8" v-else-if="missing">
        <div class="leaf-card mx-auto mt-16 max-w-md px-6 py-10 text-center sm:px-10">
          <LeafMark class="text-[56px]"/>
          <p class="mt-4 text-lg font-semibold text-gray-800 dark:text-gray-100">分享不存在或已失效</p>
          <p class="mt-2 text-sm text-gray-500 dark:text-gray-400">链接可能输入有误，或分享者已取消、分享已过期。</p>
          <button type="button" class="leaf-btn-primary mt-6" @click="router.push('/')">{{ $t('Return to Homepage') }}</button>
        </div>
      </div>

      <div class="w-full" v-else-if="share.is_valid">
        <div class="container mx-auto p-4 sm:p-8">
          <div class="leaf-card mb-6 flex w-full flex-col p-5 sm:flex-row sm:justify-between sm:p-7">
            <div class="flex min-w-0 flex-col">
              <p class="mb-4 flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-gray-50"><LeafMark class="text-[28px]"/><span class="truncate">{{ share?.album?.name || share.content }}</span></p>
              <div class="flex items-center w-full">
                <NAvatar
                  class="shrink-0"
                  round
                  size="medium"
                  :src="app.getUserAvatar(share.user?.avatar_url || '')"
                />
                <div class="ml-2 flex w-full cursor-pointer flex-col overflow-hidden font-medium text-gray-700 transition-colors hover:text-leaf-600 dark:text-gray-200 dark:hover:text-leaf-300" @click="toUser">
                  {{ share.user?.name }}
                </div>
              </div>
              <p v-if="share?.album?.intro" class="mt-4 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{{ share?.album?.intro }}</p>
            </div>
            <div class="flex justify-end mt-2 sm:mt-0">
              <NButton secondary strong size="small" @click="report">{{ $t('Report') }}</NButton>
            </div>
          </div>

          <p class="leaf-eyebrow"><NIcon :component="ImagesOutline" :size="14"/>{{ $t('Total {count} photos', {count: total}) }}</p>
        </div>

        <div style="padding-left: 6px; padding-right: 6px;">
          <WaterfallLayout
            :items="photos.map((photo: any) => ({ ...photo, id: photo.id }))"
            :column-width="200"
            :gap="6"
          >
            <template #default="{ item }">
              <ExploreImage :show-user-info="false" :show-like="false" :show-report="false" :photo="item" :photos="photos" />
            </template>
          </WaterfallLayout>
        </div>
      </div>

      <div class="container mx-auto p-4 sm:p-8 w-full" v-else>
        <div class="flex flex-col justify-center items-center mt-20">
          <div class="w-full max-w-[400px]">
            <NCard size="small" class="share-lock">
              <div class="mb-4 flex flex-col items-center gap-2 pt-2 text-center">
                <span class="share-lock-icon"><NIcon :component="LockClosedOutline" :size="22" /></span>
                <p class="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                  <NIcon :component="AlertCircle" :size="15" />
                  <span>{{ $t('This content requires a password to access') }}</span>
                </p>
              </div>
              <NInputGroup>
                <NInput
                  type="password"
                  @keyup.enter="submit"
                  v-model:value="password"
                  :placeholder="$t('Please enter the access password')"
                  show-password-on="click"
                />
                <NButton type="primary" @click="submit">{{ $t('Open Share') }}</NButton>
              </NInputGroup>
            </NCard>
          </div>
        </div>
      </div>
    </Content>
  </Layout>
</template>

<style scoped>
.share-wait { animation: share-sway 1.6s ease-in-out infinite; }
@keyframes share-sway { 0%, 100% { transform: rotate(-10deg); } 50% { transform: rotate(10deg); } }
.share-lock-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(135deg, #41d383, #10994f);
  box-shadow: 0 10px 22px -12px rgba(16, 153, 79, .9);
}
@media (prefers-reduced-motion: reduce) { .share-wait { animation: none; } }
</style>
