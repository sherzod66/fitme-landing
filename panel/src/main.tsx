import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'

import { App } from './App'
import { ApiError } from './api'
import './index.css'

const client = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 30_000,
			// Отказ по правам или «не найдено» от повтора не изменится
			retry: (count, error) =>
				count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500)
		}
	}
})

// С таким маршрутизатором страница может остановить уход, пока правки не сохранены
const router = createBrowserRouter([{ path: '*', element: <App /> }])

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<QueryClientProvider client={client}>
			<RouterProvider router={router} />
		</QueryClientProvider>
		<Toaster
			position='top-center'
			toastOptions={{ style: { borderRadius: 12, maxWidth: 420 }, duration: 5000 }}
		/>
	</StrictMode>
)
