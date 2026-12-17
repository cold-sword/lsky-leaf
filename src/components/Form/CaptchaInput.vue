<script setup lang="ts">
import { ref, onMounted, type PropType, computed } from 'vue'
import { NInput, NInputGroup, NButton, useMessage, type InputSize } from 'naive-ui'
import { getCaptcha } from '@/api'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false
  },
  size: {
    type: String as PropType<InputSize>,
    default: () => 'medium'
  }
})

const captcha = defineModel<string>('captcha', { default: '' })
const captchaKey = defineModel<string>('captchaKey', { default: '' })

const { t } = useI18n()
const message = useMessage()
const captchaImageSrc = ref('')
const loading = ref(false)
const imageLoadError = ref(false)
const retryCount = ref(0)
const maxRetries = 3

// 根据size计算高度
const captchaHeight = computed(() => {
  switch (props.size) {
    case 'small': return '28px'
    case 'large': return '40px'
    case 'medium':
    default: return '34px'
  }
})

// 格式化 base64 图片数据
const formatBase64Image = (imageData: string): string => {
  if (!imageData) return ''
  
  // 如果已经是完整的 data URL，直接返回
  if (imageData.startsWith('data:image/')) {
    return imageData
  }
  
  // 如果只是 base64 数据，添加 data URL 前缀
  // 默认假设是 PNG 格式，也可以根据实际情况调整
  return `data:image/png;base64,${imageData}`
}

// 获取验证码
const fetchCaptcha = async (isRetry = false) => {
  try {
    loading.value = true
    imageLoadError.value = false
    
    if (!isRetry) {
      retryCount.value = 0
    }
    
    const response = await getCaptcha()
    const responseData = response.data as any
    
    if (responseData && responseData.data && responseData.data.img) {
      const formattedImg = formatBase64Image(responseData.data.img)
      
      captchaImageSrc.value = formattedImg
      captchaKey.value = responseData.data.key
      captcha.value = ''
      retryCount.value = 0
    } else {
      throw new Error('Invalid response structure')
    }
  } catch (error) {
    console.error('Captcha fetch error:', error)
    
    if (retryCount.value < maxRetries && !isRetry) {
      retryCount.value++
      setTimeout(() => fetchCaptcha(true), 1000)
      return
    }
    
    imageLoadError.value = true
    message.error(t('Failed to load captcha'))
  } finally {
    loading.value = false
  }
}

// 图片加载成功处理
const onImageLoad = () => {
  // 图片加载成功，重置错误状态
  imageLoadError.value = false
}

// 图片加载失败处理
const onImageError = () => {
  message.error(t('Failed to load captcha image'))
  // 图片加载失败时清空图片源，显示重新加载按钮
  captchaImageSrc.value = ''
  imageLoadError.value = true
}

// 页面加载时获取验证码
onMounted(() => {
  fetchCaptcha()
})
</script>

<template>
  <NInputGroup>
    <div class="flex items-center w-full">
      <NInput
        v-model:value="captcha"
        :placeholder="$t('Please enter captcha')"
        :disabled="props.disabled"
        :size="props.size"
        class="flex-1"
      />
      <div 
        class="ml-2 flex items-center cursor-pointer"
        @click="() => fetchCaptcha(false)"
        :class="{ 'opacity-50': loading }"
        :style="{ height: captchaHeight }"
      >
        <div 
          v-if="captchaImageSrc" 
          class="overflow-hidden rounded-md border border-[#d9d9d9] dark:border-[#383838] h-full bg-gray-50 dark:bg-gray-800"
          :style="{ minHeight: captchaHeight, minWidth: '80px' }"
        >
          <img 
            :src="captchaImageSrc" 
            alt="captcha" 
            class="h-full w-full object-contain"
            :style="{ 
              maxHeight: captchaHeight, 
              minHeight: captchaHeight,
              display: 'block'
            }"
            @load="onImageLoad"
            @error="onImageError"
            loading="eager"
          />
        </div>
        <NButton v-else @click="() => fetchCaptcha(false)" :loading="loading" :size="props.size" class="h-full">
          {{ imageLoadError || retryCount > 0 ? $t('Retry') : $t('Load Captcha') }}
        </NButton>
      </div>
    </div>
  </NInputGroup>
</template> 