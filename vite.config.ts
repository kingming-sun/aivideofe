import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths";
import { traeBadgePlugin } from 'vite-plugin-trae-solo-badge';

// https://vite.dev/config/
export default defineConfig({
  build: {
    sourcemap: 'hidden',
  },
  css: {
    preprocessorOptions: {
      less: {
        javascriptEnabled: true,
        modifyVars: {
          '@primary-color': '#6C5CE7',
          '@link-color': '#6C5CE7',
          '@border-radius-base': '10px',
          '@border-radius-sm': '8px',
          '@font-family': '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
          '@text-color': '#1F2329',
          '@text-color-secondary': '#6B7280',
          '@heading-color': '#111827',
          '@layout-body-background': '#F5F6FB',
          '@layout-sider-background': '#FFFFFF',
          '@component-background': '#FFFFFF',
          '@success-color': '#16A34A',
          '@error-color': '#EF4444',
          '@warning-color': '#F59E0B',
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  plugins: [
    react({
      babel: {
        plugins: [
          'react-dev-locator',
        ],
      },
    }),
    traeBadgePlugin({
      variant: 'dark',
      position: 'bottom-right',
      prodOnly: true,
      clickable: true,
      clickUrl: 'https://www.trae.ai/solo?showJoin=1',
      autoTheme: true,
      autoThemeTarget: '#root'
    }), 
    tsconfigPaths()
  ],
})
