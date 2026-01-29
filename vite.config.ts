import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/tiles': {
          target: 'https://isometric-nyc-tiles.cannoneyed.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/tiles/, '/dzi'),
        },
        '/api/places/textsearch': {
          target: 'https://maps.googleapis.com',
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path, 'http://localhost')
            const query = url.searchParams.get('query') || ''
            return `/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${env.VITE_GOOGLE_MAPS_API_KEY}`
          },
        },
        '/api/places/details': {
          target: 'https://maps.googleapis.com',
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path, 'http://localhost')
            const placeId = url.searchParams.get('place_id') || ''
            const fields = url.searchParams.get('fields') || ''
            return `/maps/api/place/details/json?place_id=${placeId}&fields=${fields}&key=${env.VITE_GOOGLE_MAPS_API_KEY}`
          },
        },
        '/api/places/nearby': {
          target: 'https://maps.googleapis.com',
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path, 'http://localhost')
            const location = url.searchParams.get('location') || ''
            const radius = url.searchParams.get('radius') || '50'
            return `/maps/api/place/nearbysearch/json?location=${location}&radius=${radius}&key=${env.VITE_GOOGLE_MAPS_API_KEY}`
          },
        },
        '/api/places/photo': {
          target: 'https://maps.googleapis.com',
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path, 'http://localhost')
            const photoRef = url.searchParams.get('photo_reference') || ''
            const maxWidth = url.searchParams.get('maxwidth') || '400'
            return `/maps/api/place/photo?photo_reference=${photoRef}&maxwidth=${maxWidth}&key=${env.VITE_GOOGLE_MAPS_API_KEY}`
          },
        },
      },
    },
  }
})
