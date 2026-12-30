import { Plus } from 'lucide-react'

import { useCounters, useList } from '../hooks'
import { useCanEdit } from '../session'
import { ButtonLink, PageHead, Tabs } from '../ui'

import { Bonuses } from './Bonuses'
import { Campaigns } from './Campaigns'
import { OwnCards } from './OwnCards'
import { Partners } from './Partners'
import { Places } from './Places'

const TABS = {
	CAMPAIGNS: 'Кампании',
	BONUSES: 'Бонусы',
	PLACES: 'Места показа',
	PARTNERS: 'Партнёры',
	PROMO: 'Промокоды',
	OWN: 'Карточки FIT.ME'
}
type TTab = keyof typeof TABS

export const Ads = () => {
	const canEdit = useCanEdit('ads')
	const counters = useCounters()
	const bonuses = counters?.bonuses ?? 0
	const waiting = { CAMPAIGNS: (counters?.ads ?? 0) - bonuses, BONUSES: bonuses }
	const { filter, change } = useList<TTab>('CAMPAIGNS')
	return (
		<>
			<PageHead
				title='Реклама и партнёры'
				hint={
					filter === 'BONUSES'
						? 'Скидки и посещения залов, за которые люди выбирают Plus и Max.'
						: 'Рекламу партнёров видят все, и с Premium тоже. В приложении на ней всегда стоит пометка «Реклама · партнёр».'
				}
				action={
					canEdit &&
					(filter === 'CAMPAIGNS' || filter === 'BONUSES') && (
						<ButtonLink
							look='main'
							to={filter === 'BONUSES' ? '/ads/bonuses/new' : '/ads/new'}
						>
							<Plus size={18} />
							{filter === 'BONUSES' ? 'Новый бонус' : 'Новая кампания'}
						</ButtonLink>
					)
				}
			/>
			<div className='mb-4'>
				<Tabs<TTab>
					label='Разделы рекламы'
					value={filter}
					onChange={value => change({ filter: value, search: undefined, state: undefined })}
					items={Object.entries(TABS).map(([value, text]) => ({
						value: value as TTab,
						text,
						count: waiting[value as keyof typeof waiting] || undefined
					}))}
				/>
			</div>
			{filter === 'BONUSES' ? (
				<Bonuses />
			) : filter === 'PLACES' ? (
				<Places />
			) : filter === 'PARTNERS' ? (
				<Partners />
			) : filter === 'OWN' ? (
				<OwnCards />
			) : (
				<Campaigns
					key={filter}
					isPromo={filter === 'PROMO'}
				/>
			)}
		</>
	)
}
