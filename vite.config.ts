import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base:'/auto-diag/', 
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Лёгкая сборка: без source maps и без подсчёта gzip-размеров, которые занимают память и время.
  build: {
    sourcemap: false,
    reportCompressedSize: false,
  },
  css: {
    devSourcemap: false,
  },
  plugins: [
    {
      name: 'vibecraft-preview',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          response.setHeader('X-Robots-Tag', 'noindex, nofollow')
          if (request.method === 'GET' && request.url === '/api/health') {
            response.setHeader('Access-Control-Allow-Origin', '*')
            response.setHeader('Cache-Control', 'no-store')
          }
          next()
        })
      },
    },
    tailwindcss(),
    tanstackStart({
      importProtection: { behavior: 'error', client: { files: ['**/*.server.*', '**/server/**'] } },
    }),
    nitro({ preset: 'static' }),
    react(),
  ],
  server: {
    host: '0.0.0.0',
    port: 8080,
    strictPort: true,
    // Публичное имя хоста передаёт прокси предпросмотра.
    allowedHosts: true,
    cors: false,
    // Опрос файлов раз в секунду и игнорирование служебных каталогов: сборка и серверные
    // артефакты (.output, .nitro, .tanstack) не вызывают повторных перезапусков dev-сервера.
    watch: {
      usePolling: true,
      interval: 1000,
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/.output/**',
        '**/.nitro/**',
        '**/.tanstack/**',
        '**/dist/**',
        '**/coverage/**',
      ],
    },
    // HMR-канал Vite — WebSocket. В целевой среде WebSocket недоступен, а разрыв
    // такого соединения в клиенте Vite вызывает location.reload() у страницы превью.
    // Отключаем канал: страница не перезагружается сама, а обновления подхватываются
    // при ручном обновлении.
    ws: false,
  },
})
