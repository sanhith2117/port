import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        about: resolve(__dirname, 'about.html'),
        contact: resolve(__dirname, 'contact.html'),
        garuda: resolve(__dirname, 'garuda.html'),
        phenopredict: resolve(__dirname, 'phenopredict.html'),
        quizforge: resolve(__dirname, 'quizforge.html'),
        sherlock: resolve(__dirname, 'sherlock.html')
      }
    }
  }
})
