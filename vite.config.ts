import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from '@vant/auto-import-resolver'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string
}

// https://vite.dev/config/
export default defineConfig({
  // Relative links, so the site works under any sub-path (GitHub Pages: /kelan-sahod-web-app/).
  base: './',

  plugins: [
    vue(),
    // Vant components are imported only where they are used (smaller bundle).
    Components({ resolvers: [VantResolver()], dts: 'types/components.d.ts' }),
  ],

  // Shown in Settings > About
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },

  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
