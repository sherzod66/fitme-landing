import { useList, usePage } from '../hooks'
import { nameOf, number, shortDate } from '../texts'
import type { TAdCampaign } from '../types'
import { Badge, Pager, SearchBox, Table, Tabs } from '../ui'

import { PLACES, rateOf, stateOf } from './shared'

const STATES = {
	ALL: 'Все',
	REVIEW: 'На проверке',
	RUNNING: 'Идут',
	PLANNED: 'Ждут начала',
	PAUSED: 'На паузе',
	OVER: 'Закончились'
}
type TState = keyof typeof STATES

/** Все кампании или только те, где есть промокод */
export const Campaigns = ({ isPromo }: { isPromo: boolean }) => {
	const { searchTerm, page, param, change } = useList('')
	const state = (param('state') || 'ALL') as TState
	const partnerId = param('partner')
	const { data, isLoading, isPlaceholderData, error } = usePage<TAdCampaign>(
		'/ad-campaigns',
		{ filter: state, searchTerm, partnerId, withPromo: isPromo ? '1' : undefined },
		page
	)
	const stateColumn = {
		title: 'Состояние',
		cell: (item: TAdCampaign) => {
			const { text, tone } = stateOf(item)
			return <Badge tone={tone}>{text}</Badge>
		}
	}
	const dates = {
		title: 'Дни показа',
		cell: ({ startsOn, endsOn }: TAdCampaign) => `${shortDate(startsOn)} – ${shortDate(endsOn)}`
	}
	return (
		<div className='grid gap-4'>
			<SearchBox
				value={searchTerm}
				placeholder={isPromo ? 'Код или партнёр' : 'Название, партнёр или код'}
				onChange={search => change({ search })}
			/>
			<Tabs
				label='Состояние кампаний'
				value={state}
				onChange={value => change({ state: value })}
				items={Object.entries(STATES).map(([value, text]) => ({ value: value as TState, text }))}
			/>
			{partnerId && data?.items[0] && (
				<p>
					Только кампании партнёра «{data.items[0].partner.name}».{' '}
					<button
						type='button'
						onClick={() => change({ partner: undefined })}
						className='font-semibold underline decoration-line underline-offset-4'
					>
						Показать все
					</button>
				</p>
			)}
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm || state !== 'ALL' || partnerId
						? 'Таких кампаний нет.'
						: isPromo
							? 'Кампаний с промокодом пока нет.'
							: 'Кампаний пока нет. Сначала добавьте партнёра, затем создайте для него кампанию.'
				}
				to={({ id }) => `/ads/${id}`}
				columns={
					isPromo
						? [
								{
									title: 'Промокод',
									cell: ({ promoCode }) => <b className='break-all'>{promoCode}</b>
								},
								{ title: 'Партнёр', cell: ({ partner }) => partner.name },
								{ title: 'Кампания', cell: ({ title }) => nameOf(title) },
								dates,
								{
									title: 'Скопировали',
									isRight: true,
									cell: ({ total }) => number(total.copies)
								},
								stateColumn
							]
						: [
								{
									title: 'Кампания',
									cell: ({ title, partner }) => (
										<>
											<span className='block'>{nameOf(title)}</span>
											<span className='block text-sm font-normal text-ink-soft'>
												{partner.name}
											</span>
										</>
									)
								},
								{ title: 'Место', cell: ({ place }) => PLACES[place].name },
								dates,
								{ title: 'Показы', isRight: true, cell: ({ total }) => number(total.shows) },
								{ title: 'Нажимают', isRight: true, cell: ({ total }) => rateOf(total) },
								stateColumn
							]
				}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</div>
	)
}
