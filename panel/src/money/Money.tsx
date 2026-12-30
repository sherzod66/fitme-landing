import { Navigate, useNavigate, useParams } from 'react-router-dom'

import { useStaff } from '../session'
import type { TSection } from '../types'
import { PageHead, Tabs } from '../ui'

import { Invites } from './Invites'
import { PayRules } from './PayRules'
import { Payments } from './Payments'
import { Payouts } from './Payouts'
import { Promo } from './Promo'
import { Tariffs } from './Tariffs'

const TABS = {
	payments: {
		text: 'Платежи',
		hint: 'Все оплаты Premium, программ, планов питания, услуг и тарифов тренеров. Отсюда же возвращают деньги.',
		section: 'payments',
		Page: Payments
	},
	payouts: {
		text: 'Выплаты тренерам',
		hint: 'Сколько тренеры заработали на программах, планах питания и услугах и сколько им ещё не перевели.',
		section: 'payments',
		Page: Payouts
	},
	tariffs: {
		text: 'Тарифы',
		hint: 'Цены и условия Premium и тарифов тренеров. Меняются сразу, без выпуска новой версии приложения.',
		section: 'tariffs',
		Page: Tariffs
	},
	promo: {
		text: 'Промокоды',
		hint: 'Скидка при оплате картой в приложении. На iPhone программы продаёт Apple, там промокоды не действуют.',
		section: 'promo',
		Page: Promo
	},
	invites: {
		text: 'Приглашения',
		hint: 'Дни Premium начисляются сами. Сотрудник проверяет только подозрительные приглашения.',
		section: 'invites',
		Page: Invites
	},
	rules: {
		text: 'Правила',
		hint: 'Выплаты, цены программ, награды за друзей, скидка вернувшимся, цены на iPhone и причины отмены подписки.',
		section: 'payments',
		Page: PayRules
	}
} satisfies Record<string, { section: TSection; [key: string]: unknown }>
type TTab = keyof typeof TABS

export const Money = () => {
	const { rights } = useStaff()
	const navigate = useNavigate()
	const { tab } = useParams()
	const tabs = (Object.keys(TABS) as TTab[]).filter(key => rights[TABS[key].section] !== 'none')
	const pathOf = (key: TTab) => (key === 'payments' ? '/money' : `/money/${key}`)
	const chosen = (tab ?? 'payments') as TTab
	if (!tabs.includes(chosen))
		return (
			<Navigate
				to={tabs.length ? pathOf(tabs[0]) : '/'}
				replace
			/>
		)
	const { hint, Page } = TABS[chosen]
	return (
		<>
			<PageHead
				title='Оплата'
				hint={hint}
			/>
			{tabs.length > 1 && (
				<div className='mb-4'>
					<Tabs
						label='Разделы оплаты'
						value={chosen}
						onChange={value => navigate(pathOf(value))}
						items={tabs.map(value => ({ value, text: TABS[value].text }))}
					/>
				</div>
			)}
			<Page key={chosen} />
		</>
	)
}
