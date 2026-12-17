<script setup lang="ts">
import {computed} from "vue";
import {useConfigStore} from "@/stores/config";
import {useSite, faIcon} from "@/composables/useSite";
import BrandMark from "@/components/Leaf/BrandMark.vue";

const configStore = useConfigStore()
const {app, description, friendLinks} = useSite()

const year = computed(() => new Date((app.value.timestamp || Date.now() / 1000) * 1000).getFullYear())
const pages = computed<any[]>(() => configStore.pages || [])

function pageLink(page: any): {to?: string, href?: string} {
  if (page.type === 'external' && page.url) return {href: page.url}
  return {to: `/pages/${page.slug}`}
}
</script>

<template>
  <footer class="relative z-[1] shrink-0 w-full border-t border-leaf-900/[.06] bg-white/60 dark:border-white/[.06] dark:bg-black/10">
    <div class="mx-auto w-full max-w-6xl px-6 py-10">
      <div class="flex flex-col gap-8 md:flex-row md:justify-between">
        <div class="max-w-sm space-y-3">
          <BrandMark size="sm"/>
          <p v-if="description" class="text-sm leading-relaxed text-gray-500 dark:text-gray-400">{{ description }}</p>
        </div>

        <div class="grid grid-cols-2 gap-8 sm:gap-16">
          <div v-if="pages.length">
            <h4 class="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{{ $t('Pages') }}</h4>
            <ul class="space-y-2 text-sm">
              <li v-for="page in pages" :key="page.id">
                <a v-if="pageLink(page).href" :href="pageLink(page).href" target="_blank" rel="noopener"
                   class="inline-flex items-center gap-2 text-gray-500 hover:text-leaf-600 dark:text-gray-400 dark:hover:text-leaf-300">
                  <FontAwesomeIcon v-if="page.icon" :icon="faIcon(page.icon)" class="w-3.5 opacity-70"/>{{ page.name }}
                </a>
                <RouterLink v-else :to="pageLink(page).to!"
                   class="inline-flex items-center gap-2 text-gray-500 hover:text-leaf-600 dark:text-gray-400 dark:hover:text-leaf-300">
                  <FontAwesomeIcon v-if="page.icon" :icon="faIcon(page.icon)" class="w-3.5 opacity-70"/>{{ page.name }}
                </RouterLink>
              </li>
            </ul>
          </div>

          <div v-if="friendLinks.length">
            <h4 class="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{{ $t('Friend Links') }}</h4>
            <ul class="space-y-2 text-sm">
              <li v-for="link in friendLinks" :key="link.url!">
                <a :href="link.url!" target="_blank" rel="noopener"
                   class="text-gray-500 hover:text-leaf-600 dark:text-gray-400 dark:hover:text-leaf-300">{{ link.name || link.url }}</a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="mt-10 flex flex-col gap-2 border-t border-leaf-900/[.06] pt-6 text-xs text-gray-400 dark:border-white/[.06] dark:text-gray-500 md:flex-row md:items-center md:justify-between">
        <div>{{ $t('Copyright', {year, name: app.name}) }}</div>
        <div class="flex flex-wrap gap-x-4 gap-y-1">
          <a v-if="app.icp_no" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener" class="hover:text-leaf-600">{{ app.icp_no }}</a>
          <a v-if="app.psb_no" href="https://beian.mps.gov.cn/" target="_blank" rel="noopener" class="hover:text-leaf-600">{{ app.psb_no }}</a>
        </div>
      </div>
    </div>
  </footer>
</template>
