import { toInput } from '../texts'
import type { TAdCampaign, TAdPlaceName, TAdTotal, TPartnerBonus, TTier } from '../types'

export const PLACES: Record<TAdPlaceName, { name: string; hint: string }> = {
	HOME: { name: 'Главная, баннер', hint: 'Карточка под разделами на главном экране.' },
	CAROUSEL: {
		name: 'Карусель',
		hint: 'Картинка среди карточек, которые сменяют друг друга на главном экране.'
	},
	FOOD: { name: 'Питание, под дневником', hint: 'Карточка после приёмов пищи и воды.' },
	WORKOUT: {
		name: 'Итог тренировки',
		hint: 'Карточка на экране, который открывается после тренировки.'
	}
}
export const PLACE_NAMES = Object.keys(PLACES) as TAdPlaceName[]

export const today = () => toInput(new Date()).slice(0, 10)

export const STATES = {
	ALL: 'Все',
	REVIEW: 'На проверке',
	RUNNING: 'Идут',
	PLANNED: 'Ждут начала',
	PAUSED: 'На паузе',
	OVER: 'Закончились'
}
export type TState = keyof typeof STATES

export const TIER_NAMES: Record<TTier, string> = {
	PREMIUM: 'Premium',
	PLUS: 'Premium Plus',
	MAX: 'Premium Max'
}
export const whoGets = ({ tier, reason }: Pick<TPartnerBonus, 'tier' | 'reason'>) =>
	`${tier === 'MAX' ? TIER_NAMES.MAX : `${TIER_NAMES[tier]} и выше`}${
		reason === 'CHALLENGE' ? ', за челлендж' : ''
	}`

/** Кампания закончилась, а бонус закончился */
export const stateOf = (
	{ status, startsOn, endsOn }: Pick<TAdCampaign, 'status' | 'startsOn' | 'endsOn'>,
	isBonus = false
): {
	text: string
	tone: 'blue' | 'yellow' | 'green' | 'red' | 'grey'
} => {
	if (status === 'REVIEW') return { text: 'На проверке', tone: 'yellow' }
	if (endsOn < today()) return { text: isBonus ? 'Закончился' : 'Закончилась', tone: 'grey' }
	if (status === 'PAUSED') return { text: 'Пауза', tone: 'grey' }
	return startsOn > today()
		? { text: 'Ждёт начала', tone: 'blue' }
		: { text: isBonus ? 'Открыт' : 'Идёт', tone: 'green' }
}

/** Сколько из увидевших нажали, например «2,4%» */
export const rateOf = ({ shows, clicks }: Pick<TAdTotal, 'shows' | 'clicks'>) =>
	shows ? `${((clicks / shows) * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%` : '—'
