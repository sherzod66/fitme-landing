import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { get } from '../api'
import { PAGE_SIZE, useList } from '../hooks'
import { useCanEdit } from '../session'
import { ago, nameOf, number, plural } from '../texts'
import type { TMarathonPage, TMarathonRow, TMarathonTab } from '../types'
import { Badge, ButtonLink, Notice, PageHead, Pager, SearchBox, Table, Tabs } from '../ui'

import { KINDS, PhaseBadge, dayText, membersText, priceText } from './shared'

const EMPTY: Record<TMarathonTab, string> = {
	RUNNING: 'Сейчас ни один марафон не идёт.',
	JOINING: 'Набора сейчас нет.',
	WAITING: 'Все марафоны проверены.',
	FINISHED: 'Завершённых марафонов пока нет.',
	DRAFT: 'Черновиков нет.'
}

export const Marathons = () => {
	const { filter, searchTerm, page, change } = useList<TMarathonTab>('RUNNING')
	const canEdit = useCanEdit('marathons')
	const navigate = useNavigate()
	const { data, isLoading, isPlaceholderData, error } = useQuery({
		queryKey: ['/marathons', filter, searchTerm, page],
		queryFn: () =>
			get<TMarathonPage>('/marathons', {
				tab: filter,
				searchTerm,
				take: PAGE_SIZE,
				skip: (page - 1) * PAGE_SIZE
			}),
		placeholderData: keepPreviousData
	})
	const count = data?.banners ?? 0
	return (
		<>
			<PageHead
				title='Марафоны'
				hint='Про-марафон тренер собирает сам, вы его проверяете. Массовый создаёт FIT.ME: свой или по заявке блогера.'
				action={
					canEdit && (
						<ButtonLink
							to='/marathons/new'
							look='main'
						>
							Новый марафон
						</ButtonLink>
					)
				}
			/>
			<div className='mb-4 grid gap-3'>
				<Tabs
					label='Какие марафоны'
					value={filter as TMarathonTab | 'requests' | 'doubts'}
					onChange={value =>
						value === 'requests' || value === 'doubts'
							? navigate(`/marathons/${value}`)
							: change({ filter: value })
					}
					items={[
						{ value: 'RUNNING', text: 'Идут', count: data?.running },
						{ value: 'JOINING', text: 'Набор', count: data?.joining },
						{ value: 'WAITING', text: 'На проверке', count: data?.waiting },
						{ value: 'requests', text: 'Заявки блогеров', count: data?.requests },
						...(canEdit
							? [{ value: 'doubts' as const, text: 'Спорные отчёты', count: data?.doubts }]
							: []),
						{ value: 'FINISHED', text: 'Завершённые' },
						{ value: 'DRAFT', text: 'Черновики', count: data?.drafts }
					]}
				/>
				<SearchBox
					value={searchTerm}
					placeholder='Название, организатор или код из ссылки'
					onChange={search => change({ search })}
				/>
				{count > 0 && (
					<Notice>
						{number(count)} {plural(count, 'тренер просит', 'тренера просят', 'тренеров просят')}{' '}
						показать марафон на главном экране приложения. Такие марафоны отмечены «просит баннер»,
						включить его можно в настройках марафона.
					</Notice>
				)}
			</div>
			<Table<TMarathonRow>
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={searchTerm ? 'Ничего не нашли.' : EMPTY[filter]}
				to={({ id }) => `/marathons/${id}`}
				columns={[
					{
						title: 'Марафон',
						cell: ({ name, isFeatured, isBannerAsked }) => (
							<span className='flex flex-wrap items-center gap-2'>
								{nameOf(name)}
								{isFeatured ? (
									<Badge tone='blue'>на главной</Badge>
								) : (
									isBannerAsked && <Badge tone='yellow'>просит баннер</Badge>
								)}
							</span>
						)
					},
					{ title: 'Формат', cell: ({ kind }) => KINDS[kind] },
					{ title: 'Организатор', cell: ({ owner }) => owner?.name ?? 'FIT.ME' },
					{ title: 'Участники', cell: membersText, isRight: true },
					{ title: 'Цена', cell: priceText, isRight: true },
					filter === 'WAITING'
						? { title: 'Отправлен', cell: ({ sentAt }) => ago(sentAt) }
						: { title: 'День', cell: dayText },
					{ title: 'Состояние', cell: ({ phase }) => <PhaseBadge phase={phase} /> }
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}
