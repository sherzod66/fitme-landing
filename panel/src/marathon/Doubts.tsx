import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { get } from '../api'
import { LINK } from '../crm/shared'
import { PAGE_SIZE, useList } from '../hooks'
import { dateTime, nameOf } from '../texts'
import type { TReport, TSmallPerson, TText } from '../types'
import { Badge, Card, Notice, PageHead, Pager, Skeleton, Tabs } from '../ui'

import { Decide } from './Decide'
import { DOUBTS, LIST, ReportBody, TASKS } from './shared'

type TDoubt = TReport & {
	doubt: keyof typeof DOUBTS
	before: number | null
	memberId: string
	person: TSmallPerson
	marathon: { id: string; name: TText }
}

export const Doubts = () => {
	const { filter, page, change, param } = useList<'STRANGE' | 'RANDOM'>('STRANGE')
	const marathonId = param('marathon')
	const { data, error } = useQuery({
		queryKey: ['/marathons/doubts', filter, marathonId, page],
		queryFn: () =>
			get<{ items: TDoubt[]; count: number; strange: number; random: number }>(
				'/marathons/doubts',
				{
					kind: filter,
					marathonId,
					take: PAGE_SIZE,
					skip: (page - 1) * PAGE_SIZE
				}
			)
	})
	return (
		<>
			<PageHead
				title='Спорные отчёты'
				hint='Система сама нашла странное или выбрала отчёт для случайной проверки. Участник о сомнениях не знает.'
				back={marathonId ? { to: `/marathons/${marathonId}`, text: 'К марафону' } : LIST}
			/>
			<div className='mb-4'>
				<Tabs
					label='Какие отчёты'
					value={filter}
					onChange={value => change({ filter: value })}
					items={[
						{ value: 'STRANGE', text: 'Подозрительные', count: data?.strange },
						{ value: 'RANDOM', text: 'Случайные', count: data?.random }
					]}
				/>
			</div>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : data.items.length ? (
				<div className='grid gap-4 md:grid-cols-2'>
					{data.items.map(report => (
						<Card key={report.id}>
							<div className='mb-3 grid gap-1'>
								<p>
									<Link
										to={`/marathons/${report.marathon.id}/members/${report.memberId}`}
										className={LINK}
									>
										{report.person.name}
									</Link>
									, день {report.task.day}: {TASKS[report.task.kind].name.toLowerCase()}
								</p>
								<p className='text-sm text-ink-soft'>
									«{nameOf(report.marathon.name)}», {dateTime(report.updatedAt)}
								</p>
								<p>
									<Badge tone={filter === 'STRANGE' ? 'red' : 'grey'}>{DOUBTS[report.doubt]}</Badge>
								</p>
							</div>
							<ReportBody
								report={report}
								before={report.before}
							/>
							<Decide id={report.id} />
						</Card>
					))}
				</div>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>Всё проверено.</p>
			)}
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}
