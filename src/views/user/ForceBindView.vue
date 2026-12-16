<script setup lang="ts">
import {NCard, NAlert, NButton, useMessage} from "naive-ui"
import {ref, computed, onMounted} from "vue"
import {useUserStore} from "@/stores/user"
import {useConfigStore} from "@/stores/config"
import {useRouter} from "vue-router"
import EmailVerifyInput from "@/components/Form/EmailVerifyInput.vue"
import PhoneVerifyInput from "@/components/Form/PhoneVerifyInput.vue"
import {postUserBindEmail, postUserBindPhone} from "@/api"
import Layout from "@/components/Layout.vue"
import {useI18n} from "vue-i18n"

const userStore = useUserStore()
const configStore = useConfigStore()
const router = useRouter()
const message = useMessage()
const {t} = useI18n()

const emailLoading = ref(false)
const phoneLoading = ref(false)

const emailFormData = ref({
  email: '',
  code: '',
})

const phoneFormData = ref({
  country_code: 'cn',
  phone: '',
  code: '',
})

const needBindEmail = computed(() =>
  userStore.missingBindings.includes('email')
)

const needBindPhone = computed(() =>
  userStore.missingBindings.includes('phone')
)

const onBindEmail = async () => {
  emailLoading.value = true
  const response = await postUserBindEmail({
    body: emailFormData.value
  }).finally(() => emailLoading.value = false)

  if (response.data?.status === 'error') {
    return message.error(response.data?.message)
  }

  message.success(t('Email verified successfully'))
  await checkAndRedirect()
}

const onBindPhone = async () => {
  phoneLoading.value = true
  const response = await postUserBindPhone({
    body: phoneFormData.value
  }).finally(() => phoneLoading.value = false)

  if (response.data?.status === 'error') {
    return message.error(response.data?.message)
  }

  message.success(t('Phone verified successfully'))
  await checkAndRedirect()
}

const checkAndRedirect = async () => {
  await userStore.fetchUserProfile()
  userStore.computeMissingBindings()

  if (userStore.missingBindings.length === 0) {
    router.push('/user/dashboard')
  }
}

onMounted(() => {
  // 仅当配置已加载且确实没有需要绑定的项时才跳转
  if (configStore.configs?.app && userStore.missingBindings.length === 0) {
    router.push('/user/dashboard')
  }
})
</script>

<template>
  <Layout :header-title="$t('Bind Account')" :toggle-header="false" :show-footer="false">
    <div class="max-w-lg mx-auto p-4 md:p-10 space-y-6">
      <NAlert type="warning" :show-icon="true">
        {{ $t('You must complete the following binding(s) to continue using the system.') }}
      </NAlert>

      <!-- Email binding -->
      <NCard :title="$t('Bind Email')" v-if="needBindEmail">
        <form @submit.prevent="onBindEmail">
          <EmailVerifyInput
            event="bind"
            v-model:email="emailFormData.email"
            v-model:code="emailFormData.code"
            size="large"
          />
          <NButton
            type="primary"
            attr-type="submit"
            size="large"
            block
            :loading="emailLoading"
            class="mt-4"
          >{{ $t('Bind Email') }}</NButton>
        </form>
      </NCard>

      <!-- Phone binding -->
      <NCard :title="$t('Bind Phone')" v-if="needBindPhone">
        <form @submit.prevent="onBindPhone">
          <PhoneVerifyInput
            event="bind"
            v-model:country-code="phoneFormData.country_code"
            v-model:phone="phoneFormData.phone"
            v-model:code="phoneFormData.code"
            size="large"
          />
          <NButton
            type="primary"
            attr-type="submit"
            size="large"
            block
            :loading="phoneLoading"
            class="mt-4"
          >{{ $t('Bind Phone') }}</NButton>
        </form>
      </NCard>
    </div>
  </Layout>
</template>
