import { keepPreviousData, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Download } from 'lucide-react'

import { Bars } from '../Bars'
import { get } from '../api'
import { useList } from '../hooks'
import { money, number, plural } from '../texts'
import type { TMonth, TResults } from '../types'
import { Button, Card, Facts, Notice, Skeleton, Table } from '../ui'

const MONTHS: [string, string, string][] = [
	['январь', 'январе', 'января'],
	['февраль', 'феврале', 'февраля'],
	['март', 'марте', 'марта'],
	['апрель', 'апреле', 'апреля'],
	['май', 'мае', 'мая'],
	['июнь', 'июне', 'июня'],
	['июль', 'июле', 'июля'],
	['август', 'августе', 'августа'],
	['сентябрь', 'сентябре', 'сентября'],
	['октябрь', 'октябре', 'октября'],
	['ноябрь', 'ноябре', 'ноября'],
	['декабрь', 'декабре', 'декабря']
]
const partsOf = (month: string) => month.split('-').map(Number) as [number, number]
const nameOfMonth = (month: string, form = 0) => MONTHS[partsOf(month)[1] - 1][form]
const shift = (month: string, by: number) => {
	const [year, index] = partsOf(month)
	return new Date(Date.UTC(year, index - 1 + by)).toISOString().slice(0, 7)
}
const monthsFrom = (first: string, last: string) => {
	const list = []
	for (let month = last; month >= first && list.length < 36; month = shift(month, -1))
		list.push(month)
	return list
}

/** «Из 100»: сколько пришлось бы на сто человек */
const of = (part: number, whole: number, base = 100) =>
	whole ? Math.round((part / whole) * base) : null
const amountOf = (value: number | null) => (value === null ? 'нет данных' : number(value))
const revenue = ({ premium, programs }: TMonth) => premium + programs

/** «186,4 млн сум»: точная сумма есть ниже и в отчёте */
const short = (value: number) =>
	value >= 1_000_000
		? `${(value / 1_000_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн сум`
		: money(value)

type TChange = { text: string; isGood: boolean | null }
const change = (
	now: number | null,
	before: number | null,
	where: string,
	{ isLessBetter = false, isShare = false } = {}
): TChange => {
	if (now === null || before === null) return { text: `в ${where} данных нет`, isGood: null }
	if (now === before) return { text: `столько же, сколько в ${where}`, isGood: null }
	const isGood = now > before !== isLessBetter
	if (isShare) return { text: `в ${where} было ${number(before)}`, isGood }
	const percent = before ? Math.round((Math.abs(now - before) / before) * 100) : 0
	const size = before >= 20 && percent ? `${number(percent)}%` : number(Math.abs(now - before))
	return { text: `на ${size} ${now > before ? 'больше' : 'меньше'}, чем в ${where}`, isGood }
}

/** Что сказать владельцу словами. Мало данных — ничего не утверждаем */
const notesOf = (now: TMonth, before: TMonth, where: string) => {
	const good: string[] = []
	const check: string[] = []
	const say = (isGood: boolean, text: string) => (isGood ? good : check).push(text)
	const [income, incomeBefore] = [revenue(now), revenue(before)]
	if (incomeBefore && Math.abs(income - incomeBefore) / incomeBefore >= 0.05)
		say(
			income > incomeBefore,
			`FIT.ME заработал ${short(income)}, а в ${where} было ${short(incomeBefore)}.`
		)
	if (now.ended >= 10) {
		const left = of(now.left, now.ended)!
		const leftBefore = before.ended >= 10 ? of(before.left, before.ended) : null
		say(
			leftBefore === null ? left < 30 : left <= leftBefore,
			`Из 100 закончившихся подписок ${number(left)} не продлили.` +
				(leftBefore === null ? '' : ` В ${where} было ${number(leftBefore)}.`)
		)
	}
	if (now.installs >= 50) {
		const paid = of(now.installsPaid, now.installs)!
		const paidBefore = before.installs >= 50 ? of(before.installsPaid, before.installs) : null
		if (paidBefore !== null && paid !== paidBefore)
			say(
				paid > paidBefore,
				`Из 100 установивших приложение Premium оплатили ${number(paid)}. В ${where} было ${number(paidBefore)}.`
			)
	}
	const refunds = of(now.refunded, now.payments, 1000)
	if (refunds !== null && now.refunded >= 3 && refunds > 10)
		say(
			false,
			`Из 1 000 оплат пришлось вернуть ${number(refunds)}. Посмотрите, что не понравилось.`
		)
	return { good, check }
}

/** Таблица для Excel: точка с запятой и метка кодировки, чтобы русские буквы открылись верно */
const download = ({ month, now, before, trainers }: TResults) => {
	const cell = (value: string | number) => {
		// Имя, похожее на формулу, Excel не должен выполнить
		const text = String(value).replace(/^([=+\-@\t\r])/, "'$1")
		return `"${text.replace(/"/g, '""')}"`
	}
	const rows: (string | number)[][] = [
		['Показатель', month, shift(month, -1)],
		...(
			[
				['Оплаты Premium, сум', 'premium'],
				['Продажи программ FIT.ME, сум', 'programs'],
				['Ученики заплатили тренерам, сум', 'trainers'],
				['Всего оплат', 'payments'],
				['Возвратов', 'refunded'],
				['Платят за Premium, человек', 'payers'],
				['Из них оплатили сразу год', 'yearly'],
				['Подписок закончилось', 'ended'],
				['Из них не продлили', 'left'],
				['Новых установок', 'installs'],
				['Из них оплатили Premium', 'installsPaid'],
				['Тренеров с учениками', 'trainersWithStudents']
			] as const
		).map(([name, key]) => [name, now[key], before[key]]),
		...now.currencies.map(({ currency, amount }) => [
			`Оплаты через Apple, ${currency}`,
			amount,
			''
		]),
		[],
		['Тренер', 'Учеников', 'Оплат', 'Ученики заплатили, сум'],
		...trainers.map(({ name, students, payments, amount }) => [name, students, payments, amount])
	]
	const text = rows.map(row => row.map(cell).join(';')).join('\r\n')
	const link = document.createElement('a')
	link.href = URL.createObjectURL(new Blob([`\ufeff${text}`], { type: 'text/csv;charset=utf-8' }))
	link.download = `FIT.ME ${month}.csv`
	link.click()
	URL.revokeObjectURL(link.href)
}

export const Results = () => {
	const { param, change: go } = useList('')
	const { data, error, isPlaceholderData } = useQuery({
		queryKey: ['/results', param('month')],
		queryFn: () => get<TResults>('/results', { month: param('month') }),
		placeholderData: keepPreviousData
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const { month, now, before, trainers } = data
	const where = nameOfMonth(shift(month, -1), 1)
	const income = revenue(now)
	const leftNow = of(now.left, now.ended)
	const cards: [string, string, TChange][] = [
		['FIT.ME заработал за месяц', short(income), change(income, revenue(before), where)],
		[
			'Платят за Premium',
			`${number(now.payers)} ${plural(now.payers, 'человек', 'человека', 'человек')}`,
			change(now.payers, before.payers, where)
		],
		[
			'Тренеров с учениками',
			number(now.trainersWithStudents),
			change(now.trainersWithStudents, before.trainersWithStudents, where)
		],
		[
			'Ученики заплатили тренерам',
			short(now.trainers),
			change(now.trainers, before.trainers, where)
		],
		[
			'Не продлили Premium',
			leftNow === null ? 'нет данных' : `${number(leftNow)} из 100`,
			change(leftNow, of(before.left, before.ended), where, { isLessBetter: true, isShare: true })
		]
	]
	const sources = [
		{ name: 'Пользователи оплатили Premium', value: now.premium },
		{ name: 'Продажи программ FIT.ME', value: now.programs }
	]
	const { good, check } = notesOf(now, before, where)
	const current = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 7)

	return (
		<div className={clsx('grid gap-4', isPlaceholderData && 'opacity-60')}>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<select
					aria-label='Месяц'
					value={month}
					onChange={({ target }) => go({ month: target.value })}
					className='input w-auto'
				>
					{monthsFrom(data.firstMonth, current).map(value => (
						<option
							key={value}
							value={value}
						>
							{nameOfMonth(value)} {partsOf(value)[0]}
						</option>
					))}
				</select>
				<Button onClick={() => download(data)}>
					<Download size={18} />
					Скачать отчёт
				</Button>
			</div>
			{!data.isOver && (
				<Notice>
					{nameOfMonth(month).replace(/^./, letter => letter.toUpperCase())} ещё не закончился,
					поэтому сравнение с прошлым месяцем предварительное.
				</Notice>
			)}
			<div className='grid grid-cols-2 gap-3 lg:grid-cols-5'>
				{cards.map(([title, value, { text, isGood }]) => (
					<Card
						key={title}
						className='max-lg:last:col-span-2'
					>
						<p className='text-sm text-ink-soft'>{title}</p>
						<p className='mt-1 text-xl font-extrabold tabular-nums tracking-tight xl:text-2xl'>
							{value}
						</p>
						<p
							className={clsx(
								'mt-1 text-sm',
								isGood === null
									? 'text-ink-soft'
									: isGood
										? 'font-medium text-[#0B6B33]'
										: 'font-medium text-accent-deep'
							)}
						>
							{text}
						</p>
					</Card>
				))}
			</div>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]'>
				<Card title='Откуда пришли деньги FIT.ME'>
					<p className='-mt-2 mb-4 text-sm text-ink-soft'>
						Всего {money(income)}. Чем длиннее полоса, тем больше доля в общей сумме.
					</p>
					<Bars
						max={income}
						items={sources.map(({ name, value }) => ({
							name,
							value,
							text: short(value),
							hint: income ? `${Math.round((value / income) * 100)}%` : '—'
						}))}
					/>
					{now.currencies.length > 0 && (
						<p className='mt-4 text-sm text-ink-soft'>
							Отдельно через Apple:{' '}
							{now.currencies.map(({ amount, currency }) => money(amount, currency)).join(', ')}.
							Apple берёт оплату в валюте страны, поэтому с сумами её не складываем.
						</p>
					)}
				</Card>
				<Card title='Ещё важные цифры'>
					<Facts
						items={[
							[
								'Из 100 установивших оплатили Premium',
								amountOf(of(now.installsPaid, now.installs))
							],
							['Из 100 подписчиков оплатили сразу год', amountOf(of(now.yearly, now.payers))],
							['Из 1 000 оплат пришлось вернуть', amountOf(of(now.refunded, now.payments, 1000))],
							['Новых установок', number(now.installs)]
						]}
					/>
				</Card>
			</div>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]'>
				<section className='min-w-0'>
					<h2 className='mb-3'>Тренеры, чьи ученики заплатили больше всего</h2>
					<Table
						rows={trainers}
						to={({ id }) => `/trainers/${id}`}
						empty={`В ${nameOfMonth(month, 1)} ученики ничего не покупали у тренеров.`}
						columns={[
							{ title: 'Тренер', cell: ({ name }) => name },
							{ title: 'Учеников', isRight: true, cell: ({ students }) => number(students) },
							{ title: 'Оплат', isRight: true, cell: ({ payments }) => number(payments) },
							{
								title: 'Ученики заплатили',
								isRight: true,
								cell: ({ amount }) => <span className='whitespace-nowrap'>{money(amount)}</span>
							}
						]}
					/>
				</section>
				<Card title='На что обратить внимание'>
					{good.length || check.length ? (
						<div className='grid gap-3'>
							{good.length > 0 && (
								<div className='rounded-xl bg-[#E9FBF0] px-4 py-3 text-[#0B4F27]'>
									<p className='font-semibold'>Работает хорошо</p>
									{good.map(text => (
										<p
											key={text}
											className='mt-1'
										>
											{text}
										</p>
									))}
								</div>
							)}
							{check.length > 0 && (
								<div className='rounded-xl bg-[#FFF6DC] px-4 py-3 text-[#5E3B00]'>
									<p className='font-semibold'>Стоит проверить</p>
									{check.map(text => (
										<p
											key={text}
											className='mt-1'
										>
											{text}
										</p>
									))}
								</div>
							)}
						</div>
					) : (
						<p className='text-ink-soft'>
							Пока мало данных для выводов. Они появятся, когда будет что сравнить.
						</p>
					)}
				</Card>
			</div>
		</div>
	)
}
