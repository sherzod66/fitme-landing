import type {
	TCheck,
	TJournalRow,
	TLanguage,
	TLevel,
	TPosition,
	TPremiumSource,
	TRole,
	TSection,
	TText
} from './types'

export const POSITIONS: Record<TPosition, string> = {
	SUPER_ADMIN: 'Супер-админ',
	ADMIN: 'Админ',
	MODERATOR: 'Модератор',
	COORDINATOR: 'Координатор',
	FINANCE: 'Финансы'
}
export const POSITION_HINTS: Record<TPosition, string> = {
	SUPER_ADMIN: 'Владелец: доступно всё, в том числе цены и права сотрудников',
	ADMIN: 'Ведёт людей, тренеров, программы и рекламу. Цены не меняет',
	MODERATOR: 'Проверяет тренеров, программы и базы. Платежей не видит',
	COORDINATOR: 'Помогает людям и тренерам. Смотрит, но ничего не меняет',
	FINANCE: 'Работает с платежами и выплатами'
}
export const SECTION_NAMES: Record<TSection, string> = {
	staff: 'Сотрудники и доступы',
	users: 'Пользователи',
	trainers: 'Тренеры и проверка',
	programs: 'Программы и базы',
	marathons: 'Марафоны и челлендж',
	payments: 'Платежи и выплаты',
	ads: 'Реклама и партнёры',
	settings: 'Настройки и цены',
	journal: 'Журнал'
}
export const LEVELS: Record<TLevel, string> = { full: 'полный', view: 'просмотр', none: 'нет' }
export const ROLES: Record<TRole, string> = {
	USER: 'Спортсмен',
	TRAINER: 'Тренер',
	ADMIN: 'Администратор приложения',
	SUPERADMIN: 'Главный администратор приложения'
}
export const SOURCES: Record<TPremiumSource, string> = {
	PAYME: 'Payme',
	APPLE: 'Apple',
	ADMIN: 'выдан сотрудником',
	ONBOARDING: 'подарок за знакомство',
	OTHER: 'источник неизвестен'
}
export const CHECKS: Record<TCheck, string> = {
	NONE: 'Не проверен',
	WAITING: 'Ждёт проверки',
	APPROVED: 'Проверен',
	REJECTED: 'Отклонён'
}
export const LANGUAGES: Record<TLanguage, string> = {
	ru: 'Русский',
	uz: 'Özbekça',
	en: 'English'
}
export const GOALS: Record<string, string> = {
	LOSE: 'Снизить вес',
	GAIN: 'Набрать мышечную массу',
	MAINTAIN: 'Поддерживать форму',
	STRENGTH: 'Стать сильнее и выносливее'
}
/** Где человек видит текст */
export const PLACES = {
	SIGN_IN: 'Вход и анкета',
	HELP: 'Знакомство с FIT.ME',
	HOME: 'Главный экран и каталоги',
	WORKOUT: 'Тренировки',
	NUTRITION: 'Питание',
	PROFILE: 'Профиль',
	STUDENTS: 'Тренер и ученики',
	MANAGE: 'Управление',
	PAYMENT: 'Оплата',
	COMMON: 'Разные экраны'
}
export const LEVEL_NAMES: Record<string, string> = {
	NEWBIE: 'Начинающий',
	EXPERIENCED: 'Средний',
	ADVANCED: 'Продвинутый'
}
export const COMPLAINT_REASONS: Record<string, string> = {
	RUDE: 'Грубость',
	DANGEROUS: 'Опасные советы',
	SPAM: 'Спам',
	PAY_OUTSIDE: 'Просит платить мимо приложения',
	WRONG_CONTENT: 'Неверное содержание',
	OTHER: 'Другое'
}

const ACTIONS: Record<string, string> = {
	'staff.create': 'Добавлен сотрудник',
	'staff.update': 'Изменена карточка сотрудника',
	'staff.enable': 'Доступ сотрудника включён',
	'staff.disable': 'Доступ сотрудника отключён',
	'staff.reset': 'Вход сотрудника сброшен',
	'staff.signIn': 'Вход в панель',
	'staff.newDevice': 'Вход в панель с нового устройства',
	'staff.locked': 'Вход закрыт на 15 минут после пяти неверных кодов',
	'premium.grant': 'Выдан Premium',
	'premium.close': 'Закрыт Premium',
	'premium.stopRenewal': 'Отключено автопродление',
	'user.block': 'Аккаунт заблокирован',
	'user.unblock': 'Аккаунт разблокирован',
	'user.role': 'Изменена роль',
	'user.remove': 'Аккаунт удалён по просьбе человека',
	'trainer.approve': 'Тренер проверен',
	'trainer.reject': 'Анкета тренера отклонена',
	'trainer.uncheck': 'Снята отметка «Проверен»',
	'trainer.hide': 'Тренер убран из каталога',
	'trainer.show': 'Тренер возвращён в каталог',
	'plan.free': 'Открыта без подписки',
	'plan.premium': 'Доступ только с Premium',
	'plan.publish': 'Публикация в каталоге',
	'plan.draft': 'Возврат в черновики',
	'plan.hide': 'Скрытие из каталога',
	'plan.show': 'Возврат в каталог',
	'plan.texts': 'Изменены тексты',
	'plan.create': 'Составление',
	'plan.update': 'Изменён состав',
	'ad.create': 'Добавлена реклама',
	'ad.update': 'Изменена реклама',
	'ad.remove': 'Удалена реклама',
	'text.update': 'Исправлен текст приложения',
	'text.reset': 'Возвращён исходный текст',
	'material.create': 'Добавление',
	'material.update': 'Изменение',
	'material.remove': 'Удаление',
	'complaint.resolve': 'Жалоба разобрана',
	'complaint.reopen': 'Жалоба возвращена в работу'
}
const TARGETS: Record<string, string> = {
	WORKOUT_PLAN: 'программа',
	NUTRITION_PLAN: 'план питания',
	EXERCISE: 'упражнение',
	PRODUCT: 'продукт',
	CATEGORY: 'категория',
	FITNESS_GUIDE: 'статья',
	APP_TEXT: 'текст'
}

export const actionText = ({ action }: TJournalRow) => ACTIONS[action] ?? action

export const targetText = ({ targetType, targetName }: TJournalRow) => {
	if (targetName) {
		const kind = TARGETS[targetType ?? '']
		return kind ? `${kind} «${targetName}»` : targetName
	}
	return targetType === 'USER' ? 'удалённый аккаунт' : '—'
}

/** Подробности записи: срок Premium, прежнее и новое значение */
export const detailsText = ({ action, details }: TJournalRow) => {
	if (!details) return null
	if (action === 'premium.grant') return days(Number(details.days))
	if (action === 'staff.create') return POSITIONS[details.position as TPosition]
	const role = details.role as { from: TRole; to: TRole } | undefined
	if (role) return `${ROLES[role.from]} → ${ROLES[role.to]}`
	if (action.startsWith('text.')) {
		const { before, after } = details as Record<string, Partial<Record<TLanguage, string>>>
		return (Object.keys(LANGUAGES) as TLanguage[])
			.filter(code => before[code] !== after[code])
			.map(code => `${LANGUAGES[code]}: ${after[code] ?? 'исходный'}`)
			.join('\n')
	}
	if (action !== 'staff.update') return null
	const names: Record<string, (value: unknown) => string> = {
		name: value => `имя: ${value}`,
		phoneNumber: value => (value ? `телефон: ${value}` : 'телефон убран'),
		position: value => `роль: ${POSITIONS[value as TPosition]}`,
		canAddStaff: value =>
			value ? 'может добавлять сотрудников' : 'больше не добавляет сотрудников'
	}
	return Object.entries(details as Record<string, { to: unknown }>)
		.map(([key, { to }]) => names[key]?.(to))
		.filter(Boolean)
		.join(', ')
}

export const plural = (count: number, one: string, few: string, many: string) => {
	const tens = Math.abs(count) % 100
	const ones = tens % 10
	if (tens > 10 && tens < 20) return many
	return ones === 1 ? one : ones > 1 && ones < 5 ? few : many
}
export const days = (count: number) => `${count} ${plural(count, 'день', 'дня', 'дней')}`
export const number = (value: number) => value.toLocaleString('ru-RU')
export const money = (value: string | number, currency = 'UZS') =>
	`${number(Number(value))} ${currency === 'UZS' ? 'сум' : currency}`

export const nameOf = (text?: TText | null) => text?.ru || text?.uz || text?.en || 'Без названия'

const zone = { timeZone: 'Asia/Tashkent' }
const format = (options: Intl.DateTimeFormatOptions) => {
	const formatter = new Intl.DateTimeFormat('ru-RU', { ...zone, ...options })
	return (value?: string | null) => (value ? formatter.format(new Date(value)) : '—')
}
export const date = format({ day: 'numeric', month: 'long', year: 'numeric' })
export const shortDate = format({ day: 'numeric', month: 'short', year: 'numeric' })
const time = format({ hour: '2-digit', minute: '2-digit' })
export const dateTime = (value?: string | null) =>
	value ? `${shortDate(value)}, ${time(value)}` : '—'

/** «сегодня, 09:12», «вчера», «5 дней назад» */
export const ago = (value?: string | null) => {
	if (!value) return 'нет данных'
	const dayOf = (moment: Date) =>
		Date.parse(new Intl.DateTimeFormat('sv-SE', zone).format(moment)) / 86_400_000
	const passed = dayOf(new Date()) - dayOf(new Date(value))
	if (passed <= 0) return `сегодня, ${time(value)}`
	if (passed === 1) return 'вчера'
	return passed < 30 ? `${days(passed)} назад` : shortDate(value)
}

export const deviceText = (userAgent?: string | null) => {
	if (!userAgent) return 'Неизвестный браузер'
	const browser = /Edg\//.test(userAgent)
		? 'Edge'
		: /YaBrowser/.test(userAgent)
			? 'Яндекс Браузер'
			: /OPR\//.test(userAgent)
				? 'Opera'
				: /Firefox|FxiOS/.test(userAgent)
					? 'Firefox'
					: /Chrome|CriOS/.test(userAgent)
						? 'Chrome'
						: /Safari/.test(userAgent)
							? 'Safari'
							: 'Браузер'
	const system = /iPhone|iPad/.test(userAgent)
		? 'iPhone'
		: /Android/.test(userAgent)
			? 'Android'
			: /Windows/.test(userAgent)
				? 'Windows'
				: /Mac OS/.test(userAgent)
					? 'Mac'
					: /Linux/.test(userAgent)
						? 'Linux'
						: ''
	return system ? `${browser}, ${system}` : browser
}
