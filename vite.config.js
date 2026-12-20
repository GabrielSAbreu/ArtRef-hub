import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const unsplashKey = env.VITE_UNSPLASH_ACCESS_KEY || env.UNSPLASH_ACCESS_KEY
  const pixabayKey = env.VITE_PIXABAY_API_KEY || env.PIXABAY_API_KEY

  const pixabayProxy = {
    target: 'https://pixabay.com',
    changeOrigin: true,
    rewrite: (path) => {
      const url = new URL(path, 'http://artref-hub.local')
      url.pathname = '/api/'
      if (pixabayKey) url.searchParams.set('key', pixabayKey)
      return `${url.pathname}${url.search}`
    },
  }

  const unsplashProxy = {
    target: 'https://api.unsplash.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/unsplash/, ''),
    headers: unsplashKey ? { Authorization: `Client-ID ${unsplashKey}` } : {},
  }

  return {
  plugins: [react()],
  server: {
    proxy: {
      '/api/unsplash': unsplashProxy,
      '/api/pixabay': pixabayProxy,
      '/api/openverse': {
        target: 'https://api.openverse.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/openverse/, ''),
      },
      '/api/met': {
        target: 'https://collectionapi.metmuseum.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/met/, ''),
      },
    },
  },
  preview: {
    proxy: {
      '/api/unsplash': unsplashProxy,
      '/api/pixabay': pixabayProxy,
      '/api/openverse': {
        target: 'https://api.openverse.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/openverse/, ''),
      },
      '/api/met': {
        target: 'https://collectionapi.metmuseum.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/met/, ''),
      },
    },
  },
  }
})
