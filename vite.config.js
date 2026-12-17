import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The built page refuses to submit forms anywhere, even if the script fails.
// It is added only to the build, because the dev server needs inline scripts.
const CSP =
  "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "font-src https://fonts.gstatic.com; script-src 'self' https://static.cloudflareinsights.com; " +
  "connect-src 'self' https://cloudflareinsights.com; form-action 'none'; base-uri 'none'"

const securityPolicy = {
  name: 'security-policy',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
}

// https://vite.dev/config/
export default defineConfig({
  // Served from GitHub Pages under the repo's name.
  base: '/odin-cv-application/',
  plugins: [react(), securityPolicy],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.js'],
  },
})
