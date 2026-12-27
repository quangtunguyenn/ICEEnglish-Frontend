import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Kiểm thử chỉ dựng trang phía máy chủ, không cần gom thư viện cho trình duyệt (rất tốn RAM khi chạy nhiều tệp).
const testing = process.argv[1]?.endsWith('.test.js') ?? false

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  ...(testing && { optimizeDeps: { noDiscovery: true, include: [] } }),
  build: {
    manifest: true, // scripts/prerender.mjs cần biết tệp của từng trang
    rolldownOptions: {
      output: {
        // Tách thư viện ít đổi để trình duyệt cache lâu, không tải lại mỗi lần deploy.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'vendor-editor', test: /node_modules[\\/](@tiptap|prosemirror-[^\\/]+|@remirror|linkifyjs|orderedmap|rope-sequence|w3c-keyname|markdown-it|entities|mdurl|uc\.micro|linkify-it)[\\/]/, priority: 20 },
          ],
        },
      },
    },
  },
  server: {
    ...(testing && { ws: false }),
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
