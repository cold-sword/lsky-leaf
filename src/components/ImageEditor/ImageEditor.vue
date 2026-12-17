<template>
  <Teleport to="body">
    <transition 
      name="image-editor-fade"
      enter-active-class="image-editor-enter-active"
      leave-active-class="image-editor-leave-active"
      enter-from-class="image-editor-enter-from"
      leave-to-class="image-editor-leave-to"
    >
      <div 
        v-if="visible" 
        class="image-editor-overlay"
        @click.self="handleCancel"
      >
        <div :class="['image-editor-container', { 'dark': themeStore.isDark }]">
          <div class="image-editor-header">
            <h2 class="editor-title">{{ title || t('Image Editing') }}</h2>
            <div class="header-actions">
              <NButton tertiary type="default" @click="handleCancel" class="cancel-btn">
                <template #icon>
                  <NIcon><close-outline /></NIcon>
                </template>
                {{ cancelText || t('Cancel') }}
              </NButton>
              <NButton type="primary" @click="handleConfirm" class="confirm-btn">
                <template #icon>
                  <NIcon><checkmark-outline /></NIcon>
                </template>
                {{ confirmText || t('Confirm') }}
              </NButton>
            </div>
          </div>

          <div class="image-editor-content">
            <div class="image-editor-image-area">
              <div class="cropper-container">
                <Cropper
                  ref="cropperRef"
                  :src="imageSrc"
                  :stencil-props="{
                    aspectRatio: currentAspectRatio
                  }"
                  @change="handleCropChange"
                  class="image-cropper"
                />
              </div>
            </div>

            <div class="image-editor-controls">
              <div class="controls-content">
                <div v-if="showAspectRatio" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Aspect Ratio') }}</h3>
                  </div>
                  <div class="transform-controls">
                    <NButton 
                      v-for="option in aspectRatioOptions" 
                      :key="option.value"
                      size="small"
                      :type="selectedAspectRatio === option.value ? 'primary' : 'default'"
                      @click="selectedAspectRatio = option.value"
                      class="transform-btn"
                    >
                      {{ option.label }}
                    </NButton>
                  </div>
                </div>

                <div v-if="showFilters" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Filters') }}</h3>
                    <NTooltip v-if="showResetFilters" placement="top" trigger="hover">
                      <template #trigger>
                        <NButton size="tiny" quaternary circle @click="resetFilters" class="reset-icon-btn" :title="t('Reset')">
                          <template #icon>
                            <NIcon><refresh-outline /></NIcon>
                          </template>
                        </NButton>
                      </template>
                      {{ t('Reset') }}
                    </NTooltip>
                  </div>
                  
                  <div class="filter-controls">
                    <div class="filter-item">
                      <div class="filter-label">{{ t('Brightness') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="filters.brightness"
                          :min="filterRanges.brightness.min" 
                          :max="filterRanges.brightness.max"
                          :step="filterRanges.brightness.step"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ filters.brightness }}%</span>
                      </div>
                    </div>
                    
                    <div class="filter-item">
                      <div class="filter-label">{{ t('Contrast') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="filters.contrast"
                          :min="filterRanges.contrast.min" 
                          :max="filterRanges.contrast.max"
                          :step="filterRanges.contrast.step"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ filters.contrast }}%</span>
                      </div>
                    </div>
                    
                    <div class="filter-item">
                      <div class="filter-label">{{ t('Saturation') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="filters.saturate"
                          :min="filterRanges.saturate.min" 
                          :max="filterRanges.saturate.max"
                          :step="filterRanges.saturate.step"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ filters.saturate }}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 变换操作 -->
                <div v-if="showTransform" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Transform') }}</h3>
                    <NTooltip v-if="showResetTransform" placement="top" trigger="hover">
                      <template #trigger>
                        <NButton size="tiny" quaternary circle @click="resetRotation" class="reset-icon-btn" :title="t('Reset')">
                          <template #icon>
                            <NIcon><refresh-outline /></NIcon>
                          </template>
                        </NButton>
                      </template>
                      {{ t('Reset') }}
                    </NTooltip>
                  </div>
                  
                  <div class="transform-controls">
                    <NButton v-if="enableRotate" size="small" @click="rotateImage(-90)" class="transform-btn">
                      <template #icon>
                        <NIcon><refresh-outline /></NIcon>
                      </template>
                      {{ t('Rotate Left') }}
                    </NButton>
                    <NButton v-if="enableRotate" size="small" @click="rotateImage(90)" class="transform-btn">
                      <template #icon>
                        <NIcon><refresh-outline style="transform: scaleX(-1)" /></NIcon>
                      </template>
                      {{ t('Rotate Right') }}
                    </NButton>
                    <NButton v-if="enableFlip" size="small" @click="flipImage('horizontal')" class="transform-btn">
                      {{ t('Flip Horizontal') }}
                    </NButton>
                    <NButton v-if="enableFlip" size="small" @click="flipImage('vertical')" class="transform-btn">
                      {{ t('Flip Vertical') }}
                    </NButton>
                  </div>
                </div>

                <!-- 缩放控制 -->
                <div v-if="showZoom" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Zoom') }}</h3>
                  </div>
                  <div class="transform-controls">
                    <NButton size="small" @click="zoomOut" class="transform-btn">
                      <template #icon>
                        <NIcon><remove-outline /></NIcon>
                      </template>
                      {{ t('Zoom Out') }}
                    </NButton>
                    <NButton size="small" @click="zoomIn" class="transform-btn">
                      <template #icon>
                        <NIcon><add-outline /></NIcon>
                      </template>
                      {{ t('Zoom In') }}
                    </NButton>
                  </div>
                </div>

                <!-- 色彩调整 -->
                <div v-if="showColorAdjust" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Color Adjust') }}</h3>
                    <NTooltip v-if="showResetColors" placement="top" trigger="hover">
                      <template #trigger>
                        <NButton size="tiny" quaternary circle @click="resetColorAdjust" class="reset-icon-btn" :title="t('Reset')">
                          <template #icon>
                            <NIcon><refresh-outline /></NIcon>
                          </template>
                        </NButton>
                      </template>
                      {{ t('Reset') }}
                    </NTooltip>
                  </div>
                  
                  <div class="filter-controls">
                    <div class="filter-item">
                      <div class="filter-label">{{ t('Hue') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="colorAdjust.hue"
                          :min="-180" 
                          :max="180"
                          :step="5"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ colorAdjust.hue }}°</span>
                      </div>
                    </div>
                    
                    <div class="filter-item">
                      <div class="filter-label">{{ t('Blur') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="colorAdjust.blur"
                          :min="0" 
                          :max="10"
                          :step="0.5"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ colorAdjust.blur }}px</span>
                      </div>
                    </div>

                    <div class="filter-item">
                      <div class="filter-label">{{ t('Sepia') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="colorAdjust.sepia"
                          :min="0" 
                          :max="100"
                          :step="5"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ colorAdjust.sepia }}%</span>
                      </div>
                    </div>

                    <div class="filter-item">
                      <div class="filter-label">{{ t('Grayscale') }}</div>
                      <div class="filter-control">
                        <NSlider 
                          v-model:value="colorAdjust.grayscale"
                          :min="0" 
                          :max="100"
                          :step="5"
                          @update:value="updatePreviewFilter"
                          class="filter-slider"
                        />
                        <span class="filter-value">{{ colorAdjust.grayscale }}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 图像效果 -->
                <div v-if="showEffects" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Effects') }}</h3>
                    <NTooltip v-if="showResetEffects" placement="top" trigger="hover">
                      <template #trigger>
                        <NButton size="tiny" quaternary circle @click="resetEffects" class="reset-icon-btn" :title="t('Reset')">
                          <template #icon>
                            <NIcon><refresh-outline /></NIcon>
                          </template>
                        </NButton>
                      </template>
                      {{ t('Reset') }}
                    </NTooltip>
                  </div>
                  
                  <div class="transform-controls effects-grid">
                    <NButton 
                      size="small" 
                      :type="effects.invert ? 'primary' : 'default'"
                      @click="toggleEffect('invert')"
                      class="transform-btn"
                    >
                      {{ t('Invert') }}
                    </NButton>
                    
                    <NButton 
                      size="small" 
                      :type="effects.vintage ? 'primary' : 'default'"
                      @click="toggleEffect('vintage')"
                      class="transform-btn"
                    >
                      {{ t('Vintage') }}
                    </NButton>

                    <NButton 
                      size="small" 
                      :type="effects.cold ? 'primary' : 'default'"
                      @click="toggleEffect('cold')"
                      class="transform-btn"
                    >
                      {{ t('Cold Tone') }}
                    </NButton>

                    <NButton 
                      size="small" 
                      :type="effects.warm ? 'primary' : 'default'"
                      @click="toggleEffect('warm')"
                      class="transform-btn"
                    >
                      {{ t('Warm Tone') }}
                    </NButton>
                    
                    <NButton 
                      size="small" 
                      :type="effects.hdr ? 'primary' : 'default'"
                      @click="toggleEffect('hdr')"
                      class="transform-btn"
                    >
                      {{ t('HDR Effect') }}
                    </NButton>
                    
                    <NButton 
                      size="small" 
                      :type="effects.film ? 'primary' : 'default'"
                      @click="toggleEffect('film')"
                      class="transform-btn"
                    >
                      {{ t('Film Look') }}
                    </NButton>
                    
                    <NButton 
                      size="small" 
                      :type="effects.blackWhiteEnhance ? 'primary' : 'default'"
                      @click="toggleEffect('blackWhiteEnhance')"
                      class="transform-btn"
                    >
                      {{ t('B&W Enhance') }}
                    </NButton>
                    
                    <NButton 
                      size="small" 
                      :type="effects.skinSmooth ? 'primary' : 'default'"
                      @click="toggleEffect('skinSmooth')"
                      class="transform-btn"
                    >
                      {{ t('Skin Smooth') }}
                    </NButton>
                  </div>
                </div>

                <!-- 高级工具 -->
                <div v-if="showAdvancedTools" class="control-section">
                  <div class="control-header">
                    <h3 class="control-title">{{ t('Advanced Tools') }}</h3>
                  </div>
                  
                  <div class="transform-controls">
                    <NButton 
                      size="small" 
                      @click="autoEnhance"
                      class="transform-btn"
                    >
                      <template #icon>
                        <NIcon><sparkles-outline /></NIcon>
                      </template>
                      {{ t('Auto Enhance') }}
                    </NButton>

                    <NButton 
                      size="small" 
                      @click="resetAll"
                      class="transform-btn"
                    >
                      <template #icon>
                        <NIcon><refresh-outline /></NIcon>
                      </template>
                      {{ t('Reset All') }}
                    </NButton>
                  </div>
                </div>

                <!-- 自定义控制区域 -->
                <slot name="custom-controls" :cropper="cropperRef" :filters="filters" :color-adjust="colorAdjust" :effects="effects" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script lang="ts" setup>
import { ref, computed, watch, nextTick, Teleport } from 'vue'
import { 
  NButton, 
  NIcon, 
  NSlider,
  NTooltip
} from 'naive-ui'
import { 
  RefreshOutline,
  AddOutline,
  RemoveOutline,
  CloseOutline,
  CheckmarkOutline,
  SparklesOutline
} from '@vicons/ionicons5'
import { Cropper } from 'vue-advanced-cropper'
import 'vue-advanced-cropper/dist/style.css'
import { useI18n } from 'vue-i18n'
import { useThemeStore } from '@/stores/theme'

// Types
interface FilterSettings {
  brightness: number
  contrast: number
  saturate: number
}

interface AspectRatioOption {
  label: string
  value: string
}

interface FilterRange {
  min: number
  max: number
  step: number
}

interface FilterRanges {
  brightness: FilterRange
  contrast: FilterRange
  saturate: FilterRange
}

interface ColorAdjustSettings {
  hue: number
  blur: number
  sepia: number
  grayscale: number
}

interface TonalAdjustSettings {
  highlights: number
  shadows: number
}

interface ImageQualitySettings {
  sharpness: number
  dehaze: number
}

interface EffectSettings {
  invert: boolean
  vintage: boolean
  cold: boolean
  warm: boolean
  hdr: boolean
  film: boolean
  blackWhiteEnhance: boolean
  skinSmooth: boolean
}

interface EditResult {
  canvas: HTMLCanvasElement
  filters: FilterSettings
  colorAdjust: ColorAdjustSettings
  tonalAdjust: TonalAdjustSettings
  imageQuality: ImageQualitySettings
  effects: EffectSettings
  originalCanvas?: HTMLCanvasElement
}

// Props with defaults for high abstraction
const props = withDefaults(defineProps<{
  visible: boolean
  imageSrc: string
  title?: string
  cancelText?: string
  confirmText?: string
  // Feature toggles
  showAspectRatio?: boolean
  showFilters?: boolean
  showTransform?: boolean
  showZoom?: boolean
  showColorAdjust?: boolean
  showTonalAdjust?: boolean
  showImageQuality?: boolean
  showEffects?: boolean
  showAdvancedTools?: boolean
  showResetFilters?: boolean
  showResetTransform?: boolean
  showResetColors?: boolean
  showResetTonal?: boolean
  showResetQuality?: boolean
  showResetEffects?: boolean
  // Transform feature toggles
  enableRotate?: boolean
  enableFlip?: boolean
  // Customizable filter ranges
  filterRanges?: FilterRanges
  // Initial filter values
  initialFilters?: Partial<FilterSettings>
  // Initial aspect ratio
  initialAspectRatio?: string
  // Custom aspect ratio options
  customAspectRatios?: AspectRatioOption[]
}>(), {
  showAspectRatio: true,
  showFilters: true,
  showTransform: true,
  showZoom: true,
  showColorAdjust: true,
  showTonalAdjust: true,
  showImageQuality: true,
  showEffects: true,
  showAdvancedTools: true,
  showResetFilters: true,
  showResetTransform: true,
  showResetColors: true,
  showResetTonal: true,
  showResetQuality: true,
  showResetEffects: true,
  enableRotate: true,
  enableFlip: true,
  initialAspectRatio: 'free',
  filterRanges: () => ({
    brightness: { min: 50, max: 150, step: 5 },
    contrast: { min: 50, max: 150, step: 5 },
    saturate: { min: 0, max: 200, step: 10 }
  }),
  initialFilters: () => ({
    brightness: 100,
    contrast: 100,
    saturate: 100
  })
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'cancel': []
  'confirm': [result: EditResult]
  'filter-change': [filters: FilterSettings]
  'color-adjust-change': [colorAdjust: ColorAdjustSettings]
  'tonal-adjust-change': [tonalAdjust: TonalAdjustSettings]
  'image-quality-change': [imageQuality: ImageQualitySettings]
  'effects-change': [effects: EffectSettings]
  'aspect-ratio-change': [ratio: string]
}>()

const { t } = useI18n()
const themeStore = useThemeStore()

// Refs
const cropperRef = ref<InstanceType<typeof Cropper> | null>(null)
const selectedAspectRatio = ref<string>(props.initialAspectRatio)
const cropResult = ref<any>(null)
const filters = ref<FilterSettings>({
  brightness: props.initialFilters.brightness ?? 100,
  contrast: props.initialFilters.contrast ?? 100,
  saturate: props.initialFilters.saturate ?? 100
})

const colorAdjust = ref<ColorAdjustSettings>({
  hue: 0,
  blur: 0,
  sepia: 0,
  grayscale: 0
})

const tonalAdjust = ref<TonalAdjustSettings>({
  highlights: 0,
  shadows: 0
})

const imageQuality = ref<ImageQualitySettings>({
  sharpness: 0,
  dehaze: 0
})

const effects = ref<EffectSettings>({
  invert: false,
  vintage: false,
  cold: false,
  warm: false,
  hdr: false,
  film: false,
  blackWhiteEnhance: false,
  skinSmooth: false
})

// Computed properties
const aspectRatioOptions = computed(() => {
  return props.customAspectRatios || [
    { label: t('Free Crop'), value: 'free' },
    { label: '1:1', value: '1:1' },
    { label: '4:3', value: '4:3' },
    { label: '3:4', value: '3:4' },
    { label: '16:9', value: '16:9' },
    { label: '9:16', value: '9:16' }
  ]
})

const currentAspectRatio = computed((): number | null => {
  if (selectedAspectRatio.value === 'free') return null
  const [width, height] = selectedAspectRatio.value.split(':').map(Number)
  return width / height
})

// Event handlers
function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.visible) {
    event.preventDefault()
    event.stopPropagation()
    handleCancel()
  }
}

function handleCropChange(changeData: any): void {
  cropResult.value = changeData
}

function handleCancel(): void {
  emit('update:visible', false)
  emit('cancel')
}

function handleConfirm(): void {
  // Get current crop result from cropper
  let currentCropResult = cropResult.value
  if (!currentCropResult?.canvas && cropperRef.value) {
    currentCropResult = cropperRef.value.getResult()
  }
  
  if (!currentCropResult?.canvas) {
    console.warn('No crop result available')
    return
  }
  
  const canvas = currentCropResult.canvas
  const filteredCanvas = document.createElement('canvas')
  filteredCanvas.width = canvas.width
  filteredCanvas.height = canvas.height
  
  const ctx = filteredCanvas.getContext('2d')
  if (!ctx) return
  
  // 构建完整滤镜字符串
  let filterValue = `brightness(${filters.value.brightness}%) contrast(${filters.value.contrast}%) saturate(${filters.value.saturate}%)`
  
  if (colorAdjust.value.hue !== 0) {
    filterValue += ` hue-rotate(${colorAdjust.value.hue}deg)`
  }
  if (colorAdjust.value.blur > 0) {
    filterValue += ` blur(${colorAdjust.value.blur}px)`
  }
  if (colorAdjust.value.sepia > 0) {
    filterValue += ` sepia(${colorAdjust.value.sepia}%)`
  }
  if (colorAdjust.value.grayscale > 0) {
    filterValue += ` grayscale(${colorAdjust.value.grayscale}%)`
  }
  
  if (effects.value.invert) {
    filterValue += ` invert(100%)`
  }
  if (effects.value.vintage) {
    filterValue += ` sepia(30%) saturate(120%) contrast(110%)`
  }
  if (effects.value.cold) {
    filterValue += ` hue-rotate(180deg) saturate(120%)`
  }
  if (effects.value.warm) {
    filterValue += ` hue-rotate(20deg) saturate(110%) brightness(105%)`
  }
  if (effects.value.hdr) {
    filterValue += ` contrast(130%) saturate(120%) brightness(110%)`
  }
  if (effects.value.film) {
    filterValue += ` sepia(20%) contrast(105%) saturate(90%)`
  }
  if (effects.value.blackWhiteEnhance) {
    filterValue += ` grayscale(100%) contrast(120%) brightness(105%)`
  }
  if (effects.value.skinSmooth) {
    filterValue += ` blur(0.5px) brightness(102%) saturate(105%)`
  }
  
  // Apply tonal adjustments
  if (tonalAdjust.value.highlights !== 0) {
    const highlightAdjust = 100 + (tonalAdjust.value.highlights * 0.3)
    filterValue += ` brightness(${highlightAdjust}%)`
  }
  if (tonalAdjust.value.shadows !== 0) {
    const shadowAdjust = 100 + (tonalAdjust.value.shadows * 0.2)
    filterValue += ` contrast(${shadowAdjust}%)`
  }
  
  // Apply image quality adjustments
  if (imageQuality.value.sharpness > 0) {
    filterValue += ` contrast(${100 + imageQuality.value.sharpness * 0.5}%)`
  }
  if (imageQuality.value.dehaze > 0) {
    filterValue += ` contrast(${100 + imageQuality.value.dehaze * 0.8}%) brightness(${100 + imageQuality.value.dehaze * 0.3}%)`
  }
  
  ctx.filter = filterValue
  ctx.drawImage(canvas, 0, 0)
  
  emit('confirm', {
    canvas: filteredCanvas,
    filters: { ...filters.value },
    colorAdjust: { ...colorAdjust.value },
    tonalAdjust: { ...tonalAdjust.value },
    imageQuality: { ...imageQuality.value },
    effects: { ...effects.value },
    originalCanvas: canvas
  })
}

// Watchers
watch(() => props.visible, (show) => {
  if (show) {
    nextTick(() => {
      resetToInitialState()
      // Get initial crop result
      if (cropperRef.value) {
        const result = cropperRef.value.getResult()
        if (result) {
          cropResult.value = result
        }
      }
      // Prevent body scroll when editor is open
      document.body.style.overflow = 'hidden'
      // Add ESC key listener
      document.addEventListener('keydown', handleKeyDown)
    })
  } else {
    // Restore body scroll when editor is closed
    document.body.style.overflow = ''
    // Remove ESC key listener
    document.removeEventListener('keydown', handleKeyDown)
  }
})

watch(currentAspectRatio, (newRatio) => {
  if (cropperRef.value) {
    nextTick(() => {
      cropperRef.value?.refresh()
    })
  }
})

watch(selectedAspectRatio, (newRatio) => {
  emit('aspect-ratio-change', newRatio)
})

watch(filters, (newFilters) => {
  emit('filter-change', newFilters)
}, { deep: true })

watch(colorAdjust, (newColorAdjust) => {
  emit('color-adjust-change', newColorAdjust)
}, { deep: true })

watch(tonalAdjust, (newTonalAdjust) => {
  emit('tonal-adjust-change', newTonalAdjust)
}, { deep: true })

watch(imageQuality, (newImageQuality) => {
  emit('image-quality-change', newImageQuality)
}, { deep: true })

watch(effects, (newEffects) => {
  emit('effects-change', newEffects)
}, { deep: true })

// Filter functions
function updatePreviewFilter(): void {
  if (!cropperRef.value) return
  
  let filterValue = `brightness(${filters.value.brightness}%) contrast(${filters.value.contrast}%) saturate(${filters.value.saturate}%)`
  
  // 添加色彩调整
  if (colorAdjust.value.hue !== 0) {
    filterValue += ` hue-rotate(${colorAdjust.value.hue}deg)`
  }
  if (colorAdjust.value.blur > 0) {
    filterValue += ` blur(${colorAdjust.value.blur}px)`
  }
  if (colorAdjust.value.sepia > 0) {
    filterValue += ` sepia(${colorAdjust.value.sepia}%)`
  }
  if (colorAdjust.value.grayscale > 0) {
    filterValue += ` grayscale(${colorAdjust.value.grayscale}%)`
  }
  
  // 添加特效
  if (effects.value.invert) {
    filterValue += ` invert(100%)`
  }
  if (effects.value.vintage) {
    filterValue += ` sepia(30%) saturate(120%) contrast(110%)`
  }
  if (effects.value.cold) {
    filterValue += ` hue-rotate(180deg) saturate(120%)`
  }
  if (effects.value.warm) {
    filterValue += ` hue-rotate(20deg) saturate(110%) brightness(105%)`
  }
  if (effects.value.hdr) {
    filterValue += ` contrast(130%) saturate(120%) brightness(110%)`
  }
  if (effects.value.film) {
    filterValue += ` sepia(20%) contrast(105%) saturate(90%)`
  }
  if (effects.value.blackWhiteEnhance) {
    filterValue += ` grayscale(100%) contrast(120%) brightness(105%)`
  }
  if (effects.value.skinSmooth) {
    filterValue += ` blur(0.5px) brightness(102%) saturate(105%)`
  }
  
  // Apply tonal adjustments
  if (tonalAdjust.value.highlights !== 0) {
    const highlightAdjust = 100 + (tonalAdjust.value.highlights * 0.3)
    filterValue += ` brightness(${highlightAdjust}%)`
  }
  if (tonalAdjust.value.shadows !== 0) {
    const shadowAdjust = 100 + (tonalAdjust.value.shadows * 0.2)
    filterValue += ` contrast(${shadowAdjust}%)`
  }
  
  // Apply image quality adjustments
  if (imageQuality.value.sharpness > 0) {
    filterValue += ` contrast(${100 + imageQuality.value.sharpness * 0.5}%)`
  }
  if (imageQuality.value.dehaze > 0) {
    filterValue += ` contrast(${100 + imageQuality.value.dehaze * 0.8}%) brightness(${100 + imageQuality.value.dehaze * 0.3}%)`
  }
  
  const cropperEl = cropperRef.value.$el
  if (cropperEl) {
    const images = cropperEl.querySelectorAll('.vue-advanced-cropper__image, .vue-advanced-cropper__background-image, img')
    images.forEach((img: HTMLElement) => {
      img.style.filter = filterValue
    })
  }
}

function resetFilters(): void {
  filters.value = {
    brightness: props.initialFilters.brightness ?? 100,
    contrast: props.initialFilters.contrast ?? 100,
    saturate: props.initialFilters.saturate ?? 100
  }
  updatePreviewFilter()
}

function resetColorAdjust(): void {
  colorAdjust.value = {
    hue: 0,
    blur: 0,
    sepia: 0,
    grayscale: 0
  }
  updatePreviewFilter()
}

function resetTonalAdjust(): void {
  tonalAdjust.value = {
    highlights: 0,
    shadows: 0
  }
  updatePreviewFilter()
}

function resetImageQuality(): void {
  imageQuality.value = {
    sharpness: 0,
    dehaze: 0
  }
  updatePreviewFilter()
}

function resetEffects(): void {
  effects.value = {
    invert: false,
    vintage: false,
    cold: false,
    warm: false,
    hdr: false,
    film: false,
    blackWhiteEnhance: false,
    skinSmooth: false
  }
  updatePreviewFilter()
}

function toggleEffect(effectName: keyof EffectSettings): void {
  // 如果启用新效果，先关闭其他效果避免冲突
  if (!effects.value[effectName]) {
    Object.keys(effects.value).forEach(key => {
      effects.value[key as keyof EffectSettings] = false
    })
  }
  effects.value[effectName] = !effects.value[effectName]
  updatePreviewFilter()
}

function autoEnhance(): void {
  // 自动增强：智能调整亮度、对比度和饱和度
  filters.value = {
    brightness: 105,
    contrast: 110,
    saturate: 115
  }
  updatePreviewFilter()
}

function resetAll(): void {
  resetFilters()
  resetColorAdjust()
  resetTonalAdjust()
  resetImageQuality()
  resetEffects()
  selectedAspectRatio.value = props.initialAspectRatio
  if (cropperRef.value) {
    cropperRef.value.reset()
  }
}

// Transform functions
function rotateImage(degrees: number): void {
  if (cropperRef.value) {
    cropperRef.value.rotate(degrees)
  }
}

function flipImage(direction: 'horizontal' | 'vertical'): void {
  if (cropperRef.value) {
    if (direction === 'horizontal') {
      cropperRef.value.flip(true, false)
    } else {
      cropperRef.value.flip(false, true)
    }
  }
}

function resetRotation(): void {
  if (cropperRef.value) {
    cropperRef.value.reset()
  }
}

// Zoom functions
function zoomIn(): void {
  if (cropperRef.value) {
    cropperRef.value.zoom(1.1)
  }
}

function zoomOut(): void {
  if (cropperRef.value) {
    cropperRef.value.zoom(0.9)
  }
}

// Utility functions
function resetToInitialState(): void {
  selectedAspectRatio.value = props.initialAspectRatio
  filters.value = {
    brightness: props.initialFilters.brightness ?? 100,
    contrast: props.initialFilters.contrast ?? 100,
    saturate: props.initialFilters.saturate ?? 100
  }
  colorAdjust.value = {
    hue: 0,
    blur: 0,
    sepia: 0,
    grayscale: 0
  }
  tonalAdjust.value = {
    highlights: 0,
    shadows: 0
  }
  imageQuality.value = {
    sharpness: 0,
    dehaze: 0
  }
  effects.value = {
    invert: false,
    vintage: false,
    cold: false,
    warm: false,
    hdr: false,
    film: false,
    blackWhiteEnhance: false,
    skinSmooth: false
  }
  updatePreviewFilter()
}

defineExpose({
  resetFilters,
  resetColorAdjust,
  resetTonalAdjust,
  resetImageQuality,
  resetEffects,
  resetAll,
  resetRotation,
  rotateImage,
  flipImage,
  zoomIn,
  zoomOut,
  toggleEffect,
  autoEnhance,
  updatePreviewFilter,
  get cropperRef() {
    return cropperRef.value
  },
  get filters() {
    return filters.value
  },
  get colorAdjust() {
    return colorAdjust.value
  },
  get tonalAdjust() {
    return tonalAdjust.value
  },
  get imageQuality() {
    return imageQuality.value
  },
  get effects() {
    return effects.value
  }
})
</script>

<style scoped>
/* 全屏覆盖层 - 毛玻璃背景 */
.image-editor-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

/* 支持backdrop-filter的浏览器使用毛玻璃效果 */
@supports (backdrop-filter: blur(10px)) {
  .image-editor-overlay {
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
}

/* 编辑器容器 */
.image-editor-container {
  width: 100%;
  height: 100%;
  max-width: 1400px;
  max-height: 900px;
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.image-editor-container.dark {
  background: #1f2937;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}

/* 支持backdrop-filter的浏览器使用半透明背景 */
@supports (backdrop-filter: blur(10px)) {
  .image-editor-container {
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
  
  .image-editor-container.dark {
    background: rgba(31, 41, 55, 0.95);
  }
}

/* 头部栏 */
.image-editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
}

.dark .image-editor-header {
  background: rgba(31, 41, 55, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.editor-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.dark .editor-title {
  color: #f9fafb;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}


/* 主内容区域 */
.image-editor-content {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 350px;
  min-height: 0;
}

/* 图片区域 (PC端左侧, 移动端顶部) */
.image-editor-image-area {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(55, 65, 81, 0.3);
  position: relative;
  min-height: 400px;
  overflow: hidden;
}

.dark .image-editor-image-area {
  background: rgba(17, 24, 39, 0.5);
}

.cropper-container {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  padding: 20px;
  box-sizing: border-box;
}

.image-cropper {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  min-height: 300px;
}

/* 控制区域 (PC端右侧, 移动端底部) */
.image-editor-controls {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-left: 1px solid rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.dark .image-editor-controls {
  background: rgba(31, 41, 55, 0.95);
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}

.controls-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 控制组 */
.control-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.control-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 2px solid #f3f4f6;
}

.dark .control-header {
  border-bottom: 2px solid #374151;
}

.control-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: #374151;
  margin: 0;
}

.dark .control-title {
  color: #d1d5db;
}

.reset-icon-btn {
  opacity: 0.6;
  transition: opacity 0.2s ease;
}

.reset-icon-btn:hover {
  opacity: 1;
}

/* 滤镜控制 */
.filter-controls {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: #6b7280;
}

.dark .filter-label {
  color: #9ca3af;
}

.filter-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-slider {
  flex: 1;
}

.filter-value {
  font-size: 0.8rem;
  font-weight: 500;
  color: #374151;
  min-width: 40px;
  text-align: right;
}

.dark .filter-value {
  color: #d1d5db;
}

/* 变换控制 */
.transform-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.transform-btn {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 过渡动画 */
.image-editor-enter-active,
.image-editor-leave-active {
  transition: all 0.2s ease-out;
}

.image-editor-enter-active .image-editor-container,
.image-editor-leave-active .image-editor-container {
  transition: all 0.2s ease-out;
}

.image-editor-enter-from,
.image-editor-leave-to {
  opacity: 0;
}

.image-editor-enter-from .image-editor-container,
.image-editor-leave-to .image-editor-container {
  opacity: 0;
  transform: scale(0.95);
}

/* 响应式设计 - 移动端 */
@media (max-width: 768px) {
  .image-editor-overlay {
    padding: 0;
  }
  
  .image-editor-container {
    max-width: none;
    max-height: none;
    border-radius: 0;
    width: 100vw;
    height: 100vh;
  }
  
  .image-editor-header {
    padding: 12px 16px;
  }
  
  .editor-title {
    font-size: 1.1rem;
  }
  
  .header-actions {
    gap: 8px;
  }
  
  /* 移动端上下分栏 */
  .image-editor-content {
    display: flex;
    flex-direction: column;
    grid-template-columns: none;
  }
  
  .image-editor-image-area {
    flex: 1;
    min-height: 60vh;
  }
  
  .image-editor-controls {
    max-height: 40vh;
    border-left: none;
    border-top: 1px solid rgba(0, 0, 0, 0.1);
  }
  
  .dark .image-editor-controls {
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  .controls-content {
    padding: 16px 16px 80px;
    gap: 16px;
  }
  
  .control-title {
    font-size: 0.9rem;
  }
  
  .transform-controls {
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  
  .cropper-container {
    padding: 16px;
  }
}

/* 小屏幕优化 */
@media (max-width: 480px) {
  .image-editor-header {
    padding: 10px 12px;
  }
  
  .controls-content {
    padding: 12px 12px 140px;
    gap: 12px;
  }
  
  .filter-control {
    gap: 8px;
  }
  
  .filter-value {
    min-width: 35px;
    font-size: 0.75rem;
  }
  
  .transform-controls {
    gap: 6px;
  }
}


/* 高对比度模式 */
@media (prefers-contrast: more) {
  .image-editor-container {
    border: 2px solid #000;
  }
  
  .dark .image-editor-container {
    border: 2px solid #fff;
  }
  
  .image-editor-header {
    border-bottom: 2px solid #000;
  }
  
  .dark .image-editor-header {
    border-bottom: 2px solid #fff;
  }
  
  .image-editor-controls {
    border-left: 2px solid #000;
  }
  
  .dark .image-editor-controls {
    border-left: 2px solid #fff;
  }
}
</style>