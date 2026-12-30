import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, post, put } from '../api'
import { Check, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { money, nameOf, number, plural } from '../texts'
import type { TPremiumTariff } from '../types'
import { Badge, Button, Card, Dialog, Facts, Field, Notice, Skeleton } from '../ui'

import { AddButton, EditButton, Group, NumberField } from './Tariffs'

const monthsText = (count: number) => `${count} ${plural(count, 'месяц', 'месяца', 'месяцев')}`

export const PremiumTariffs = ({ canEdit }: { canEdit: boolean }) => {
	const [chosen, setChosen] = useState<TPremiumTariff | 'NEW' | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/premium-tariffs'],
		queryFn: () => get<TPremiumTariff[]>('/premium-tariffs')
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	return (
		<Group
			title='Тарифы Premium'
			hint='Новая цена действует сразу. Кто уже оплатил Premium, доплачивать не будет, а при автопродлении с карты спишется новая цена. На iPhone цену меняют отдельно, в App Store Connect.'
			action={canEdit && <AddButton onClick={() => setChosen('NEW')} />}
		>
			{data.map(tariff => (
				<Card
					key={tariff.id}
					title={nameOf(tariff.name)}
					action={
						<span className='flex gap-2'>
							{tariff.isPopular && <Badge tone='green'>Популярный</Badge>}
							{!tariff.isActive && <Badge tone='grey'>Не продаётся</Badge>}
						</span>
					}
				>
					<Facts
						items={[
							['Цена', money(tariff.price)],
							...(tariff.oldPrice > tariff.price
								? ([['Зачёркнутая цена', money(tariff.oldPrice)]] as [string, string][])
								: []),
							['Срок', monthsText(tariff.durationMonths)],
							['Сейчас оплачен у', `${number(tariff.people)} чел.`],
							['На iPhone', tariff.appleProductId ? 'продаётся' : 'не продаётся']
						]}
					/>
					{canEdit && (
						<EditButton
							name={nameOf(tariff.name)}
							onClick={() => setChosen(tariff)}
						/>
					)}
				</Card>
			))}
			{chosen && (
				<PremiumDialog
					tariff={chosen === 'NEW' ? undefined : chosen}
					onClose={() => setChosen(null)}
				/>
			)}
		</Group>
	)
}

const PremiumDialog = ({ tariff, onClose }: { tariff?: TPremiumTariff; onClose: () => void }) => {
	const [form, setForm] = useState({
		name: fullText(tariff?.name),
		description: fullText(tariff?.description),
		price: String(tariff?.price ?? ''),
		oldPrice: tariff?.oldPrice ? String(tariff.oldPrice) : '',
		isPopular: tariff?.isPopular ?? false,
		isActive: tariff?.isActive ?? true,
		appleProductId: tariff?.appleProductId ?? ''
	})
	const [months, setMonths] = useState('1')
	const change = (values: Partial<typeof form>) => setForm(old => ({ ...old, ...values }))
	const save = useAction(
		() => {
			const dto = {
				...form,
				price: Number(form.price),
				oldPrice: Number(form.oldPrice),
				appleProductId: form.appleProductId.trim() || null
			}
			return tariff
				? put(`/premium-tariffs/${tariff.id}`, dto)
				: post('/premium-tariffs', { ...dto, durationMonths: Number(months) })
		},
		tariff ? 'Тариф сохранён' : 'Тариф создан',
		onClose
	)
	const isOldPriceWrong = !!form.oldPrice && Number(form.oldPrice) <= Number(form.price)
	return (
		<Dialog
			title={tariff ? `Premium: ${nameOf(tariff.name)}` : 'Новый тариф Premium'}
			isForm
			onClose={onClose}
		>
			<form
				className='grid gap-5'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<TextField
					label='Название'
					value={form.name}
					isFull
					maxLength={40}
					onChange={name => change({ name })}
				/>
				<TextField
					label='Пояснение'
					hint='Появится под тарифом, когда человек его выберет. Можно оставить пустым.'
					value={form.description}
					rows={2}
					maxLength={300}
					onChange={description => change({ description })}
				/>
				<div className='grid items-start gap-4 md:grid-cols-2'>
					<NumberField
						label='Цена за весь срок, сум'
						hint='Не меньше 1000 сум.'
						value={form.price}
						isRequired
						onChange={price => change({ price })}
					/>
					<NumberField
						label='Зачёркнутая цена, сум'
						hint={
							isOldPriceWrong
								? 'Она должна быть больше новой цены.'
								: 'Прежняя цена рядом с новой, чтобы была видна скидка. Пустое поле: не показывать.'
						}
						value={form.oldPrice}
						onChange={oldPrice => change({ oldPrice })}
					/>
					<Field
						label='Срок'
						hint={
							tariff
								? 'Срок готового тарифа не меняется: по нему считаются уже проданные подписки. Для другого срока создайте новый тариф.'
								: 'Потом срок изменить нельзя.'
						}
					>
						{id => (
							<select
								id={id}
								disabled={!!tariff}
								value={tariff?.durationMonths ?? months}
								onChange={({ target }) => setMonths(target.value)}
								className='input'
							>
								{Array.from({ length: 24 }, (_, index) => index + 1).map(count => (
									<option
										key={count}
										value={count}
									>
										{monthsText(count)}
									</option>
								))}
							</select>
						)}
					</Field>
					<Field
						label='Номер покупки в App Store (Product ID)'
						hint={
							tariff?.appleProductId
								? 'Изменить нельзя: по этому номеру Apple продлевает купленные подписки.'
								: 'Берётся из App Store Connect. Без номера тариф на iPhone не продаётся.'
						}
					>
						{id => (
							<input
								id={id}
								disabled={!!tariff?.appleProductId}
								pattern='[A-Za-z0-9._]{3,100}'
								title='Латинские буквы, цифры, точка и подчёркивание'
								value={form.appleProductId}
								onChange={({ target }) => change({ appleProductId: target.value })}
								className='input'
							/>
						)}
					</Field>
				</div>
				<div>
					<Check
						value={form.isPopular}
						onChange={isPopular => change({ isPopular })}
					>
						Отметить как самый популярный. Такая отметка бывает только у одного тарифа.
					</Check>
					<Check
						value={form.isActive}
						onChange={isActive => change({ isActive })}
					>
						Продаётся. Если снять отметку, новые люди тариф не увидят, а купленный Premium
						останется.
					</Check>
				</div>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={isOldPriceWrong || Number(form.price) < 1000}
						isBusy={save.isPending}
					>
						{tariff ? 'Сохранить' : 'Создать тариф'}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
