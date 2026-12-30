import { useQuery } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useState } from 'react'

import { get, put } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import type { TPayRules } from '../types'
import { Button, Card, Field, Notice, Skeleton } from '../ui'

type TKey = Exclude<keyof TPayRules, 'applePrices'>
type TField = { key: TKey; label: string; hint: string; min: number; max: number }

const TRAINERS: TField[] = [
	{
		key: 'commission',
		label: 'Комиссия FIT.ME, %',
		hint: 'Какую часть продажи тренера оставляет себе FIT.ME. Для прошлых продаж не изменится.',
		min: 0,
		max: 90
	},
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
				[...TRAINERS, ...FRIENDS].map(({ key }) => [key, String(rules[key])])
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
				<Card title='Цены программ на iPhone'>
					<p className='mb-3 max-w-2xl text-ink-soft'>
						На iPhone программы и планы питания продаёт Apple. Для каждой цены нужна своя покупка в
						App Store Connect: укажите здесь цену и номер этой покупки. Если цены программы в списке
						нет, купить её на iPhone нельзя.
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
	)
}
