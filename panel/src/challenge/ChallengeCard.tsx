import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { get, post } from '../api'
import { LINK } from '../crm/shared'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { date, dateTime, days, number } from '../texts'
import type { TChallengeCard, TChallengeWeek } from '../types'
import { Badge, Button, Card, Facts, Notice, PageHead, ReasonDialog, Skeleton } from '../ui'

import { DOUBTS, STATUSES, TIERS } from './shared'

type TDecision = 'PASS' | 'FAIL' | 'RESTORE'
const DIALOGS: Record<TDecision, { title: string; text: string; button: string }> = {
	PASS: {
		title: 'Засчитать челлендж?',
		text: 'Человек сразу получит бесплатные дни и уведомление.',
		button: 'Засчитать'
	},
	FAIL: {
		title: 'Не засчитывать челлендж?',
		text: 'Награды не будет, а Premium закроется, если это записано в условиях. Человек получит уведомление.',
		button: 'Не засчитывать'
	},
	RESTORE: {
		title: 'Вернуть Premium?',
		text: 'Человек получит обратно все закрытые дни, а челлендж будет считаться остановленным.',
		button: 'Вернуть Premium'
	}
}

export const ChallengeCard = () => {
	const { id } = useParams()
	const canEdit = useCanEdit('challenges')
	const { rights } = useStaff()
	const [decision, setDecision] = useState<TDecision | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/challenges', id],
		queryFn: () => get<TChallengeCard>(`/challenges/${id}`)
	})
	const decide = useAction(
		(reason: string) => post(`/challenges/${id}/decision`, { decision, reason }),
		'Решение сохранено',
		() => setDecision(null)
	)
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const { status, user, rules, payment, staff } = data
	const canRestore = status === 'FAILED' && !data.checkedAt && data.lostTime > 0
	return (
		<>
			<PageHead
				title={user.name}
				back={{ to: '/challenges', text: 'Все челленджи' }}
				action={<Badge tone={STATUSES[status].tone}>{STATUSES[status].text}</Badge>}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[1fr_340px]'>
				<div className='grid gap-4'>
					{status === 'REVIEW' && (
						<Notice>
							Все недели выполнены, но в записях есть странное. Посмотрите дни ниже и решите,
							засчитывать ли челлендж.
						</Notice>
					)}
					{data.weeks.map((week, index) => (
						<Week
							key={week.days[0].date}
							week={week}
							number={index + 1}
							rules={rules}
						/>
					))}
				</div>
				<div className='grid gap-4'>
					<Card>
						<Facts
							items={[
								[
									'Участник',
									rights.users === 'none' ? (
										user.name
									) : (
										<Link
											to={`/users/${user.id}`}
											className={LINK}
										>
											{user.name}
										</Link>
									)
								],
								['Тариф', TIERS[data.tier]],
								['Согласился с условиями', dateTime(data.createdAt)],
								[
									'Оплата',
									payment &&
										(rights.payments === 'none' ? (
											payment.number
										) : (
											<Link
												to={`/money/payments/${payment.id}`}
												className={LINK}
											>
												{payment.number}
											</Link>
										))
								],
								['Пауза', data.pausedOn ? `с ${date(data.pausedOn)}` : 'не брал(а)'],
								...(status === 'ACTIVE'
									? ([['Итог недели', dateTime(data.checkAt)]] as [string, string][])
									: []),
								...(data.finishedAt
									? ([['Закончился', dateTime(data.finishedAt)]] as [string, string][])
									: []),
								...(data.rewardedTo
									? ([['Premium продлён до', date(data.rewardedTo)]] as [string, string][])
									: []),
								...(data.lostTime
									? ([['Закрыто', days(Math.ceil(data.lostTime / 1440))]] as [string, string][])
									: []),
								...(staff
									? ([['Решение принял(а)', `${staff.name}, ${dateTime(data.checkedAt)}`]] as [
											string,
											string
										][])
									: [])
							]}
						/>
					</Card>
					{canEdit && status === 'REVIEW' && (
						<div className='flex flex-wrap gap-2'>
							<Button
								look='main'
								onClick={() => setDecision('PASS')}
							>
								Засчитать
							</Button>
							<Button
								look='danger'
								onClick={() => setDecision('FAIL')}
							>
								Не засчитывать
							</Button>
						</div>
					)}
					{canEdit && canRestore && (
						<div>
							<Button onClick={() => setDecision('RESTORE')}>Вернуть Premium</Button>
							<p className='mt-2 text-sm text-ink-soft'>
								Если неделя не засчитана из-за сбоя, болезни или другой уважительной причины.
							</p>
						</div>
					)}
				</div>
			</div>
			{decision && (
				<ReasonDialog
					{...DIALOGS[decision]}
					isDanger={decision === 'FAIL'}
					isBusy={decide.isPending}
					onSubmit={reason => decide.mutate(reason)}
					onClose={() => setDecision(null)}
				/>
			)}
		</>
	)
}

const Week = ({
	week,
	number: index,
	rules
}: {
	week: TChallengeWeek
	number: number
	rules: TChallengeCard['rules']
}) => {
	const goals: [string, number, number][] = [
		['Питание', week.food, rules.foodDays],
		['Тренировки', week.workouts, rules.workouts],
		['Взвешивания', week.weighIns, rules.weighIns],
		['Вода', week.water, rules.waterDays]
	]
	return (
		<Card
			title={`Неделя ${index}`}
			action={
				week.isCurrent ? (
					<Badge tone='blue'>Идёт</Badge>
				) : (
					<Badge tone={week.isDone ? 'green' : 'red'}>
						{week.isDone ? 'Выполнена' : 'Не выполнена'}
					</Badge>
				)
			}
		>
			<p className='mb-3 flex flex-wrap gap-x-5 gap-y-1'>
				{goals.map(([name, done, goal]) =>
					goal ? (
						<span key={name}>
							{name}:{' '}
							<b className={clsx(done < goal && !week.isCurrent && 'text-accent-deep')}>
								{done} из {goal}
							</b>
						</span>
					) : null
				)}
			</p>
			{week.doubts.map(doubt => (
				<p
					key={doubt}
					className='mb-2'
				>
					<Badge tone='yellow'>{DOUBTS[doubt]}</Badge>
				</p>
			))}
			<table className='w-full text-left text-[15px]'>
				<thead className='text-[13px] text-ink-soft'>
					<tr>
						<th className='py-1.5 font-semibold'>День</th>
						<th className='py-1.5 text-right font-semibold'>Ккал</th>
						<th className='py-1.5 text-right font-semibold'>Вода</th>
						<th className='py-1.5 text-right font-semibold'>Тренировка</th>
					</tr>
				</thead>
				<tbody>
					{week.days.map(day => (
						<tr
							key={day.date}
							className='border-t border-line'
						>
							<td className='py-2'>{date(day.date)}</td>
							<td
								className={clsx(
									'py-2 text-right tabular-nums',
									day.food && 'font-semibold text-[#0B6B33]'
								)}
							>
								{day.calories === null ? '—' : number(day.calories)}
							</td>
							<td className='py-2 text-right'>{day.water ? 'да' : '—'}</td>
							<td className='py-2 text-right'>{day.workout ? 'да' : '—'}</td>
						</tr>
					))}
				</tbody>
			</table>
			<p className='mt-2 text-sm text-ink-soft'>Зелёным выделены дни, когда питание в норме.</p>
		</Card>
	)
}
