import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  // 由 Apifox 导出的 OpenAPI 3.0 文档
  input: 'openapi.json',
  output: 'src/api',
  plugins: ['@hey-api/client-axios'],
});
