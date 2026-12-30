import type { TChallengeStatus, TTier } from '../types'

export const TIERS: Record<TTier, string> = {
	PREMIUM: 'Premium',
	PLUS: 'Premium Plus',
	MAX: 'Premium Max'
}
export const STATUSES: Record<
	TChallengeStatus,
	{ text: string; tone: 'blue' | 'yellow' | 'green' | 'red' | 'grey' }
> = {
	ACTIVE: { text: 'Идёт', tone: 'blue' },
	REVIEW: { text: 'Ждёт проверки', tone: 'yellow' },
	PASSED: { text: 'Выполнен', tone: 'green' },
	FAILED: { text: 'Не выполнен', tone: 'red' },
	STOPPED: { text: 'Остановлен', tone: 'grey' }
}
export const DOUBTS = {
	LATE: 'Еда за три дня или больше записана задним числом',
	SAME: 'Пять дней или больше записана одна и та же еда'
}
