<script setup lang="ts">
import {NAlert, NButton, NInput, NModal, useMessage} from 'naive-ui';
import {computed, ref} from "vue";
import {deleteUserAlbumsByIdPassword, putUserAlbumsByIdPassword} from "@/api";
import {useI18n} from "vue-i18n";
import {useConfigStore} from "@/stores/config";
import api from "@/utils/api";

const emit = defineEmits<{
  (e: 'saved', password: string | null): void
}>()

const active = ref(false)
const loading = ref(false)
const album = ref<any>({})
const password = ref('')
const message = useMessage()
const configStore = useConfigStore()
const { t } = useI18n()

// 后端会去除密码首尾空白，按去除后的长度校验，避免全空白密码
const trimmedPassword = computed(() => password.value.trim())
const isValid = computed(() => trimmedPassword.value.length >= 4 && trimmedPassword.value.length <= 32)

function open(data: any) {
  album.value = data
  password.value = data.password || ''
  active.value = true
}

// 提交请求，只有接口明确返回 success 才视为成功
async function submit(request: () => Promise<any>, value: string | null, successMessage: string) {
  loading.value = true

  try {
    const error = api.getError(await request(), t('Operation failed'))
    if (error) {
      message.error(error)
      return
    }

    message.success(successMessage)
    emit('saved', value)
    active.value = false
  } catch {
    message.error(t('Operation failed'))
  } finally {
    loading.value = false
  }
}

function save() {
  if (! isValid.value) {
    return
  }

  const value = trimmedPassword.value

  return submit(() => putUserAlbumsByIdPassword({
    path: {
      id: album.value.id,
    },
    body: {
      password: value,
    },
  }), value, t('Access password has been set'))
}

function remove() {
  return submit(() => deleteUserAlbumsByIdPassword({
    path: {
      id: album.value.id,
    },
  }), null, t('Access password has been removed'))
}

defineExpose({open})
</script>

<template>
  <NModal
    v-model:show="active"
    :title="$t('Access Password')"
    preset="card"
    size="small"
    :bordered="false"
    class="max-w-screen-sm mx-4 md:mx-auto"
  >
    <div class="flex flex-col space-y-4">
      <NAlert type="info" :show-icon="false">{{ $t('Album access password tip') }}</NAlert>
      <NAlert v-if="! album.is_public" type="warning" :show-icon="false">
        {{ $t('Access password only takes effect on public albums') }}
      </NAlert>
      <NInput
        type="password"
        v-model:value="password"
        :maxlength="32"
        :readonly="! configStore.allowAlbumPassword"
        :status="password && ! isValid ? 'error' : undefined"
        :placeholder="$t('Password must be 4-32 characters')"
        show-password-on="click"
        @keyup.enter="save"
      />
    </div>

    <template #action>
      <div class="flex justify-end space-x-2">
        <NButton v-if="album.password" tertiary type="error" :loading="loading" @click="remove">
          {{ $t('Remove Password') }}
        </NButton>
        <NButton
          v-if="configStore.allowAlbumPassword"
          tertiary
          type="primary"
          :loading="loading"
          :disabled="! isValid"
          @click="save"
        >
          {{ $t('Save') }}
        </NButton>
      </div>
    </template>
  </NModal>
</template>
