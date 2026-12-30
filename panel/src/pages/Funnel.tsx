import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { Bars } from '../Bars'
import { get } from '../api'
import { useList } from '../hooks'
import { useCanEdit } from '../session'
import { date, money, number, plural } from '../texts'
import type { TFunnel, TFunnelStep } from '../types'
import { Card, Notice, Skeleton, Table, Tabs } from '../ui'

const PATH: [TFunnelStep, string][] = [
	['install', 'Установили приложение'],
	['survey7', 'Прошли анкету'],
	['registered', 'Зарегистрировались'],
	['food', 'Записали еду'],
	['workout', 'Закончили тренировку'],
	['window', 'Увидели окно Premium'],
	['paid', 'Оплатили Premium'],
	['paidTwice', 'Оплатили второй раз']
]
const SURVEY: [TFunnelStep, string][] = [
	['install', 'Первый экран'],
	['survey1', '1. Цель'],
	['survey2', '2. Имя и пол'],
	['survey3', '3. Активность'],
	['survey4', '4. Тренировки в неделю'],
	['survey5', '5. Уровень'],
	['survey6', '6. Рост и вес'],
	['survey7', '7. Готовый план'],
	['signUp', 'Экран регистрации'],
	['registered', 'Аккаунт создан']
]
const WINDOWS: Record<string, string> = {
	workoutDiary: 'Дневник тренировок',
	workoutPlan: 'Программа из каталога',
	myWorkoutPlans: 'Мои программы',
	myExercises: 'Мои упражнения',
	nutritionPlan: 'План питания из каталога',
	myNutritionPlans: 'Мои планы питания',
	foodScanner: 'Еда по фото и свои продукты',
	trainer: 'Тренер и чат',
	students: 'Ученики',
	weeks: 'Анализ по неделям',
	profile: 'Профиль, раздел Premium',
	fitnessGuide: 'Статьи и видео',
	server: 'Другие платные функции',
	direct: 'Без окна, прямо к оплате'
}
const PERIODS = { 7: '7 дней', 30: '30 дней', 90: '90 дней', 365: 'Год' }
const PLATFORMS = { all: 'Все телефоны', android: 'Android', ios: 'iPhone' }

/** Доля от всех, кто установил: шаги можно пройти в другом порядке, и «от предыдущего» обманывало бы */
const toItems = (path: [TFunnelStep, string][], steps: TFunnel['steps']) =>
	path.map(([key, name]) => ({
		name,
		value: steps[key],
		text: number(steps[key]),
		hint: steps.install ? `${Math.round((steps[key] / steps.install) * 100)}%` : '—'
	}))

/** Шаг, на котором ушло больше всего людей. Кто пропустил шаг, но сделал следующий, тот не ушёл */
const biggestLoss = (path: [TFunnelStep, string][], steps: TFunnel['steps']) => {
	const stayed = path.map((_, index) => Math.max(...path.slice(index).map(([key]) => steps[key])))
	return path
		.slice(1)
		.map(([, name], index) => ({
			from: path[index][1],
			to: name,
			lost: stayed[index] - stayed[index + 1]
		}))
		.reduce((worst, step) => (step.lost > worst.lost ? step : worst))
}

const people = (count: number) =>
	`${number(count)} ${plural(count, 'человек', 'человека', 'человек')}`

export const Funnel = () => {
	const canSeeMoney = useCanEdit('payments')
	const { filter: days, param, change } = useList<string>('30')
	const platform = param('platform') || 'all'
	const { data, error } = useQuery({
		queryKey: ['/funnel', days, platform],
		queryFn: () =>
			get<TFunnel>('/funnel', { days, platform: platform === 'all' ? undefined : platform }),
		placeholderData: keepPreviousData
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const { steps, windows, notPaid } = data
	const loss = biggestLoss(PATH, steps)
	const isShort = !data.since || Date.now() - Date.parse(data.since) < Number(days) * 86_400_000

	return (
		<div className='grid gap-4'>
			<div className='flex flex-wrap gap-3'>
				<Tabs
					label='За какой срок'
					value={days}
					onChange={value => change({ filter: value })}
					items={Object.entries(PERIODS).map(([value, text]) => ({ value, text }))}
				/>
				<Tabs
					label='Телефон'
					value={platform}
					onChange={value => change({ platform: value })}
					items={Object.entries(PLATFORMS).map(([value, text]) => ({ value, text }))}
				/>
			</div>
			{isShort && (
				<Notice>
					{data.since
						? `Данные собираются с ${date(data.since)}, поэтому за выбранный срок они неполные.`
						: 'Данных пока нет. Они появятся, когда люди установят новую версию приложения.'}
				</Notice>
			)}
			<Card title='От установки до оплаты'>
				<Bars
					items={toItems(PATH, steps)}
					max={steps.install}
				/>
				<p className='mt-4 text-sm text-ink-soft'>
					Справа доля от всех, кто установил приложение. Здесь только новые люди: кто вошёл в
					прежний аккаунт, в счёт не идёт.
				</p>
				{loss.lost > 0 && (
					<p className='mt-3 rounded-xl bg-[#FFF6DC] px-4 py-3 text-[#5E3B00]'>
						Больше всего людей уходит между шагами «{loss.from}» и «{loss.to}»: {people(loss.lost)}.
					</p>
				)}
			</Card>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<Card title='Анкета и регистрация'>
					<Bars
						items={toItems(SURVEY, steps)}
						max={steps.install}
					/>
				</Card>
				<Card title='Дошли до Premium, но не оплатили'>
					<dl>
						{(
							[
								['Увидели окно или экран оплаты', notPaid.window],
								['Из них открыли экран оплаты', notPaid.payment],
								['Из них ввели карту', notPaid.card]
							] as const
						).map(([name, count]) => (
							<div
								key={name}
								className='flex justify-between gap-4 border-t border-line py-2.5 first:border-0'
							>
								<dt className='text-ink-soft'>{name}</dt>
								<dd className='font-semibold tabular-nums'>{number(count)}</dd>
							</div>
						))}
					</dl>
				</Card>
			</div>
			<section>
				<h2 className='mb-3'>Какое окно приводит к оплате</h2>
				<Table
					rows={windows.map(row => ({ ...row, id: row.source }))}
					empty='За этот срок окно Premium никто не открывал.'
					columns={[
						{
							title: 'Где открылось окно',
							cell: ({ source }) => (
								<span className='font-semibold'>{WINDOWS[source] ?? source}</span>
							)
						},
						{ title: 'Увидели', isRight: true, cell: ({ opened }) => number(opened) },
						{ title: 'Пошли к оплате', isRight: true, cell: ({ continued }) => number(continued) },
						{ title: 'Оплатили', isRight: true, cell: ({ paid }) => number(paid) },
						{
							title: 'Из 100 увидевших',
							isRight: true,
							cell: ({ paid, opened }) =>
								opened ? Math.min(100, Math.round((paid / opened) * 100)) : '—'
						},
						...(canSeeMoney
							? [
									{
										title: 'Принесло',
										isRight: true,
										cell: ({ amount }: { amount: number }) => (
											<span className='whitespace-nowrap'>{money(amount)}</span>
										)
									}
								]
							: [])
					]}
				/>
				<p className='mt-3 text-sm text-ink-soft'>
					Оплата относится к последнему окну, которое человек видел за неделю до неё. Автоматические
					продления сюда не входят.
				</p>
			</section>
		</div>
	)
}
