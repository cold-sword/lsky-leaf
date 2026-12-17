<script setup lang="ts">
import {
  NIcon,
  NForm,
  NFormItem,
  NTabs,
  NTab,
  NButton,
  NInput,
  NAlert,
  useMessage,
  NSpin, NInputGroup
} from "naive-ui"
import {
  LogInOutline as LogInOutlineIcon,
} from "@vicons/ionicons5"
import {onMounted, ref} from "vue";
import {
  postRegister,
  type PostRegisterData,
} from "@/api";
import {useRouter} from "vue-router";
import AuthFormCard from "@/components/Auth/AuthFormCard.vue";
import {useConfigStore} from "@/stores/config";
import {useUserStore} from "@/stores/user";
import {useLayoutStore} from "@/stores/layout";
import EmailVerifyInput from "@/components/Form/EmailVerifyInput.vue";
import PhoneVerifyInput from "@/components/Form/PhoneVerifyInput.vue";
import Layout from "@/components/Layout.vue";
import SocialiteIcon from "@/components/Auth/SocialiteIcon.vue";
import {useSocialiteLogin} from "@/composables/useSocialiteLogin";
import {useI18n} from "vue-i18n";

const layoutStore = useLayoutStore()
const configStore = useConfigStore()
const userStore = useUserStore()

const loading = ref(true)
const router = useRouter()
const message = useMessage()
const { t } = useI18n()
const {pendingToken, clearPendingToken, openSocialiteUrl, resolveAuthPage} = useSocialiteLogin()
const formRef = ref<HTMLFormElement | null>(null);
const formData = ref<Omit<Required<PostRegisterData>['body'], 'token'>>({
  email: '',
  phone: '',
  name: '',
  username: '',
  password: '',
  password_confirmation: '',
  code: '',
  country_code: 'cn',
})
const onSubmit = async () => {
  // 携带待绑定的三方账号 token，注册成功即完成绑定
  const result = await postRegister({body: {...formData.value, token: pendingToken.value || undefined}})
  if (result.data?.status === 'error') {
    return message.error(result.data?.message)
  }
  clearPendingToken()
  message.success(t('Registration successful. Please log in.'))
  await router.push('/login')
}

const tab = ref('email')
const toLogged = async (token: string) => {
  userStore.setToken(token)
  router.push('/user/dashboard').then(() => {
    layoutStore.setSidebarOpen(true)
  })
}
onMounted(() => {

  tab.value = (configStore.configs?.app.user_email_verify && configStore.configs?.app.enable_email_register) ? 'email' : 'phone'

  // 已登录时进入控制台，否则处理三方授权回调，账号已存在时直接登录
  resolveAuthPage().then(token => {
    if (token) {
      return toLogged(token).then(() => {
        message.success(t('Account exists. Logged in directly.'))
      })
    }
  }).finally(() => {
    loading.value = false
  })
})

</script>

<template>
  <Layout :header-title="$t('Register')">
    <div v-if="loading" class="w-full h-full flex items-center justify-center">
      <NSpin size="small" description="loading..."/>
    </div>
    <AuthFormCard v-else :title="$t('Register a {sitename} account', {sitename: configStore.configs?.site.title})">
      <NAlert type="info" class="mb-4" v-if="pendingToken">
        {{ $t('Register a new account and bind it. After binding, you can log in directly next time.') }}
        <NButton text type="primary" class="ml-1" @click="clearPendingToken">{{ $t('Cancel binding') }}</NButton>
      </NAlert>

      <NTabs
        type="segment"
        class="mb-4"
        v-model:value="tab"
        v-if="configStore.configs?.app.enable_registration && (configStore.configs?.app.user_email_verify && configStore.configs?.app.enable_email_register) && (configStore.configs?.app.user_phone_verify && configStore.configs?.app.enable_phone_register)"
      >
        <NTab name="email">
          {{ $t('Register with Email') }}
        </NTab>
        <NTab name="phone">
          {{ $t('Register with Mobile Number') }}
        </NTab>
      </NTabs>

      <NForm
        v-if="configStore.configs?.app.enable_registration && ((configStore.configs?.app.user_email_verify && configStore.configs?.app.enable_email_register) || (configStore.configs?.app.user_phone_verify && configStore.configs?.app.enable_phone_register))"
        ref="formRef"
        :model="formData"
        :show-require-mark="true"
        @submit.prevent="onSubmit"
      >
        <EmailVerifyInput
          v-if="'email' === tab"
          size="large"
          event="register"
          v-model:email="formData.email"
          v-model:code="formData.code"
          :require-verify="configStore.configs?.app.user_email_register_verify"
        />

        <PhoneVerifyInput
          v-if="'phone' === tab"
          size="large"
          event="register"
          v-model:phone="formData.phone"
          v-model:country-code="formData.country_code"
          v-model:code="formData.code"
          :require-verify="configStore.configs?.app.user_phone_register_verify"
        />

        <NFormItem :label="$t('Username')">
          <NInput
            v-model:value="formData.username"
            :input-props="{required: true}"
            :placeholder="$t('Please enter your username')"
            size="large"
          />
        </NFormItem>
        <NFormItem :label="$t('Name')">
          <NInput
            v-model:value="formData.name"
            :input-props="{required: true}"
            :placeholder="$t('Please enter your name')"
            size="large"
          />
        </NFormItem>
        <NFormItem :label="$t('Password')">
          <NInput
            v-model:value="formData.password"
            :placeholder="$t('Please enter your password')"
            type="password"
            show-password-on="mousedown"
            size="large"
            :input-props="{required: true}"
          />
        </NFormItem>
        <NFormItem :label="$t('Confirm Password')" :show-feedback="false">
          <NInput
            v-model:value="formData.password_confirmation"
            :placeholder="$t('Please confirm your password')"
            type="password"
            show-password-on="mousedown"
            size="large"
            :input-props="{required: true}"
          />
        </NFormItem>
        <NFormItem>
          <NButton
            type="primary"
            attr-type="submit"
            size="large"
            strong
            block
          >
            <template #icon>
              <NIcon :component="LogInOutlineIcon"/>
            </template>
            {{ $t('Register') }}
          </NButton>
        </NFormItem>

        <div class="flex justify-between">
          <div></div>
          <p>
            {{ $t('Already have an account?') }}
            <NButton text type="info" @click="router.push('/login')">{{ $t('Go to Login') }}</NButton>
          </p>
        </div>

        <div class="mt-8 mb-4" v-if="! pendingToken && (configStore.configs?.app.socialites || []).length > 0">
          <div class="flex flex-row justify-center relative">
            <div class="absolute top-[10px] h-[1px] bg-gray-200 dark:bg-gray-500 w-[80%] z-[1]"></div>
            <p class="relative z-[2] text-sm px-4 bg-white dark:bg-[var(--n-color)] text-gray-500">{{ $t('Register with Other Methods') }}</p>
          </div>

          <div class="flex justify-center space-x-6 mt-4">
            <NButton
              text
              v-for="socialite in configStore.configs?.app.socialites"
              @click="openSocialiteUrl(socialite)"
            >
              <template #icon>
                <SocialiteIcon :provider="socialite.provider" :icon="socialite.icon"/>
              </template>
              {{ socialite.name }}
            </NButton>
          </div>
        </div>
      </NForm>

      <div class="text-center" v-else>
        {{ $t('The system has closed the registration') }}
      </div>

    </AuthFormCard>
  </Layout>
</template>
