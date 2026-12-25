import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const CSP = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    'connect-src https://generativelanguage.googleapis.com',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')

export default defineConfig({
    base: '/why-together/',
    // .env에는 개발자의 시험용 키가 있다. 앱 빌드는 그 파일을 읽지 않는다.
    envDir: false,
    plugins: [
      react(),
      {
        name: 'csp',
        apply: 'build',
        transformIndexHtml: () => [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
        ],
      },
    ],
    server: { port: 5173, strictPort: true },
    build: { modulePreload: { polyfill: false } },
    test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'], restoreMocks: true },
})
