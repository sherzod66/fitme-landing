import { useQuery } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Bars } from '../Bars'
import { get, put } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { shortDate } from '../texts'
import type { TCancelReason, TCancelReasons, TPayRules } from '../types'
import { Button, Card, Field, Notice, Skeleton } from '../ui'

type TKey = Exclude<keyof TPayRules, 'applePrices'>
type TField = { key: TKey; label: string; hint: string; min: number; max: number }

const TRAINERS: TField[] = [
	{
		key: 'appleFee',
		label: 'Доля Apple, %',
		hint: 'Apple забирает её с каждой покупки на iPhone. Остаток делится между тренером и FIT.ME.',
		min: 0,
		max: 50
	},
	{
		key: 'payoutDay',
		label: 'День выплаты',
		hint: 'Какого числа каждого месяца переводить деньги тренерам.',
		min: 1,
		max: 28
	},
	{
		key: 'planPriceMin',
		label: 'Цена программы от, сум',
		hint: 'Дешевле тренер поставить не сможет. Бесплатной программа может быть всегда.',
		min: 1000,
		max: 100_000_000
	},
	{
		key: 'planPriceMax',
		label: 'Цена программы до, сум',
		hint: 'Дороже тренер поставить не сможет.',
		min: 1000,
		max: 100_000_000
	}
]
const FRIENDS: TField[] = [
	{
		key: 'friendDays',
		label: 'Другу, дней Premium',
		hint: 'Получает сразу после регистрации по приглашению.',
		min: 0,
		max: 90
	},
	{
		key: 'inviterDays',
		label: 'Пригласившему, дней Premium',
		hint: 'Получает, когда друг первый раз оплатит.',
		min: 0,
		max: 90
	},
	{
		key: 'rewardsLimit',
		label: 'Наград в месяц, не больше',
		hint: 'Сколько раз за месяц один человек может получить дни за друзей.',
		min: 0,
		max: 100
	}
]

const RETURN: TField[] = [
	{
		key: 'returnPercent',
		label: 'Скидка, %',
		hint: 'На первую оплату после возвращения. 0: скидку не предлагать.',
		min: 0,
		max: 70
	},
	{
		key: 'returnAfterDays',
		label: 'Через сколько дней предложить',
		hint: 'Считаем от дня, когда закончился Premium.',
		min: 1,
		max: 60
	},
	{
		key: 'returnValidDays',
		label: 'Сколько дней действует',
		hint: 'Короткий срок помогает человеку решиться.',
		min: 1,
		max: 30
	}
]
const REASONS: Record<TCancelReason, string> = {
	PRICE: 'Дорого',
	NO_TIME: 'Нет времени заниматься',
	NOT_USED: 'Мало пользуюсь',
	GOAL_DONE: 'Цель достигнута',
	MISSING: 'Не хватает нужной функции',
	TECH: 'Ошибки в приложении',
	OTHER: 'Другое'
}

/** Что люди отвечают, когда отменяют автопродление */
const CancelReasons = () => {
	const { data, error } = useQuery({
		queryKey: ['/cancel-reasons'],
		queryFn: () => get<TCancelReasons>('/cancel-reasons')
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	return (
		<Card title={`Почему отменяют подписку, за ${data.days} дней`}>
			{data.total ? (
				<>
					<Bars
						max={data.total}
						items={data.reasons.map(({ reason, count }) => ({
							name: REASONS[reason],
							value: count,
							text: count,
							hint: `${Math.round((count / data.total) * 100)}%`
						}))}
					/>
					{data.texts.length > 0 && (
						<ul className='mt-4 grid gap-2'>
							{data.texts.map(({ id, createdAt, reason, text, user }) => (
								<li
									key={id}
									className='rounded-lg bg-ground p-3'
								>
									<p className='break-words'>{text}</p>
									<p className='mt-1 text-sm text-ink-soft'>
										{REASONS[reason]} · {shortDate(createdAt)}
										{user && (
											<>
												{' · '}
												<Link
													to={`/users/${user.id}`}
													className='underline'
												>
													{user.name}
												</Link>
											</>
										)}
									</p>
								</li>
							))}
						</ul>
					)}
				</>
			) : (
				<p className='max-w-2xl text-ink-soft'>
					Ответов пока нет. Вопрос появляется в приложении, когда человек отменяет автопродление.
					Отвечать не обязательно.
				</p>
			)}
		</Card>
	)
}

export const PayRules = () => {
	const { data, error } = useQuery({
		queryKey: ['/payment-settings'],
		queryFn: () => get<TPayRules>('/payment-settings')
	})
	if (error) return <Notice>{error.message}</Notice>
	return data ? <Form rules={data} /> : <Skeleton />
}

const Form = ({ rules }: { rules: TPayRules }) => {
	const canEdit = useCanEdit('settings')
	const [form, setForm] = useState(
		() =>
			Object.fromEntries(
				[...TRAINERS, ...FRIENDS, ...RETURN].map(({ key }) => [key, String(rules[key])])
			) as Record<TKey, string>
	)
	const [prices, setPrices] = useState(() =>
		rules.applePrices.map(({ price, productId }) => ({ price: String(price), productId }))
	)
	const save = useAction(
		() =>
			put('/payment-settings', {
				...Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)])),
				applePrices: prices.map(({ price, productId }) => ({
					price: Number(price),
					productId: productId.trim()
				}))
			}),
		'Правила сохранены'
	)
	const change = (index: number, values: Partial<(typeof prices)[number]>) =>
		setPrices(old => old.map((row, place) => (place === index ? { ...row, ...values } : row)))
	const fields = (list: TField[]) => (
		<div className='grid items-start gap-4 md:grid-cols-3'>
			{list.map(({ key, label, hint, min, max }) => (
				<Field
					key={key}
					label={label}
					hint={hint}
				>
					{id => (
						<input
							id={id}
							type='number'
							required
							min={min}
							max={max}
							value={form[key]}
							onChange={({ target }) => setForm(old => ({ ...old, [key]: target.value }))}
							className='input'
						/>
					)}
				</Field>
			))}
		</div>
	)
	return (
		<div className='grid min-w-0 gap-4'>
			<form
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<fieldset
					disabled={!canEdit}
					className='grid min-w-0 gap-4'
				>
					{!canEdit && <Notice>Правила меняет только супер-админ.</Notice>}
					<Card title='Продажи тренеров'>{fields(TRAINERS)}</Card>
					<Card title='Приглашения друзей'>{fields(FRIENDS)}</Card>
					<Card title='Скидка тем, у кого закончился Premium'>
						<p className='mb-3 max-w-2xl text-ink-soft'>
							Скидку получает тот, кто платил за Premium картой и не продлил его. Одному человеку не
							чаще раза в полгода. Уведомление приходит только тем, кто согласился на предложения, а
							сама скидка видна на экране оплаты. На покупки через Apple она не действует.
						</p>
						{fields(RETURN)}
					</Card>
					<Card title='Цены на iPhone'>
						<p className='mb-3 max-w-2xl text-ink-soft'>
							На iPhone программы, планы питания и тарифы тренеров продаёт Apple. Для каждой цены
							нужна своя покупка в App Store Connect: укажите здесь цену и номер этой покупки. Если
							цены в списке нет, купить по ней на iPhone нельзя.
						</p>
						{prices.length > 0 && (
							<ul className='mb-3 grid gap-3'>
								{prices.map(({ price, productId }, index) => (
									<li
										key={index}
										className='grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 md:grid-cols-[200px_minmax(0,420px)_auto]'
									>
										<label className='max-md:col-span-2'>
											<span className='mb-1 block text-[13px] text-ink-soft'>Цена, сум</span>
											<input
												type='number'
												required
												min={1}
												value={price}
												onChange={({ target }) => change(index, { price: target.value })}
												className='input'
											/>
										</label>
										<label>
											<span className='mb-1 block text-[13px] text-ink-soft'>
												Номер покупки (Product ID)
											</span>
											<input
												required
												pattern='[A-Za-z0-9._]{3,100}'
												title='Латинские буквы, цифры, точка и подчёркивание'
												value={productId}
												onChange={({ target }) => change(index, { productId: target.value })}
												className='input'
											/>
										</label>
										{canEdit && (
											<Button
												className='justify-self-start'
												aria-label={`Убрать цену ${price}`}
												onClick={() => setPrices(old => old.filter((_, place) => place !== index))}
											>
												<X size={18} />
											</Button>
										)}
									</li>
								))}
							</ul>
						)}
						{canEdit ? (
							<Button onClick={() => setPrices(old => [...old, { price: '', productId: '' }])}>
								<Plus size={18} />
								Добавить цену
							</Button>
						) : (
							!prices.length && <p>Цен пока нет.</p>
						)}
					</Card>
					{canEdit && (
						<div className='flex justify-end'>
							<Button
								type='submit'
								look='main'
								isBusy={save.isPending}
							>
								Сохранить
							</Button>
						</div>
					)}
				</fieldset>
			</form>
			<CancelReasons />
		</div>
	)
}
