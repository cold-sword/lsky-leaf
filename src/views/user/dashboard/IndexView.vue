<script setup lang="ts">
import Content from "@/components/Content.vue";
import {
  NButton,
  NCard,
  NEllipsis,
  useDialog,
  useMessage,
  useModal,
  NAlert,
  NModal,
  NRadioGroup,
  NRadio,
  NInput,
  NSpin,
  NInputGroup,
  NDivider,
  NSelect
} from "naive-ui"
import {onMounted, ref, reactive, h, watch} from "vue";
import {
  deleteUserCapacitiesById,
  deleteUserGroupsById,
  getNotices,
  getNoticesById,
  type GetNoticesResponse, getUserCapacities,
  type GetUserCapacitiesResponse, getUserGroups,
  type GetUserGroupsResponse,
  getPlans,
  getPlansById
} from "@/api";
import { client } from "@/api/client.gen";
import {FontAwesomeIcon} from "@fortawesome/vue-fontawesome";
import {useUserStore} from "@/stores/user";
import number from "../../../utils/number";
import {useConfigStore} from "@/stores/config";
import Layout from "@/components/Layout.vue";
import {useDayjs} from "@/hooks/useDayjs";
import dayjs from "@/utils/dayjs";
import {useI18n} from "vue-i18n";
import { marked } from "marked";
import PaymentSelector from "@/components/Order/PaymentSelector.vue";
import {usePayment} from "@/hooks/usePayment";
import {useRouter} from "vue-router";
import {useLocaleStore} from "@/stores/locale";

const modal = useModal()
const dialog = useDialog()
const message = useMessage()
const router = useRouter()
const userStore = useUserStore()
const configStore = useConfigStore()
const localeStore = useLocaleStore()
const { t } = useI18n()
const { handlePayment, validatePayment } = usePayment()
const expandedGroups = reactive<Record<number, boolean>>({})
const expandedCapacities = reactive<Record<number, boolean>>({})
const availableStorage = Math.max((userStore.profile?.total_storage || 0) - (userStore.profile?.used_storage || 0), 0)
const notices = ref<GetNoticesResponse['data']['data']>([])
const userGroups = ref<GetUserGroupsResponse['data']['data']>([])
const userCapacities = ref<GetUserCapacitiesResponse['data']['data']>([])

const canRenew = (item: any) => {
  return item.from === 'subscribe'
    && item.expired_at
    && item.order?.plan_id
    && renewablePlans.value.some((p: any) => p.id === item.order?.plan_id)
    && !(item.started_at && new Date(item.started_at) > new Date())
}

// Renewal state
const renewModalVisible = ref(false)
const renewablePlans = ref<any[]>([])
const selectedPlanId = ref<number | null>(null)
const renewPrices = ref<any[]>([])
const selectedPriceId = ref<number | null>(null)
const renewCouponCode = ref('')
const renewAmount = ref(0)
const renewDeductAmount = ref(0)
const renewLoading = ref(false)
const renewPreviewLoading = ref(false)
const renewPlanName = ref('')
const selectedPayment = ref('')

const viewNotice = async (id: number) => {
  const result = await getNoticesById({
    path: {id}
  })

  if (! result.data?.status) {
    return message.error(result.data!.message)
  }

  modal.create({
    title: result.data?.data.title,
    preset: 'card',
    class: 'container m-4 md:mx-auto md:my-10 max-w-screen-md',
    content: () => [
      h('article', {
        class: 'prose dark:prose-invert max-w-none overflow-x-auto',
        innerHTML: marked.parse(result.data?.data.content),
      }),
      h('p', {class: 'mt-6 text-right'}, useDayjs(result.data?.data.created_at).fromNow())
    ],
  })
}

/**
 * 计算到期时间
 * @param date
 */
const calcExpiredDate = (date: string) => {
  const now = useDayjs(); // 当前时间（响应式）
  const expirationDate = useDayjs(date); // 到期时间（响应式）

  const diffMilliseconds = expirationDate.diff(now); // 计算时间差（毫秒）

  if (diffMilliseconds <= 0) {
    return '已过期';
  }

  const diffDuration = dayjs.duration(diffMilliseconds);

  return `${Math.floor(diffDuration.asDays())} 天 ${diffDuration.hours()} 小时 ${diffDuration.minutes()} 分钟 ${diffDuration.seconds()} 秒`;
}

const delGroup = (id: number) => {
  const d = dialog.warning({
    title: t('Delete Purchased Role Groups'),
    content: t('Warning: This action cannot be undone!'),
    positiveText: t('Confirm'),
    negativeText: t('Cancel'),
    onPositiveClick: () => {
      d.loading = true
      return new Promise((resolve) => {
        deleteUserGroupsById({
          path: {id},
        }).then(() => {
          getUserGroups().then(response => {
            userGroups.value = response.data?.data.data || []
            resolve(1)
          })
        })
      })
    }
  })
}

const delCapacity = (id: number) => {
  const d = dialog.warning({
    title: t('Delete Purchased Storage'),
    content: t('Warning: This action cannot be undone!'),
    positiveText: t('Confirm'),
    negativeText: t('Cancel'),
    onPositiveClick: () => {
      d.loading = true
      return new Promise((resolve) => {
        deleteUserCapacitiesById({
          path: {id},
        }).then(() => {
          getUserCapacities().then(response => {
            userCapacities.value = response.data?.data.data || []
            resolve(1)
          })
        })
      })
    }
  })
}

// Load renewable plans
const loadRenewablePlans = async () => {
  try {
    const response = await getPlans({
      query: { page: 1, per_page: 999 }
    })
    const plans = response.data?.data.data || []
    renewablePlans.value = plans.filter((p: any) => p.is_renewable)
    // Auto-select if only one plan
    if (renewablePlans.value.length === 1) {
      await onPlanSelected(renewablePlans.value[0].id)
    }
  } catch (e) {
    console.error('Failed to load renewable plans', e)
  }
}

// Open renew modal, optionally locked to a specific plan
const openRenewModal = async (planId?: number) => {
  renewModalVisible.value = true
  selectedPriceId.value = null
  renewCouponCode.value = ''
  renewAmount.value = 0
  renewDeductAmount.value = 0
  selectedPayment.value = ''

  if (planId) {
    await onPlanSelected(planId)
  } else if (renewablePlans.value.length > 1) {
    selectedPlanId.value = null
    renewPrices.value = []
    renewPlanName.value = ''
  } else if (renewablePlans.value.length === 1) {
    await onPlanSelected(renewablePlans.value[0].id)
  }
}

// When plan is selected, load its prices
const onPlanSelected = async (planId: number) => {
  selectedPlanId.value = planId
  selectedPriceId.value = null
  renewAmount.value = 0
  renewDeductAmount.value = 0

  try {
    const response = await getPlansById({
      path: { id: planId }
    })
    if (response.data?.status) {
      renewPrices.value = response.data.data.prices || []
      renewPlanName.value = response.data.data.name || ''
      if (renewPrices.value.length > 0) {
        selectedPriceId.value = renewPrices.value[0].id
      }
    }
  } catch (e) {
    console.error('Failed to load plan details', e)
  }
}

// Preview renewal price
const previewRenew = async () => {
  if (!selectedPriceId.value) return
  renewPreviewLoading.value = true
  try {
    const response = await client.instance.post('/v2/user/orders/renew/preview', {
      price_id: selectedPriceId.value,
      coupon_code: renewCouponCode.value || undefined
    })
    if (response.data?.status) {
      renewAmount.value = response.data.data.amount
      renewDeductAmount.value = response.data.data.deduct_amount
    } else {
      message.error(response.data?.message || '预览失败')
    }
  } catch (e: any) {
    message.error(e.response?.data?.message || '预览失败')
  } finally {
    renewPreviewLoading.value = false
  }
}

// Watch selectedPriceId to auto-preview
watch(selectedPriceId, () => {
  if (selectedPriceId.value) previewRenew()
})

// Submit renewal
const submitRenew = async () => {
  if (!selectedPriceId.value) {
    return message.warning('请选择续费时长')
  }

  if (!validatePayment(selectedPayment.value, renewAmount.value)) {
    return
  }

  renewLoading.value = true
  try {
    const response = await client.instance.post('/v2/user/orders/renew', {
      price_id: selectedPriceId.value,
      coupon_code: renewCouponCode.value || undefined
    })

    if (!response.data?.status) {
      message.error(response.data?.message || '续费失败')
      return
    }

    const tradeNo = response.data.data.trade_no
    const isPaid = response.data.data.is_paid

    if (isPaid) {
      message.success('续费成功')
      renewModalVisible.value = false
      fetchDashboardData()
      return
    }

    // Need payment
    renewModalVisible.value = false
    await handlePayment(selectedPayment.value, tradeNo)
  } catch (e: any) {
    message.error(e.response?.data?.message || '续费失败')
  } finally {
    renewLoading.value = false
  }
}

onMounted(() => {
  fetchDashboardData()
})

// 添加对用户资料变化的监听
watch(() => userStore.profile, () => {
  // 当用户资料更新时，刷新容量和存储数据
  getUserCapacities({
    query: {
      page: 1,
      per_page: 99
    }
  }).then(response => {
    userCapacities.value = response.data?.data.data || []
  })
}, { deep: true })

// 抽取数据获取逻辑到独立函数
function fetchDashboardData() {
  loadRenewablePlans()

  getNotices({
    query: {
      page: 1,
      per_page: 999
    }
  }).then(response => {
    notices.value = (response.data?.data.data || [])
  })

  getUserGroups({
    query: {
      page: 1,
      per_page: 99
    }
  }).then(response => {
    userGroups.value = response.data?.data.data || []
  })

  getUserCapacities({
    query: {
      page: 1,
      per_page: 99
    }
  }).then(response => {
    userCapacities.value = response.data?.data.data || []
  })
}
</script>

<template>
  <Layout
    :header-title="$t('Dashboard')"
    :toggle-header="false"
    :show-footer="false"
  >
    <Content class="mx-auto p-4 md:p-10 space-y-10">
      <NCard title="站内公告" v-if="notices.length > 0">
        <div
          v-for="notice in notices"
          class="flex justify-between py-1 px-2 w-full transition-all rounded-lg hover:bg-white/70 dark:hover:bg-white/[.07] cursor-pointer"
          @click="viewNotice(notice.id || 0)"
        >
          <NEllipsis>{{ notice.title }}</NEllipsis>
          <span class="text-gray-400 flex shrink-0 ml-2">{{ useDayjs(notice.created_at).fromNow() }}</span>
        </div>
      </NCard>

      <div class="space-y-6 md:space-y-0 md:grid md:grid-cols-2 xl:grid-cols-4 md:gap-x-4 xl:gap-x-8 md:gap-y-4 xl:gap-y-8">
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-images" class="text-leaf-500 text-5xl" />
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Number of Photos') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.format(userStore.profile?.photo_count || 0) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-hdd" class="text-teal-500 text-5xl"/>
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Available Storage') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.fileSize(availableStorage * 1024) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-hdd" class="text-leaf-600 text-5xl" />
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Used Storage') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.fileSize((userStore.profile?.used_storage || 0) * 1024) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-hdd" class="text-emerald-500 text-5xl"/>
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Total Storage') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.fileSize((userStore.profile?.total_storage || 0) * 1024) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-folder" class="text-lime-600 text-5xl" />
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Album Count') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.format(userStore.profile?.album_count || 0) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-share-alt" class="text-teal-600 text-5xl" />
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Share Count') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.format(userStore.profile?.share_count || 0) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-receipt" class="text-leaf-700 text-5xl" />
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Order Count') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.format(userStore.profile?.order_count || 0) }}</p>
          </div>
        </NCard>
        <NCard content-class="flex space-x-4">
          <FontAwesomeIcon icon="fas fa-life-ring" class="text-emerald-600 text-5xl" />
          <div class="flex flex-col">
            <p class="text-gray-700 text-sm dark:text-gray-400">{{ $t('Ticket Count') }}</p>
            <p class="text-gray-800 font-semibold text-xl dark:text-gray-200">{{ number.format(userStore.profile?.ticket_count || 0) }}</p>
          </div>
        </NCard>
      </div>

      <NCard :title="$t('Owned Role Groups')" content-class="space-y-2" v-if="userGroups.length > 0">
        <div class="relative flex flex-col p-4 bg-white/50 ring-1 ring-white/60 dark:bg-white/[.04] dark:ring-white/[.06] hover:bg-white/80 dark:hover:bg-white/[.07] rounded-md" v-for="userGroup in userGroups" :key="userGroup.id">
          <div class="flex justify-between">
            <div class="space-y-2">
              <h2 class="text-xl text-gray-900 dark:text-gray-100">{{ userGroup.group?.name }}</h2>
              <div class="text-sm text-gray-800 dark:text-gray-100 prose prose-sm dark:prose-invert max-w-none" v-if="userGroup.group?.intro" v-html="marked.parse(userGroup.group?.intro)"></div>
              <p class="text-xs text-gray-600 dark:text-gray-200" v-if="userGroup.from === 'subscribe'">
                <span v-if="(userGroup as any).started_at && new Date((userGroup as any).started_at) > new Date()" class="text-orange-500">{{ $t('Queued, effective from {date}', {date: useDayjs((userGroup as any).started_at).format('LLL')}) }}</span>
                <span v-else>{{ $t('Purchased on {date}', {date: useDayjs(userGroup.created_at).format('LLL')}) }}</span>
                <span v-if="userGroup.expired_at">, {{ $t('Expires on {expired_at}, {day} remaining', {
                  expired_at: useDayjs(userGroup.expired_at).format('LLL'),
                  day: calcExpiredDate(userGroup.expired_at)
                }) }}。</span>
              </p>
              <p class="text-xs text-gray-600 dark:text-gray-200" v-else>{{ $t('This role group is gifted by the system') }}</p>
            </div>
            <div class="flex space-x-2 shrink-0" v-if="userGroup.from !== 'system'">
              <NButton
                v-if="userGroup.order?.snapshot"
                size="small"
                strong
                secondary
                @click="expandedGroups[userGroup.id] = !expandedGroups[userGroup.id]"
              >
                <template #icon>
                  <FontAwesomeIcon :icon="expandedGroups[userGroup.id] ? 'fas fa-chevron-up' : 'fas fa-chevron-down'" />
                </template>
                {{ $t('Privileges') }}
              </NButton>
              <NButton
                v-if="canRenew(userGroup)"
                type="primary"
                size="small"
                strong
                secondary
                @click="openRenewModal((userGroup.order as any)?.plan_id)"
              >
                续费
              </NButton>
              <NButton
                type="error"
                size="small"
                strong
                secondary
                @click="delGroup(userGroup.id || 0)"
              >
                {{ $t('Delete') }}
              </NButton>
            </div>
          </div>
          <!-- 展开的权益信息 -->
          <div v-if="expandedGroups[userGroup.id] && userGroup.order?.snapshot" class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-3">
            <div v-if="userGroup.order.snapshot.features?.length" class="space-y-1">
              <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ $t('Privileges') }}</p>
              <div class="flex flex-wrap gap-2">
                <span v-for="(feature, idx) in userGroup.order.snapshot.features" :key="idx" class="inline-flex items-center text-sm text-gray-700 dark:text-gray-300">
                  <FontAwesomeIcon icon="fas fa-check-circle" class="text-leaf-600 mr-1 text-xs" />
                  {{ feature }}
                </span>
              </div>
            </div>
            <div v-if="userGroup.order.snapshot.group?.group?.options" class="space-y-1">
              <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ $t('Current Role Group Information') }}</p>
              <div class="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-sm">
                <div><span class="text-gray-500 dark:text-gray-400">{{ $t('Maximum File Size') }}：</span>{{ number.fileSize(userGroup.order.snapshot.group.group.options.max_upload_size * 1024) }}</div>
                <div><span class="text-gray-500 dark:text-gray-400">{{ $t('Concurrent Uploads') }}：</span>{{ $t('{count} Pictures', {count: number.format(userGroup.order.snapshot.group.group.options.limit_concurrent_upload)}) }}</div>
                <div><span class="text-gray-500 dark:text-gray-400">{{ $t('Daily Upload Limit') }}：</span>{{ $t('{count} Pictures', {count: number.format(userGroup.order.snapshot.group.group.options.limit_per_day)}) }}</div>
                <div><span class="text-gray-500 dark:text-gray-400">{{ $t('Monthly Upload Limit') }}：</span>{{ $t('{count} Pictures', {count: number.format(userGroup.order.snapshot.group.group.options.limit_per_month)}) }}</div>
              </div>
            </div>
            <div v-if="userGroup.order.snapshot.capacity" class="space-y-1">
              <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ $t('Owned Storage') }}</p>
              <p class="text-sm">{{ number.fileSize(Number(userGroup.order.snapshot.capacity.capacity || 0) * 1024) }}</p>
            </div>
          </div>
        </div>
      </NCard>

      <NCard :title="$t('Owned Storage')" content-class="space-y-2" v-if="userCapacities.length > 0">
        <div class="relative flex flex-col p-4 bg-white/50 ring-1 ring-white/60 dark:bg-white/[.04] dark:ring-white/[.06] hover:bg-white/80 dark:hover:bg-white/[.07] rounded-md" v-for="userCapacity in userCapacities" :key="userCapacity.id">
          <div class="flex justify-between">
            <div class="space-y-2">
              <h2 class="text-xl text-gray-900 dark:text-gray-100">{{ number.fileSize((userCapacity.capacity || 0) * 1024) }}</h2>
              <p class="text-xs text-gray-600 dark:text-gray-200" v-if="userCapacity.from === 'subscribe'">
                <span v-if="(userCapacity as any).started_at && new Date((userCapacity as any).started_at) > new Date()" class="text-orange-500">{{ $t('Queued, effective from {date}', {date: useDayjs((userCapacity as any).started_at).format('LLL')}) }}</span>
                <span v-else>{{ $t('Purchased on {date}', {date: useDayjs(userCapacity.created_at).format('LLL')}) }}</span>
                <span v-if="userCapacity.expired_at">, {{ $t('Expires on {expired_at}, {day} remaining', {
                  expired_at: useDayjs(userCapacity.expired_at).format('LLL'),
                  day: calcExpiredDate(userCapacity.expired_at)
                }) }}。</span>
              </p>
              <p class="text-xs text-gray-600 dark:text-gray-200" v-else>{{ $t('This storage is gifted by the system') }}</p>
            </div>
            <div class="flex space-x-2 shrink-0" v-if="userCapacity.from !== 'system'">
              <NButton
                v-if="userCapacity.order?.snapshot"
                size="small"
                strong
                secondary
                @click="expandedCapacities[userCapacity.id!] = !expandedCapacities[userCapacity.id!]"
              >
                <template #icon>
                  <FontAwesomeIcon :icon="expandedCapacities[userCapacity.id!] ? 'fas fa-chevron-up' : 'fas fa-chevron-down'" />
                </template>
                {{ $t('Privileges') }}
              </NButton>
              <NButton
                v-if="canRenew(userCapacity)"
                type="primary"
                size="small"
                strong
                secondary
                @click="openRenewModal((userCapacity.order as any)?.plan_id)"
              >
                续费
              </NButton>
              <NButton
                type="error"
                size="small"
                strong
                secondary
                @click="delCapacity(userCapacity.id || 0)"
              >
                {{ $t('Delete') }}
              </NButton>
            </div>
          </div>
          <!-- 展开的权益信息 -->
          <div v-if="expandedCapacities[userCapacity.id!] && userCapacity.order?.snapshot" class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-3">
            <div class="space-y-1">
              <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ $t('Package Snapshot') }}</p>
              <p class="text-sm text-gray-700 dark:text-gray-300">{{ userCapacity.order.snapshot.name }}</p>
            </div>
            <div v-if="userCapacity.order.snapshot.features?.length" class="space-y-1">
              <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ $t('Privileges') }}</p>
              <div class="flex flex-wrap gap-2">
                <span v-for="(feature, idx) in userCapacity.order.snapshot.features" :key="idx" class="inline-flex items-center text-sm text-gray-700 dark:text-gray-300">
                  <FontAwesomeIcon icon="fas fa-check-circle" class="text-leaf-600 mr-1 text-xs" />
                  {{ feature }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </NCard>

      <div class="flex md:mt-8 flex-col-reverse md:flex-row space-y-6 md:space-y-0 md:space-x-4">
        <div class="w-full mt-4 md:mt-0">
          <NCard :title="$t('Available Policies')" content-class="divide-y dark:divide-slate-700 divide-solid space-y-2" v-if="configStore.group?.storages">
            <div class="w-full p-4 bg-white/50 ring-1 ring-white/60 dark:bg-white/[.04] dark:ring-white/[.06] hover:bg-white/80 dark:hover:bg-white/[.07] rounded-md" v-for="storage in configStore.group?.storages">
              <p class="dark:text-gray-400">{{ storage.name }}</p>
              <span class="text-gray-700 text-xs dark:text-gray-100">{{ storage.intro }}</span>
            </div>
          </NCard>
        </div>
        <div class="flex flex-col md:w-[70%] xl:w-[40%] space-y-8">
          <NCard :title="$t('My Information')" content-class="space-y-3">
            <div class="flex">
              <p class="basis-1/3 dark:text-gray-400">{{ $t('Full Name') }}</p>
              <p class="basis-2/3 truncate text-gray-800 dark:text-gray-100">{{ userStore.profile?.name }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/3 dark:text-gray-400">{{ $t('Email') }}</p>
              <p class="basis-2/3 truncate text-gray-800 dark:text-gray-100">{{ userStore.profile?.email }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/3 dark:text-gray-400">{{ $t('Registration Time') }}</p>
              <p class="basis-2/3 truncate text-gray-800 dark:text-gray-100">{{ useDayjs(userStore.profile?.created_at).format('LLL') }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/3 dark:text-gray-400">{{ $t('Login IP') }}</p>
              <p class="basis-2/3 truncate text-gray-800 dark:text-gray-100">{{ userStore.profile?.login_ip }}</p>
            </div>
          </NCard>
          
          <!-- 邮箱或手机验证提示 -->
          <NCard v-if="(configStore.configs?.app.user_email_verify && !userStore.profile?.email_verified_at) || 
                       (configStore.configs?.app.user_phone_verify && !userStore.profile?.phone_verified_at)">
            <div class="space-y-4">
              <NAlert type="warning" :show-icon="true" title="">
                <template #icon>
                  <FontAwesomeIcon icon="fas fa-exclamation-triangle" />
                </template>
                <div class="space-y-2">
                  <p class="font-medium" v-if="configStore.configs?.app.user_email_verify && !userStore.profile?.email_verified_at">
                    {{ $t('Your email has not been verified. Please verify your email to ensure account security.') }}
                  </p>
                  <p class="font-medium" v-if="configStore.configs?.app.user_phone_verify && !userStore.profile?.phone_verified_at">
                    {{ $t('Your phone number has not been verified. Please verify your phone number to ensure account security.') }}
                  </p>
                </div>
              </NAlert>
              
              <div class="flex flex-wrap gap-2">
                <NButton v-if="configStore.configs?.app.user_email_verify && !userStore.profile?.email_verified_at" 
                         type="primary" 
                         @click="$router.push('/user/profile?tab=email')">
                  {{ $t('Verify Email') }}
                </NButton>
                <NButton v-if="configStore.configs?.app.user_phone_verify && !userStore.profile?.phone_verified_at" 
                         type="primary" 
                         @click="$router.push('/user/profile?tab=phone')">
                  {{ $t('Verify Phone') }}
                </NButton>
              </div>
            </div>
          </NCard>
          
          <NCard :title="$t('Current Role Group Information')" content-class="space-y-3" v-if="configStore.group?.group">
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Group Name') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ configStore.group?.group.name }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Maximum File Size') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ number.fileSize(configStore.group?.group.options.max_upload_size * 1024) }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Concurrent Uploads') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ $t('{count} Pictures', {count: number.format(configStore.group?.group.options.limit_concurrent_upload)}) }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Uploads per Minute Limit') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ $t('{count} Pictures', {count: number.format(configStore.group?.group.options.limit_per_minute)}) }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Uploads per Hour Limit') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ $t('{count} Pictures', {count: number.format(configStore.group?.group.options.limit_per_hour)}) }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Daily Upload Limit') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ $t('{count} Pictures', {count: number.format(configStore.group?.group.options.limit_per_day)}) }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Weekly Upload Limit') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ $t('{count} Pictures', {count: number.format(configStore.group?.group.options.limit_per_week)}) }}</p>
            </div>
            <div class="flex">
              <p class="basis-1/2 dark:text-gray-400">{{ $t('Monthly Upload Limit') }}</p>
              <p class="basis-1/2 truncate text-gray-800 dark:text-gray-100">{{ $t('{count} Pictures', {count: number.format(configStore.group?.group.options.limit_per_month)}) }}</p>
            </div>
          </NCard>
        </div>
      </div>
      <NModal
        v-model:show="renewModalVisible"
        preset="card"
        title="续费套餐"
        class="container m-4 md:mx-auto md:my-10 max-w-screen-md"
      >
        <NSpin :show="renewPreviewLoading">
          <div class="space-y-6">
            <!-- Plan selection (only if multiple renewable plans and not locked to specific plan) -->
            <div v-if="renewablePlans.length > 1 && !renewPlanName">
              <p class="text-sm text-gray-600 dark:text-gray-400 mb-2">选择要续费的套餐</p>
              <NSelect
                v-model:value="selectedPlanId"
                :options="renewablePlans.map((p: any) => ({ label: p.name, value: p.id }))"
                placeholder="请选择套餐"
                @update:value="onPlanSelected"
              />
            </div>
            <div v-else-if="renewPlanName" class="text-sm text-gray-600 dark:text-gray-400">
              续费套餐：<span class="font-medium text-gray-800 dark:text-gray-200">{{ renewPlanName }}</span>
            </div>

            <!-- Price selection -->
            <div v-if="renewPrices.length > 0">
              <p class="text-sm text-gray-600 dark:text-gray-400 mb-2">选择续费时长</p>
              <NRadioGroup v-model:value="selectedPriceId" class="flex flex-wrap gap-3">
                <NRadio v-for="price in renewPrices" :key="price.id" :value="price.id">
                  {{ price.name }} - {{ number.currency(price.price, configStore.configs?.app.currency, localeStore.locale) }}
                </NRadio>
              </NRadioGroup>
            </div>

            <!-- Coupon -->
            <div v-if="selectedPriceId">
              <p class="text-sm text-gray-600 dark:text-gray-400 mb-2">优惠券（可选）</p>
              <NInputGroup>
                <NInput v-model:value="renewCouponCode" placeholder="输入优惠券代码" />
                <NButton @click="previewRenew" :disabled="!renewCouponCode">应用</NButton>
              </NInputGroup>
            </div>

            <!-- Price preview -->
            <div class="bg-white/50 ring-1 ring-white/60 dark:bg-white/[.04] dark:ring-white/[.06] rounded-xl p-4 space-y-3" v-if="selectedPriceId">
              <div v-if="renewDeductAmount > 0" class="flex justify-between text-green-600">
                <span>优惠券抵扣</span>
                <span>-{{ number.currency(renewDeductAmount, configStore.configs?.app.currency, localeStore.locale) }}</span>
              </div>
              <NDivider v-if="renewDeductAmount > 0" class="!my-2" />
              <div class="flex justify-between font-semibold text-lg">
                <span>应付金额</span>
                <span class="text-red-500">{{ number.currency(renewAmount, configStore.configs?.app.currency, localeStore.locale) }}</span>
              </div>
            </div>

            <!-- Payment method -->
            <div v-if="selectedPriceId && renewAmount > 0">
              <PaymentSelector v-model:value="selectedPayment" />
            </div>

            <!-- Submit -->
            <NButton
              type="primary"
              block
              size="large"
              :loading="renewLoading"
              :disabled="!selectedPriceId || (renewAmount > 0 && !selectedPayment)"
              @click="submitRenew"
            >
              确认续费
            </NButton>
          </div>
        </NSpin>
      </NModal>
    </Content>
  </Layout>
</template>