import { fileURLToPath } from 'node:url'

const here = path => fileURLToPath(new URL(path, import.meta.url))

/** Цвета и шрифт из утверждённого дизайна панели */
export default {
	content: [here('./index.html'), here('./src/**/*.{ts,tsx}')],
	theme: {
		extend: {
			colors: {
				ink: { DEFAULT: '#0A0A0B', soft: '#5F5F66' },
				ground: '#F3F3F3',
				line: '#E8E8EA',
				accent: { DEFAULT: '#D70C0C', deep: '#B00909' }
			},
			fontFamily: { sans: ['"Onest Variable"', 'system-ui', 'sans-serif'] }
		}
	},
	plugins: []
}
