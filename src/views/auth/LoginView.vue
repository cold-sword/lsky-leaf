<script setup lang="ts">
import {
  NIcon,
  NForm,
  NFormItem,
  NCheckbox,
  NTabs,
  NTab,
  NButton,
  NInput,
  NInputGroup,
  NSelect,
  NTooltip,
  NSpin,
  NAlert,
  useMessage
} from "naive-ui"
import {
  LogInOutline as LogInOutlineIcon,
} from "@vicons/ionicons5"
import {computed, onMounted, ref} from "vue";
import {
  postLogin,
  type PostLoginData,
} from "@/api";
import {useRouter} from "vue-router";
import AuthFormCard from "@/components/Auth/AuthFormCard.vue";
import {useConfigStore} from "@/stores/config";
import type {SelectMixedOption, SelectOption} from "naive-ui/es/select/src/interface";
import {useUserStore} from "@/stores/user";
import Layout from "@/components/Layout.vue";
import SocialiteIcon from "@/components/Auth/SocialiteIcon.vue";
import {useSocialiteLogin} from "@/composables/useSocialiteLogin";

const configStore = useConfigStore()
const userStore = useUserStore()

const countryCodes = configStore.getSelectOptionCountryCodes() as SelectMixedOption[]
const renderCountryCodeTag = (props: {
  option: SelectOption;
  handleClose: () => void;
}) => {
  return props.option.label?.toString()?.match(/^\+\d+/) || ''
}
const loading = ref(true)
const router = useRouter()
const message = useMessage()
const {pendingToken, clearPendingToken, openSocialiteUrl, resolveAuthPage} = useSocialiteLogin()
const formRef = ref<HTMLFormElement | null>(null);
const formData = ref<Omit<Required<PostLoginData>['body'], 'token'>>({
  login_type: 'email',
  username: '',
  password: '',
  remember: true,
  country_code: 'cn',
})
const loginTypes = computed(() => (configStore.configs?.site.user_login_types || []) as Array<"email" | "username" | "phone">)
const onSubmit = async () => {
  // 携带待绑定的三方账号 token，登录成功即完成绑定
  const result = await postLogin({body: {...formData.value, token: pendingToken.value}})
  if (result.data?.status === 'error') {
    return message.error(result.data?.message)
  }
  await toLogged(result.data!.data.token)
}
const toLogged = async (token: string) => {
  userStore.setToken(token)
  window.location.href = '/user/dashboard'
}
onMounted(() => {

  if (loginTypes.value.length > 0) {
    formData.value.login_type = loginTypes.value[0]
  }

  // 已登录时进入控制台，否则处理三方授权回调
  resolveAuthPage().then(token => {
    if (token) {
      return toLogged(token)
    }
  }).finally(() => {
    loading.value = false
  })
})

</script>

<template>
  <Layout :header-title="$t('Login')">
    <div class="h-full flex justify-center items-center" v-if="loading">
      <NSpin size="small" description="loading..."/>
    </div>
    <AuthFormCard v-else :title="$t('Login to {sitename}', {sitename: configStore.configs?.site.title})">
      <NAlert type="info" class="mb-4" v-if="pendingToken">
        {{ $t('Please log in to your account. After binding, you can log in directly next time.') }}
        <NButton text type="primary" class="ml-1" @click="clearPendingToken">{{ $t('Cancel binding') }}</NButton>
      </NAlert>

      <NTabs type="segment" class="mb-4" v-if="loginTypes.length > 1" v-model:value="formData.login_type">
        <NTab name="email" :tab="$t('Login with Email')" v-if="loginTypes.includes('email')"/>
        <NTab name="phone" :tab="$t('Login with Mobile Number')" v-if="loginTypes.includes('phone')"/>
        <NTab name="username" :tab="$t('Login with Username')" v-if="loginTypes.includes('username')"/>
      </NTabs>

      <NForm
        ref="formRef"
        :model="formData"
        :show-require-mark="true"
        @submit.prevent="onSubmit"
      >
        <NFormItem :label="$t('Email')" v-if="'email' === formData.login_type">
          <NInput
            v-model:value="formData.username"
            :input-props="{type: 'email', required: true}"
            :placeholder="$t('Please enter your email')"
            size="large"
          />
        </NFormItem>

        <NFormItem :label="$t('Mobile Number')" v-if="'phone' === formData.login_type">
          <NInputGroup>
            <NSelect
              :options="countryCodes"
              :render-tag="renderCountryCodeTag"
              :consistent-menu-width="false"
              v-model:value="formData.country_code"
              class="w-28"
              size="large"
              filterable
              :placeholder="$t('Select Country')"
            />
            <NInput
              v-model:value="formData.username"
              :placeholder="$t('Please enter your mobile number')"
              :input-props="{required: true}"
              size="large"
            >
            </NInput>
          </NInputGroup>
        </NFormItem>

        <NFormItem :label="$t('Username')" v-if="'username' === formData.login_type">
          <NInput
            v-model:value="formData.username"
            :input-props="{required: true}"
            :placeholder="$t('Please enter your username')"
            size="large"
          />
        </NFormItem>

        <NFormItem :label="$t('Password')" :show-feedback="false">
          <NInput
            v-model:value="formData.password"
            :placeholder="$t('Please enter your password')"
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
            {{ $t('Login') }}
          </NButton>
        </NFormItem>

        <div class="flex justify-between">
          <NCheckbox :default-checked="formData.remember" v-model:checked-value="formData.remember">{{ $t('Remember Me') }}</NCheckbox>
          <NButton text type="info" @click="router.push('/forget-password')">{{ $t('Forgot Password?') }}</NButton>
        </div>

        <div class="mt-8 mb-4" v-if="! pendingToken && (configStore.configs?.app.socialites || []).length > 0">
          <div class="flex flex-row justify-center relative">
            <div class="absolute top-[10px] h-[1px] bg-gray-200 dark:bg-gray-500 w-[80%] z-[1]"></div>
            <p class="relative z-[2] text-sm px-4 bg-white dark:bg-[var(--n-color)] text-gray-500">{{ $t('Login with Other Methods') }}</p>
          </div>

          <div class="flex justify-center space-x-6 mt-4">
            <NButton
              text
              v-for="socialite in (configStore.configs?.app.socialites || [])"
              @click="openSocialiteUrl(socialite)"
            >
              <template #icon>
                <SocialiteIcon :provider="socialite.provider" :icon="socialite.icon"/>
              </template>
              {{ socialite.name }}
            </NButton>
          </div>
        </div>

        <div class="flex justify-between mt-6">
          <NButton text type="info" @click="router.push('/')">{{ $t('Back to Home') }}</NButton>
          <NTooltip trigger="hover" :disabled="configStore.configs?.app.enable_registration && ((configStore.configs?.app.user_email_verify && configStore.configs?.app.enable_email_register) || (configStore.configs?.app.user_phone_verify && configStore.configs?.app.enable_phone_register))">
            <template #trigger>
              <p>
                <span>{{ $t('Don\'t have an account?') }}</span>

                <NButton
                  text
                  type="info"
                  @click="router.push('/register')"
                  :disabled="! configStore.configs?.app.enable_registration || (! (configStore.configs?.app.user_email_verify && configStore.configs?.app.enable_email_register) && ! (configStore.configs?.app.user_phone_verify && configStore.configs?.app.enable_phone_register))"
                >{{ $t('Register Account') }}</NButton>
              </p>
            </template>
            {{ $t('Registration is currently closed') }}
          </NTooltip>
        </div>
      </NForm>
    </AuthFormCard>
  </Layout>
</template>