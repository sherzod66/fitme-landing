import { Plus } from 'lucide-react'

import { useCounters, useList } from '../hooks'
import { useCanEdit } from '../session'
import { ButtonLink, PageHead, Tabs } from '../ui'

import { Campaigns } from './Campaigns'
import { OwnCards } from './OwnCards'
import { Partners } from './Partners'
import { Places } from './Places'

const TABS = {
	CAMPAIGNS: 'Кампании',
	PLACES: 'Места показа',
	PARTNERS: 'Партнёры',
	PROMO: 'Промокоды',
	OWN: 'Карточки FIT.ME'
}
type TTab = keyof typeof TABS

export const Ads = () => {
	const canEdit = useCanEdit('ads')
	const waiting = useCounters()?.ads
	const { filter, change } = useList<TTab>('CAMPAIGNS')
	return (
		<>
			<PageHead
				title='Реклама и партнёры'
				hint='Рекламу партнёров видят все, и с Premium тоже. В приложении на ней всегда стоит пометка «Реклама · партнёр».'
				action={
					canEdit &&
					filter === 'CAMPAIGNS' && (
						<ButtonLink
							look='main'
							to='/ads/new'
						>
							<Plus size={18} />
							Новая кампания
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
						count: value === 'CAMPAIGNS' && waiting ? waiting : undefined
					}))}
				/>
			</div>
			{filter === 'PLACES' ? (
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
