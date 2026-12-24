import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './', // GitHub Pages phục vụ ở /whack-a-mole/, không phải /
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
