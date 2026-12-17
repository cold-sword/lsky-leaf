<script lang="ts" setup>
import {computed, type PropType} from "vue";
import {type AdModule, useSite} from "@/composables/useSite";
import AdSlot from "@/components/Leaf/AdSlot.vue";

const props = defineProps({
  id: {type: String, default: ''},
  eyebrow: {type: String, default: ''},
  title: {type: String, default: ''},
  description: {type: String, default: ''},
  // 对应 XTheme 的广告模块
  adModule: {type: String as PropType<AdModule>, default: undefined},
  align: {type: String as PropType<'center' | 'left'>, default: 'center'},
})

const {ad} = useSite()
const leftAd = computed(() => (props.adModule ? ad(props.adModule, 'left') : null))
const rightAd = computed(() => (props.adModule ? ad(props.adModule, 'right') : null))
const hasAds = computed(() => !!(leftAd.value || rightAd.value))
</script>

<template>
  <section :id="props.id || undefined" class="relative py-16 md:py-24">
    <div class="mx-auto w-full px-6" :class="hasAds ? 'max-w-[90rem]' : 'max-w-6xl'">
      <div :class="hasAds ? 'grid gap-8 xl:grid-cols-[13rem_minmax(0,1fr)_13rem]' : ''">
        <!-- 左侧广告（宽屏在侧边，窄屏排在内容下方） -->
        <div v-if="hasAds" class="order-2 xl:order-1">
          <AdSlot v-if="leftAd" :ad="leftAd" class="xl:sticky xl:top-24"/>
        </div>

        <div class="order-1 min-w-0 xl:order-2" :class="hasAds ? 'xl:px-4' : ''">
          <header
            v-if="props.title"
            class="mb-10 md:mb-14"
            :class="props.align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'"
          >
            <span v-if="props.eyebrow" class="leaf-eyebrow mb-4">
              <span class="h-1.5 w-1.5 rounded-full bg-leaf-500"></span>{{ props.eyebrow }}
            </span>
            <h2 class="leaf-section-title">{{ props.title }}</h2>
            <p v-if="props.description" class="leaf-section-desc">{{ props.description }}</p>
          </header>
          <slot/>
        </div>

        <div v-if="hasAds" class="order-3">
          <AdSlot v-if="rightAd" :ad="rightAd" class="xl:sticky xl:top-24"/>
        </div>
      </div>
    </div>
  </section>
</template>
