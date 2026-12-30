import { useCounters, useList, usePage } from '../hooks'
import { nameOf, number, shortDate } from '../texts'
import type { TPartnerBonus } from '../types'
import { Badge, Pager, SearchBox, Table, Tabs } from '../ui'

import { STATES, type TState, stateOf, whoGets } from './shared'

/** Скидки магазинов и залов для людей с Premium */
export const Bonuses = () => {
	const { searchTerm, page, param, change } = useList('')
	const state = (param('state') || 'ALL') as TState
	const waiting = useCounters()?.bonuses
	const { data, isLoading, isPlaceholderData, error } = usePage<TPartnerBonus>(
		'/partner-bonuses',
		{ filter: state, searchTerm },
		page
	)
	return (
		<div className='grid gap-4'>
			<p className='text-ink-soft'>
				Бонусы человек видит в профиле, в разделе «Бонусы партнёров». Промокод открывается с нужным
				тарифом, пропуск в зал действует пять минут и срабатывает один раз.
			</p>
			<SearchBox
				value={searchTerm}
				placeholder='Название, партнёр или код'
				onChange={search => change({ search })}
			/>
			<Tabs
				label='Состояние бонусов'
				value={state}
				onChange={value => change({ state: value })}
				items={Object.entries(STATES).map(([value, text]) => ({
					value: value as TState,
					text,
					count: value === 'REVIEW' && waiting ? waiting : undefined
				}))}
			/>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm || state !== 'ALL'
						? 'Таких бонусов нет.'
						: 'Бонусов пока нет. Сначала добавьте партнёра, затем создайте для него бонус.'
				}
				to={({ id }) => `/ads/bonuses/${id}`}
				columns={[
					{
						title: 'Бонус',
						cell: ({ title, partner, kind }) => (
							<>
								<span className='block'>{nameOf(title)}</span>
								<span className='block text-sm font-normal text-ink-soft'>
									{kind === 'GYM' ? 'Зал' : 'Магазин'} «{partner.name}»
								</span>
							</>
						)
					},
					{ title: 'Кому', cell: whoGets },
					{
						title: 'Дни',
						cell: ({ startsOn, endsOn }) => `${shortDate(startsOn)} – ${shortDate(endsOn)}`
					},
					{
						title: 'Воспользовались',
						isRight: true,
						cell: ({ way, takers, visits }) => number(way === 'PASS' ? visits : takers)
					},
					{
						title: 'Состояние',
						cell: item => {
							const { text, tone } = stateOf(item, true)
							return <Badge tone={tone}>{text}</Badge>
						}
					}
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</div>
	)
}
