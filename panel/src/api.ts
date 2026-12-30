import type { TStaff } from './types'

const API: string = import.meta.env.VITE_PUBLIC_API_URL
/** Картинки лежат на том же сервере, но не под /api */
const FILES = API.replace(/\/api\/?$/, '/uploads')

export const fileUrl = (path?: string | null) =>
	!path ? null : /^https?:/.test(path) ? path : FILES + path

const MESSAGES: Record<string, string> = {
	'You have no rights': 'У вашей роли нет доступа к этому действию.',
	'Invalid OTP': 'Код не подходит. Проверьте последнее письмо или запросите новый код.',
	'Staff member already exists': 'Сотрудник с такой почтой уже есть.',
	'Change the role in the app first':
		'Этот сотрудник входит как главный администратор приложения. Сначала смените его роль в приложении.',
	'Administrator is changed in the app':
		'Это администратор приложения. Его аккаунт меняется только в самом приложении.',
	'Administrator cannot be deleted': 'Аккаунт администратора удалить нельзя.',
	'Subscription not found':
		'Подписка не найдена. Подписку, купленную через Apple, отменяет только сам человек.',
	'Only FIT.ME programs can be free': 'Бесплатными бывают только программы FIT.ME.',
	'Only FIT.ME programs can be edited': 'Тексты программ тренеров меняет сам тренер.',
	'Only FIT.ME programs can be published': 'Программы тренеров публикует сам тренер.',
	'Uzbek title is required': 'Сначала заполните название на узбекском.',
	'Name is required': 'Заполните название на русском и узбекском.',
	'Nutrients exceed 100 g': 'Белков, жиров и углеводов вместе больше 100 г. Проверьте числа.',
	'Category is not empty': 'В категории ещё есть материалы. Сначала перенесите или удалите их.',
	'Category tree is too deep': 'Подкатегорию нельзя вложить в другую подкатегорию.',
	'Category not found': 'Выберите категорию.',
	'Phone number is not valid': 'Введите номер полностью, например +998 90 123 45 67.',
	'Only images are allowed': 'Подходят только картинки: JPG, PNG или WebP.',
	'File too large': 'Файл больше 10 МБ. Выберите картинку поменьше.'
}

export class ApiError extends Error {
	constructor(
		public status: number,
		public code: string,
		public data: { retryIn?: number; attemptsLeft?: number } = {}
	) {
		super(toText(status, code))
	}
}

const toText = (status: number, code: string) => {
	if (MESSAGES[code]) return MESSAGES[code]
	if (status === 0) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
	if (status === 403) return MESSAGES['You have no rights']
	if (status === 404) return 'Не найдено. Возможно, это уже удалили.'
	if (status === 429) return 'Слишком много попыток. Подождите немного и попробуйте снова.'
	if (status === 400) return 'Проверьте, всё ли заполнено верно.'
	return 'Не получилось. Попробуйте ещё раз.'
}

let onSignedOut = () => {}
/** Сеанс закрыт: сервер ответил 401 на любой запрос */
export const setSignedOutHandler = (handler: () => void) => (onSignedOut = handler)

type TQuery = Record<string, string | number | undefined>

export const request = async <T>(
	method: string,
	path: string,
	{ body, query }: { body?: unknown; query?: TQuery } = {}
): Promise<T> => {
	const params = new URLSearchParams()
	for (const [key, value] of Object.entries(query ?? {}))
		if (value !== undefined && value !== '') params.set(key, String(value))
	const isFile = body instanceof FormData
	let response: Response
	try {
		response = await fetch(`${API}/panel${path}${params.size ? `?${params}` : ''}`, {
			method,
			credentials: 'include',
			headers: {
				'X-Panel': '1',
				...(body && !isFile ? { 'Content-Type': 'application/json' } : {})
			},
			body: isFile ? body : body ? JSON.stringify(body) : undefined
		})
	} catch {
		throw new ApiError(0, '')
	}
	const data = await response.json().catch(() => null)
	if (!response.ok) {
		if (response.status === 401) onSignedOut()
		const message = Array.isArray(data?.message) ? data.message[0] : data?.message
		throw new ApiError(response.status, String(message ?? ''), data ?? {})
	}
	return data as T
}

export const get = <T>(path: string, query?: TQuery) => request<T>('GET', path, { query })
export const post = <T>(path: string, body?: unknown) => request<T>('POST', path, { body })
export const put = <T>(path: string, body?: unknown) => request<T>('PUT', path, { body })
export const patch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body })
export const remove = <T>(path: string) => request<T>('DELETE', path)

export const uploadPhoto = async (file: File) => {
	const body = new FormData()
	body.append('file', file)
	return (await post<{ url: string }>('/photo', body)).url
}

export const getMe = () => get<TStaff>('/auth/me')
