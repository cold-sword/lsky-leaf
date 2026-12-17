import {ref} from "vue";

/**
 * 首屏过场的共享状态（HomeView 写入，LeafField 读取）
 * progress：0 = 首屏，1 = 已到第二屏；过场期间由滚动位置实时驱动
 */
export const heroSceneProgress = ref(0)
// 是否启用首屏过场（减少动态效果时关闭）
export const heroSceneEnabled = ref(false)
