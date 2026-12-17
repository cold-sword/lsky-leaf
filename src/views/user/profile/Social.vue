<script setup lang="ts">
import {
  NTable,
  NAlert,
  NButton,
  NPopconfirm,
  NEmpty,
  useMessage,
} from "naive-ui"
import {useConfigStore} from "@/stores/config";
import {
  deleteOauthByIdUnbind,
  getOauthBinds,
  type GetOauthBindsResponse,
  postOauthByIdBind
} from "@/api";
import {computed, onMounted, ref} from "vue";
import {useDayjs} from "@/hooks/useDayjs";
import {useI18n} from "vue-i18n";
import SocialiteIcon from "@/components/Auth/SocialiteIcon.vue";
import {useSocialiteLogin} from "@/composables/useSocialiteLogin";

const message = useMessage()
const configStore = useConfigStore()
const { t } = useI18n()
const socialites = ref<GetOauthBindsResponse['data']['data']>([])
const {openSocialiteUrl, readCallback} = useSocialiteLogin()

// 刷新已绑定列表
const refreshBinds = () => {
  getOauthBinds({
    query: {
      page: 1,
      per_page: 999
    }
  }).then(response => {
    socialites.value = response.data?.data.data || []
  })
}

// 解除绑定
const unbind = (id: number) => {
  deleteOauthByIdUnbind({
    path: {id: id.toString()},
  }).then(response => {
    if (response.data?.status === 'error') {
      return message.error(response.data?.message)
    }

    refreshBinds()
    message.success(t('Unbound successfully'))
  })
}

// 未绑定的第三方
const socials = computed(() => (configStore.configs?.app.socialites || []).filter((item: any) => {
  return socialites.value.map(socialite => socialite.driver.id).indexOf(item.id) === -1
}))

// 处理三方授权绑定回调，处理完成后再刷新已绑定列表
const bindFromCallback = async () => {
  const callback = await readCallback()
  if (!callback) {
    return
  }

  const response = await postOauthByIdBind({
    path: {
      id: callback.driverId,
    },
    body: {
      code: callback.code,
      state: callback.state,
    },
  })
  if (response.data?.status === 'success') {
    message.success(t('Bound successfully'))
  } else if (response.data?.message) {
    message.error(response.data.message)
  }
}

onMounted(() => {
  bindFromCallback().finally(refreshBinds)
})
</script>

<template>
  <div class="space-y-4">
    <NAlert :show-icon="false">{{ $t('Bind a third-party account to log in directly with it in the future.') }}</NAlert>

    <NTable :bordered="false">
      <thead>
      <tr>
        <th>{{ $t('Name') }}</th>
        <th>{{ $t('User Information') }}</th>
        <th>{{ $t('Binding Time') }}</th>
        <th></th>
      </tr>
      </thead>
      <tbody>
      <tr v-for="socialite in socialites">
        <td>{{ socialite.driver.name }}</td>
        <td>
          <div class="flex space-x-1 items-center">
            <img class="w-8 rounded-full" :src="socialite.avatar" v-if="socialite.avatar" alt="avatar">
            <span>{{ socialite.name || socialite.nickname }}</span>
          </div>
        </td>
        <td>{{ useDayjs(socialite.created_at).format('LLL') }}</td>
        <td>
          <NPopconfirm
            @positive-click="unbind(socialite.driver.id)"
          >
            {{ $t('Are you sure you want to unbind this account?') }}
            <template #trigger>
              <NButton
                type="primary"
                text
              >{{ $t('Unbind') }}</NButton>
            </template>
          </NPopconfirm>
        </td>
      </tr>
      </tbody>
    </NTable>

    <NEmpty v-if="socialites.length <= 0">{{ $t('No third-party accounts bound yet') }}</NEmpty>

    <div v-if="socials.length > 0">
      <p>{{ $t('You can also bind the following accounts:') }}</p>
      <div class="flex space-x-6 mt-2">
        <NButton
          text
          v-for="social in socials"
          @click="openSocialiteUrl(social, 'bind')"
        >
          <template #icon>
            <SocialiteIcon :provider="social.provider" :icon="social.icon"/>
          </template>
          {{ social.name }}
        </NButton>
      </div>
    </div>
  </div>
</template>