import { useQuery } from '@tanstack/react-query'

import { get } from '../api'
import { useStaff } from '../session'
import { number } from '../texts'
import type { TDashboard } from '../types'
import { ButtonLink, Card, Notice, PageHead, Skeleton } from '../ui'

export const Dashboard = () => {
	const { name, rights } = useStaff()
	const { data, error } = useQuery({
		queryKey: ['/dashboard'],
		queryFn: () => get<TDashboard>('/dashboard')
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />

	const growth = data.newBefore
		? Math.round(((data.newUsers - data.newBefore) / data.newBefore) * 100)
		: null
	const figures: [string, number, string?][] = [
		[
			'Новых за 7 дней',
			data.newUsers,
			growth === null
				? undefined
				: growth === 0
					? 'столько же, сколько неделей раньше'
					: `на ${Math.abs(growth)}% ${growth > 0 ? 'больше' : 'меньше'}, чем неделей раньше`
		],
		['Открывали приложение за 7 дней', data.active],
		['С действующим Premium', data.premium],
		['Проверенных тренеров', data.trainersChecked]
	]
	const tasks = [
		{
			text: 'Тренеры ждут проверки',
			count: data.waiting.trainers,
			to: '/trainers?filter=WAITING',
			section: 'trainers' as const
		},
		{
			text: 'Программы тренеров ждут проверки',
			count: data.waiting.workouts,
			to: '/plans/workout?filter=WAITING',
			section: 'programs' as const
		},
		{
			text: 'Планы питания тренеров ждут проверки',
			count: data.waiting.nutrition,
			to: '/plans/nutrition?filter=WAITING',
			section: 'programs' as const
		},
		{
			text: 'Отзывы ждут проверки',
			count: data.waiting.reviews,
			to: '/moderation/reviews',
			section: 'trainers' as const
		},
		{
			text: 'Результаты учеников ждут проверки',
			count: data.waiting.results,
			to: '/moderation/results',
			section: 'trainers' as const
		},
		{
			text: 'Жалобы ждут решения',
			count: data.waiting.complaints,
			to: '/complaints',
			section: 'trainers' as const
		},
		{
			text: 'Материалы без узбекского перевода или обложки',
			count: data.waiting.unfinished,
			to: '/plans/workout',
			section: 'programs' as const
		}
	].filter(({ section, count }) => count > 0 && rights[section] !== 'none')

	return (
		<>
			<PageHead
				title='Сводка'
				hint={`Здравствуйте, ${name}!`}
			/>
			<div className='mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4'>
				{figures.map(([title, value, hint]) => (
					<Card key={title}>
						<p className='text-sm text-ink-soft'>{title}</p>
						<p className='mt-1 text-3xl font-extrabold tabular-nums tracking-tight'>
							{number(value)}
						</p>
						{hint && <p className='mt-1 text-sm text-ink-soft'>{hint}</p>}
					</Card>
				))}
			</div>
			<Card title='Требует решения'>
				{tasks.length ? (
					<ul>
						{tasks.map(({ text, count, to }) => (
							<li
								key={text}
								className='flex items-center justify-between gap-4 border-t border-line py-3 first:border-0'
							>
								<span className='min-w-0'>
									{text}: <b className='tabular-nums'>{number(count)}</b>
								</span>
								<ButtonLink to={to}>Открыть</ButtonLink>
							</li>
						))}
					</ul>
				) : (
					<p className='text-ink-soft'>Сейчас ничего не ждёт решения.</p>
				)}
			</Card>
		</>
	)
}
