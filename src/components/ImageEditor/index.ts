export { default as ImageEditor } from './ImageEditor.vue'

// 导出类型定义
export interface FilterSettings {
  brightness: number
  contrast: number
  saturate: number
}

export interface ColorAdjustSettings {
  hue: number
  blur: number
  sepia: number
  grayscale: number
}

export interface EffectSettings {
  invert: boolean
  vintage: boolean
  cold: boolean
  warm: boolean
}

export interface AspectRatioOption {
  label: string
  value: string
}

export interface FilterRange {
  min: number
  max: number
  step: number
}

export interface FilterRanges {
  brightness: FilterRange
  contrast: FilterRange
  saturate: FilterRange
}

export interface EditResult {
  canvas: HTMLCanvasElement
  filters: FilterSettings
  colorAdjust: ColorAdjustSettings
  effects: EffectSettings
  originalCanvas?: HTMLCanvasElement
}

// 导出预设配置
export const DEFAULT_FILTER_RANGES: FilterRanges = {
  brightness: { min: 50, max: 150, step: 5 },
  contrast: { min: 50, max: 150, step: 5 },
  saturate: { min: 0, max: 200, step: 10 }
}

export const DEFAULT_ASPECT_RATIOS: AspectRatioOption[] = [
  { label: 'Free Crop', value: 'free' },
  { label: '1:1', value: '1:1' },
  { label: '4:3', value: '4:3' },
  { label: '3:4', value: '3:4' },
  { label: '16:9', value: '16:9' },
  { label: '9:16', value: '9:16' }
]

export const COMMON_ASPECT_RATIOS: AspectRatioOption[] = [
  { label: 'Free Crop', value: 'free' },
  { label: 'Square', value: '1:1' },
  { label: 'Landscape', value: '16:9' },
  { label: 'Portrait', value: '9:16' }
]

// 导出预设效果配置
export const PRESET_EFFECTS = {
  NORMAL: { invert: false, vintage: false, cold: false, warm: false },
  VINTAGE: { invert: false, vintage: true, cold: false, warm: false },
  COLD: { invert: false, vintage: false, cold: true, warm: false },
  WARM: { invert: false, vintage: false, cold: false, warm: true },
  INVERT: { invert: true, vintage: false, cold: false, warm: false }
} as const

export const DEFAULT_COLOR_ADJUST = {
  hue: 0,
  blur: 0,
  sepia: 0,
  grayscale: 0
} as const

// 导出工具函数
export function createFilterString(
  filters: FilterSettings, 
  colorAdjust?: ColorAdjustSettings, 
  effects?: EffectSettings
): string {
  let filterValue = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%)`
  
  if (colorAdjust) {
    if (colorAdjust.hue !== 0) filterValue += ` hue-rotate(${colorAdjust.hue}deg)`
    if (colorAdjust.blur > 0) filterValue += ` blur(${colorAdjust.blur}px)`
    if (colorAdjust.sepia > 0) filterValue += ` sepia(${colorAdjust.sepia}%)`
    if (colorAdjust.grayscale > 0) filterValue += ` grayscale(${colorAdjust.grayscale}%)`
  }
  
  if (effects) {
    if (effects.invert) filterValue += ` invert(100%)`
    if (effects.vintage) filterValue += ` sepia(30%) saturate(120%) contrast(110%)`
    if (effects.cold) filterValue += ` hue-rotate(180deg) saturate(120%)`
    if (effects.warm) filterValue += ` hue-rotate(20deg) saturate(110%) brightness(105%)`
  }
  
  return filterValue
}

export function parseAspectRatio(ratio: string): number | null {
  if (ratio === 'free') return null
  const [width, height] = ratio.split(':').map(Number)
  return width / height
}

export function applyPresetEffect(effects: EffectSettings, preset: keyof typeof PRESET_EFFECTS): EffectSettings {
  return { ...PRESET_EFFECTS[preset] }
}