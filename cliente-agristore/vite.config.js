import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Genera dist/_redirects para Netlify: /api/* se reenvía al servidor (mismo origen para las
// cookies de sesión) y el resto de rutas sirve index.html. API_ORIGIN no empieza por VITE_,
// así que no entra en el bundle; se configura en las variables de entorno de Netlify.
function redireccionesNetlify(apiOrigin) {
  return {
    name: 'redirecciones-netlify',
    apply: 'build',
    generateBundle() {
      const lineas = []
      if (apiOrigin) {
        lineas.push(`/api/*  ${apiOrigin.replace(/\/+$/, '')}/api/:splat  200`)
      } else {
        this.warn('API_ORIGIN no está definido: el build no reenviará /api al servidor')
      }
      lineas.push('/*  /index.html  200')
      this.emitFile({ type: 'asset', fileName: '_redirects', source: lineas.join('\n') + '\n' })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), redireccionesNetlify(env.API_ORIGIN)],
    resolve: {
      // jsPDF los trae para convertir HTML en PDF; los reportes se dibujan en SVG y no los usan
      alias: Object.fromEntries(['html2canvas', 'dompurify', 'canvg'].map((nombre) => [nombre, fileURLToPath(new URL('./src/lib/vacio.js', import.meta.url))])),
    },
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
