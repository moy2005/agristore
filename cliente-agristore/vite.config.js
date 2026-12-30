import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { publicar } from './publicar/plugin.js'

const sinDiagonal = (direccion) => direccion?.replace(/\/+$/, '')

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Netlify define URL con la dirección principal del sitio
  const sitio = sinDiagonal(env.SITE_URL || (env.NETLIFY && env.URL))
  const compartido = {
    plugins: [react()],
    define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(sitio ?? '') },
    resolve: {
      // jsPDF los trae para convertir HTML en PDF; los reportes se dibujan en SVG y no los usan
      alias: Object.fromEntries(['html2canvas', 'dompurify', 'canvg'].map((nombre) => [nombre, fileURLToPath(new URL('./src/lib/vacio.js', import.meta.url))])),
    },
  }
  return {
    ...compartido,
    // API_ORIGIN y SITE_URL no empiezan por VITE_: se configuran en Netlify
    plugins: [...compartido.plugins, publicar({ sitio, apiOrigin: sinDiagonal(env.API_ORIGIN), conMedicion: Boolean(env.VITE_CLOUDFLARE_ANALYTICS_TOKEN), compartido })],
    server: {
      // Compila la aplicación al arrancar para que la primera visita no espere
      warmup: { clientFiles: ['./src/main.jsx', './src/components/*.jsx', './src/pages/**/*.jsx'] },
      // En desarrollo /api va al servidor local: el navegador ve un solo origen,
      // igual que en producción, y las cookies httpOnly con SameSite=Lax funcionan.
      proxy: {
        '/api': { target: 'http://localhost:4000', changeOrigin: true },
      },
    },
  }
})
