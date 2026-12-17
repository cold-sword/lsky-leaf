import {ConfigEnv, defineConfig, loadEnv} from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import viteCompression from 'vite-plugin-compression';
import { visualizer } from 'rollup-plugin-visualizer';

// https://vitejs.dev/config/
export default ({ mode }: ConfigEnv) => {
  const env = loadEnv(mode, process.cwd())

  return defineConfig({
    build: {
      chunkSizeWarningLimit: 1000, // 设置警告阈值为 1000 kB
      minify: 'terser', // 使用terser进行更强的压缩
      terserOptions: {
        compress: {
          drop_console: true, // 移除console语句
          drop_debugger: true, // 移除debugger语句
        },
      },
    },
    server: {
      proxy: {
        '/api/v2': {
          target: env.VITE_APP_API_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/v2/, ''),
        },
      }
    },
    plugins: [
      vue(),
      // CF Pages 会自动压缩，默认不再生成 .gz（需要时设置 VITE_GZIP=true）
      viteCompression({
        verbose: false,
        disable: env.VITE_GZIP !== 'true',
        threshold: 10240,
        algorithm: 'gzip',
        ext: '.gz',
      }),
      visualizer({
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    }
  })
}
