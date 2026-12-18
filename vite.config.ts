import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'fechas', test: /node_modules[\\/]date-fns/ },
            { name: 'graficos', test: /node_modules[\\/](recharts|d3-[a-z-]+|victory-vendor|es-toolkit|immer|reselect|@reduxjs|react-redux|redux)[\\/]/ },
            { name: 'animacion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['isotipo.svg', 'favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Bio Salud-Oral',
        short_name: 'Bio Salud-Oral',
        description: 'Agenda, historia clínica y recordatorios del Centro Odontológico Bio Salud-Oral.',
        lang: 'es-PE',
        start_url: '/#/app/hoy',
        scope: '/',
        display: 'standalone',
        background_color: '#f1f7f4',
        theme_color: '#0B4D3B',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Solo se precachean las fuentes latinas (la app está en español).
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2'],
        navigateFallback: '/index.html',
        // Recordatorios por Web Push (botones Asistiré / No podré ir).
        importScripts: ['sw-push.js'],
      },
    }),
  ],
})
