import { useQuery } from '@tanstack/react-query'

import { get } from '../api'
import { useList, usePage } from '../hooks'
import { useStaff } from '../session'
import { date, number } from '../texts'
import type { TChallengeRow, TChallengeStats } from '../types'
import { Badge, Card, Facts, PageHead, Pager, Person, SearchBox, Table, Tabs } from '../ui'

import { ChallengeRules } from './ChallengeRules'
import { League } from './League'
import { STATUSES, TIERS } from './shared'

type TFilter = 'ACTIVE' | 'REVIEW' | 'DONE' | 'RULES' | 'LEAGUE'

const share = (part: number, all: number) =>
	all ? `${number(part)} (${Math.round((part / all) * 100)}%)` : '0'

export const Challenges = () => {
	const canDecide = useStaff().rights.challenges === 'full'
	const { data: stats } = useQuery({
		queryKey: ['/challenges/stats'],
		queryFn: () => get<TChallengeStats>('/challenges/stats')
	})
	const { filter, change } = useList<TFilter>(canDecide && stats?.review ? 'REVIEW' : 'ACTIVE')
	return (
		<>
			<PageHead
				title='Premium Challenge'
				hint='Человек соглашается на условия, и система каждую неделю считает их по дневникам. Сотрудник смотрит только странные записи.'
			/>
			<div className='mb-4'>
				<Tabs<TFilter>
					label='Разделы челленджа'
					value={filter}
					onChange={value => change({ filter: value, search: undefined })}
					items={[
						{ value: 'REVIEW', text: 'Ждут проверки', count: stats?.review },
						{ value: 'ACTIVE', text: 'Идут', count: stats?.active },
						{ value: 'DONE', text: 'Закончились' },
						{ value: 'RULES', text: 'Условия' },
						{ value: 'LEAGUE', text: 'Лиги' }
					]}
				/>
			</div>
			{filter === 'RULES' ? (
				<ChallengeRules />
			) : filter === 'LEAGUE' ? (
				<League />
			) : (
				<List
					filter={filter}
					stats={stats}
				/>
			)}
		</>
	)
}

const List = ({
	filter,
	stats
}: {
	filter: Exclude<TFilter, 'RULES' | 'LEAGUE'>
	stats?: TChallengeStats
}) => {
	const { searchTerm, page, change } = useList<TFilter>(filter)
	const { data, isLoading, isPlaceholderData, error } = usePage<TChallengeRow>(
		'/challenges',
		{ filter, searchTerm },
		page
	)
	return (
		<div className='grid gap-4'>
			{filter === 'DONE' && stats && (
				<Card title={`За ${stats.days} дней`}>
					<Facts
						items={[
							['Выполнили', share(stats.passed, stats.passed + stats.failed)],
							['Не выполнили', share(stats.failed, stats.passed + stats.failed)],
							['Снова оплатили Premium', share(stats.paidAgain, stats.ended)]
						]}
					/>
				</Card>
			)}
			<SearchBox
				key={filter}
				value={searchTerm}
				placeholder='Имя участника'
				onChange={search => change({ search })}
			/>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm
						? 'Таких участников нет.'
						: filter === 'REVIEW'
							? 'Всё проверено.'
							: 'Здесь пока пусто.'
				}
				to={({ id }) => `/challenges/${id}`}
				columns={[
					{
						title: 'Участник',
						cell: ({ user, tier }) => (
							<Person
								name={user.name}
								avatar={user.avatar}
								hint={TIERS[tier]}
							/>
						)
					},
					{ title: 'Недель выполнено', cell: ({ done, weeks }) => `${done} из ${weeks}` },
					{ title: 'Начался', cell: ({ startsOn }) => date(startsOn) },
					filter === 'ACTIVE'
						? { title: 'Итог недели', cell: ({ checkAt }) => date(checkAt) }
						: { title: 'Закончился', cell: item => date(item.finishedAt ?? item.checkAt) },
					{
						title: 'Состояние',
						cell: ({ status, hasDoubts }) => (
							<span className='inline-flex flex-wrap gap-1 max-md:justify-end'>
								<Badge tone={STATUSES[status].tone}>{STATUSES[status].text}</Badge>
								{hasDoubts && status === 'ACTIVE' && <Badge tone='yellow'>странные записи</Badge>}
							</span>
						)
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
