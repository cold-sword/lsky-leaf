<script setup lang="ts">
import Layout from "@/components/Layout.vue";
import Content from "@/components/Content.vue";
import LeafMark from "@/components/Leaf/LeafMark.vue";
import {useRoute, useRouter} from "vue-router";
import {onMounted, ref, watch} from "vue";
import {NSpin, useMessage} from "naive-ui";
import {getPagesBySlug, type GetPagesBySlugResponse} from "@/api";
import {useI18n} from "vue-i18n";
import { marked } from 'marked';

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()
const loading = ref(true)
const page = ref<GetPagesBySlugResponse['data']>()

const fetchPageData = async (slug: string) => {
  loading.value = true
  try {
    const result = await getPagesBySlug({path: {slug}})
    page.value = result.data?.data
    window.document.title = page.value?.title + " - " + window.document.title
  } catch (error) {
    router.push('/404').then(() => {
      message.error(t('Page Not Found'))
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchPageData(route.params?.slug as string || '')
})

// 监听路由参数变化，重新获取页面数据
watch(() => route.params?.slug, (newSlug) => {
  if (newSlug) {
    fetchPageData(newSlug as string)
  }
}, { immediate: false })
</script>

<template>
  <Layout
    :header-title="page?.title || ''"
    :toggle-header="false"
    show-footer
  >
    <Content>
      <div v-if="loading" class="flex w-full grow items-center justify-center py-24">
        <NSpin size="small" description="loading..."/>
      </div>
      <div v-else class="w-full px-4 py-8 md:py-12">
        <div class="leaf-card mx-auto w-full max-w-4xl overflow-hidden px-5 py-8 sm:px-10 md:px-14 md:py-12">
          <div class="mb-8 flex items-center gap-3 border-b border-leaf-500/15 pb-6">
            <LeafMark class="text-[34px]"/>
            <h1 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50 md:text-3xl">{{ page?.title }}</h1>
          </div>
          <article
            class="leaf-prose prose dark:prose-invert max-w-none overflow-x-auto prose-img:mx-auto prose-headings:font-bold"
            v-html="marked.parse(page!.content.toString())"
          ></article>
        </div>
      </div>
    </Content>
  </Layout>
</template>

<style scoped>
.prose :deep(img) {
  max-width: 100%;
  height: auto;
  display: block;
  margin: 1rem auto;
}

.prose :deep(a) {
  color: #10994f;
  text-decoration: underline;
  text-decoration-color: rgba(16, 153, 79, .35);
  text-underline-offset: 3px;
}
.dark .prose :deep(a) { color: #7ee8ad; text-decoration-color: rgba(126, 232, 173, .35); }
.prose :deep(h2), .prose :deep(h3) { color: #14532d; }
.dark .prose :deep(h2), .dark .prose :deep(h3) { color: #d9f5e5; }
.prose :deep(blockquote) {
  border-left-color: #41d383;
  background: rgba(65, 211, 131, .08);
  border-radius: 0 12px 12px 0;
  padding: .4em 1em;
  font-style: normal;
}
.prose :deep(img) { border-radius: 14px; }

.prose :deep(table) {
  border-collapse: collapse;
  width: 100%;
}

.prose :deep(table td),
.prose :deep(table th) {
  border: 1px solid rgba(65, 211, 131, .22);
  padding: 8px;
}

.prose :deep(pre) {
  background-color: rgba(16, 70, 40, .06);
  border-radius: 14px;
  padding: 1rem;
  overflow-x: auto;
}

.prose :deep(code) {
  background-color: rgba(65, 211, 131, .12);
  padding: 0.2em 0.4em;
  border-radius: 6px;
}

.dark .prose :deep(pre) {
  background-color: #282c34;
}

.dark .prose :deep(code) {
  background-color: rgba(110, 118, 129, 0.4);
}
</style>