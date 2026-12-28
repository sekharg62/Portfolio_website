import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      // the portfolio, plus standalone design demos at /coconut/, /bookshop/, /perfume/, /train/, /saree/, /music/, /flat/, /watch/, /tea/ and /jewellery/
      input: {
        main: page('./index.html'),
        coconut: page('./coconut/index.html'),
        bookshop: page('./bookshop/index.html'),
        perfume: page('./perfume/index.html'),
        train: page('./train/index.html'),
        saree: page('./saree/index.html'),
        music: page('./music/index.html'),
        flat: page('./flat/index.html'),
        watch: page('./watch/index.html'),
        tea: page('./tea/index.html'),
        jewellery: page('./jewellery/index.html'),
      },
    },
  },
})
