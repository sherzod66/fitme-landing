import react from '@vitejs/plugin-react'
import autoprefixer from 'autoprefixer'
import { fileURLToPath } from 'node:url'
import tailwindcss from 'tailwindcss'
import { defineConfig } from 'vite'

/** Веб-панель сотрудников. Собирается отдельно от сайта и живёт по своему адресу */
export default defineConfig({
	root: 'panel',
	envDir: '..',
	plugins: [react()],
	css: {
		postcss: {
			plugins: [
				tailwindcss({
					config: fileURLToPath(new URL('./panel/tailwind.config.js', import.meta.url))
				}),
				autoprefixer()
			]
		}
	},
	server: { port: 3200, strictPort: true },
	preview: { port: 3200, strictPort: true },
	build: {
		outDir: '../dist-panel',
		emptyOutDir: true,
		rollupOptions: {
			output: {
				manualChunks: {
					react: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query']
				}
			}
		}
	}
})
