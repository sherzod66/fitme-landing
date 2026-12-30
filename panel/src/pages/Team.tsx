import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'

import { get } from '../api'
import { ReadyTexts } from '../crm/ReadyTexts'
import { useList } from '../hooks'
import { MonthSelect } from '../months'
import { useStaff } from '../session'
import { date, number, plural, span } from '../texts'
import type { TTeamResults } from '../types'
import { Card, Notice, PageHead, Skeleton, Table, Tabs } from '../ui'

const TABS = { results: 'Показатели', talks: 'Разговоры', replies: 'Ответы в поддержке' }
type TTab = keyof typeof TABS
const HINTS: Record<TTab, string> = {
	results: 'Сколько людей получили помощь, как быстро и чем это закончилось.',
	talks: 'Что говорить по телефону. Нужный разговор сам появляется в задаче.',
	replies: 'Ответы на частые вопросы. Вставляются в обращение одним нажатием.'
}

export const Team = () => {
	const { tab = 'results' } = useParams() as { tab?: TTab }
	const navigate = useNavigate()
	return (
		<>
			<PageHead
				title='Работа с клиентами'
				hint={HINTS[tab]}
			/>
			<div className='mb-4'>
				<Tabs
					label='Разделы'
					value={tab}
					onChange={value => navigate(value === 'results' ? '/team' : `/team/${value}`)}
					items={Object.entries(TABS).map(([value, text]) => ({ value: value as TTab, text }))}
				/>
			</div>
			{tab === 'talks' ? (
				<ReadyTexts kind='TALK' />
			) : tab === 'replies' ? (
				<ReadyTexts kind='REPLY' />
			) : (
				<Results />
			)}
		</>
	)
}

const time = (seconds: number | null) => (seconds === null ? 'нет данных' : span(seconds * 1000))
const mark = (value: number | null) =>
	value === null
		? 'нет оценок'
		: `${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} из 5`

/** Обращения появились с этого месяца, раньше показывать нечего */
const FIRST = '2026-12'

const Results = () => {
	const me = useStaff()
	const isOwn = me.position === 'COORDINATOR'
	const { param, change } = useList('')
	const { data, error, isPlaceholderData } = useQuery({
		queryKey: ['/team-results', param('month'), param('staff')],
		queryFn: () =>
			get<TTeamResults>('/team-results', { month: param('month'), staffId: param('staff') }),
		placeholderData: keepPreviousData
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const { total, staff, days } = data
	const chosen = staff.find(({ id }) => id === param('staff'))
	const cards: [string, string, string][] = [
		[
			'Обращений закрыто',
			number(total.tickets),
			`и ${number(total.tasks)} ${plural(total.tasks, 'задача', 'задачи', 'задач')}`
		],
		['Среднее время ответа', time(total.answerSeconds), 'в поддержке'],
		[
			'Оценка клиентов',
			mark(total.rating),
			total.ratings
				? `${number(total.ratings)} ${plural(total.ratings, 'оценка', 'оценки', 'оценок')}`
				: 'человек ставит её, когда обращение закрыто'
		],
		['Вернули в Premium', number(total.returned), 'оплатили после разговора']
	]
	return (
		<div className={isPlaceholderData ? 'grid gap-4 opacity-60' : 'grid gap-4'}>
			<div className='flex flex-wrap items-center gap-3'>
				<MonthSelect
					value={data.month}
					first={FIRST}
					onChange={month => change({ month })}
				/>
				{chosen && !isOwn && (
					<span className='inline-flex flex-wrap items-center gap-2'>
						<b>{chosen.name}</b>
						<button
							type='button'
							onClick={() => change({ staff: undefined })}
							className='min-h-[40px] font-semibold underline decoration-line underline-offset-4'
						>
							Показать всех
						</button>
					</span>
				)}
			</div>
			<div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
				{cards.map(([title, value, hint]) => (
					<Card key={title}>
						<p className='text-sm text-ink-soft'>{title}</p>
						<p className='mt-1 text-xl font-extrabold tabular-nums tracking-tight xl:text-2xl'>
							{value}
						</p>
						<p className='mt-1 text-sm text-ink-soft'>{hint}</p>
					</Card>
				))}
			</div>
			{!isOwn && !chosen && (
				<section className='min-w-0'>
					<h2 className='mb-3'>Кто сколько сделал</h2>
					<Table
						rows={staff}
						empty='В этом месяце с клиентами ещё никто не работал.'
						columns={[
							{
								title: 'Сотрудник',
								cell: ({ id, name }) => (
									<button
										type='button'
										onClick={() => change({ staff: id })}
										className='text-left font-semibold underline decoration-line underline-offset-4'
									>
										{name}
									</button>
								)
							},
							{ title: 'Обращений', isRight: true, cell: row => number(row.tickets) },
							{ title: 'Задач', isRight: true, cell: row => number(row.tasks) },
							{ title: 'Звонков', isRight: true, cell: row => number(row.calls) },
							{ title: 'Время ответа', isRight: true, cell: row => time(row.answerSeconds) },
							{ title: 'Оценка', isRight: true, cell: row => mark(row.rating) },
							{ title: 'Вернули в Premium', isRight: true, cell: row => number(row.returned) }
						]}
					/>
				</section>
			)}
			<section className='min-w-0'>
				<h2 className='mb-3'>По дням</h2>
				<Table
					rows={days}
					empty='В этом месяце записей пока нет.'
					columns={[
						{ title: 'Дата', cell: ({ id }) => date(id) },
						{ title: 'Обращений закрыто', isRight: true, cell: row => number(row.tickets) },
						{ title: 'Задач сделано', isRight: true, cell: row => number(row.tasks) },
						{ title: 'Звонков', isRight: true, cell: row => number(row.calls) },
						{ title: 'Время ответа', isRight: true, cell: row => time(row.answerSeconds) }
					]}
				/>
			</section>
		</div>
	)
}
