<script lang="ts" setup>
// index.html 中已有绿叶加载界面时不再重复显示
const hasBootScreen = typeof document !== 'undefined' && !!document.getElementById('leaf-boot')
</script>

<template>
  <div v-if="!hasBootScreen" class="loading-screen">
    <div class="loading-container">
      <div class="loading-spinner">
        <div class="spinner-ring"></div>
        <div class="spinner-ring"></div>
        <div class="spinner-ring"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.loading-screen {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: linear-gradient(135deg, #f5f8f5 0%, #eaf4ed 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.3s ease-out;
}

.dark .loading-screen {
  background: linear-gradient(135deg, #0e1411 0%, #13201a 100%);
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
}

/* 主加载动画 */
.loading-spinner {
  position: relative;
  width: 80px;
  height: 80px;
}

.spinner-ring {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 3px solid transparent;
  border-radius: 50%;
  animation: spin 2s linear infinite;
}

.spinner-ring:nth-child(1) {
  border-top-color: #10994f;
  animation-duration: 1.5s;
}

.spinner-ring:nth-child(2) {
  border-right-color: #41d383;
  animation-duration: 2s;
  animation-direction: reverse;
}

.spinner-ring:nth-child(3) {
  border-bottom-color: #7ee8ad;
  animation-duration: 2.5s;
  width: 60px;
  height: 60px;
  top: 10px;
  left: 10px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@keyframes bounce {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1.2);
    opacity: 1;
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .loading-spinner {
    width: 60px;
    height: 60px;
  }
  
  .spinner-ring:nth-child(3) {
    width: 45px;
    height: 45px;
    top: 7.5px;
    left: 7.5px;
  }
  
  .loading-container {
    gap: 1.5rem;
  }
}

/* 减少动画效果（针对偏好减少动画的用户） */
@media (prefers-reduced-motion: reduce) {
  .spinner-ring {
    animation: none;
  }
}
</style>