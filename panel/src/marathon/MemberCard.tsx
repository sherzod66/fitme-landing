import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'

import { get } from '../api'
import { useCanEdit } from '../session'
import { ago, change, nameOf, number } from '../texts'
import type { TMemberCard, TReport } from '../types'
import { Badge, Card, Facts, Notice, PageHead, Skeleton } from '../ui'

import { Decide } from './Decide'
import { Failed, GOALS, ReportBody, TASKS } from './shared'

const STATUSES: Record<TReport['status'], [string, 'green' | 'yellow' | 'red' | 'grey']> = {
	PART: ['выполнено частично', 'grey'],
	SENT: ['ждёт проверки', 'yellow'],
	ACCEPTED: ['засчитан', 'green'],
	RETURNED: ['возвращён', 'red']
}

/** Отчёты одного участника: фото и замеры видит только тот, кто проверяет марафоны */
export const MemberCard = () => {
	const { id = '', memberId = '' } = useParams()
	const canEdit = useCanEdit('marathons')
	const path = `/marathons/${id}/members/${memberId}`
	const { data, error } = useQuery({
		queryKey: [path],
		queryFn: () => get<TMemberCard>(path),
		enabled: canEdit
	})
	if (!canEdit)
		return <Notice>Фото и замеры участников видят модератор, админ и супер-админ.</Notice>
	if (error)
		return (
			<Failed
				title='Участник'
				text={error.message}
			/>
		)
	if (!data) return <Skeleton />
	const kilos = (value: number | null) =>
		value === null ? 'нет замеров' : value ? change(value, 'кг') : 'без изменений'
	return (
		<>
			<PageHead
				title={data.person.name}
				hint={`${nameOf(data.package.name)}, ${GOALS[data.stream.goal]}`}
				back={{ to: `/marathons/${id}/members`, text: 'Участники' }}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<div className='grid min-w-0 gap-3 max-lg:order-2'>
					{data.reports.length ? (
						data.reports.map(report => (
							<Card key={report.id}>
								<div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
									<p className='font-semibold'>
										День {report.task.day}: {TASKS[report.task.kind].name.toLowerCase()}
										{report.task.kind === 'CHECK' && report.task.text
											? ` «${nameOf(report.task.text)}»`
											: ''}
									</p>
									<Badge tone={STATUSES[report.status][1]}>{STATUSES[report.status][0]}</Badge>
								</div>
								<ReportBody report={report} />
								{report.comment && (
									<p className='mt-2 text-sm text-ink-soft'>Ответ проверяющего: {report.comment}</p>
								)}
								{report.status === 'SENT' && <Decide id={report.id} />}
							</Card>
						))
					) : (
						<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
							Отчётов пока нет.
						</p>
					)}
				</div>
				<Card title='Прогресс'>
					<Facts
						items={[
							['Место', number(data.place)],
							['Баллы', number(data.points)],
							['Выполнено заданий', `${number(data.done)} из ${number(data.tasks)}`],
							['Пропущено дней', number(data.misses)],
							['Вес', kilos(data.weightChange)],
							[
								'Талия',
								data.waistChange === null
									? 'нет замеров'
									: data.waistChange
										? change(data.waistChange, 'см')
										: 'без изменений'
							],
							['Последний отчёт', ago(data.lastReportAt)],
							...(data.team
								? ([['Команда', data.team.name ?? `№ ${data.team.number}`]] as [string, string][])
								: [])
						]}
					/>
				</Card>
			</div>
		</>
	)
}
