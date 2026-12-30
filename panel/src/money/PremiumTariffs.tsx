import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, post, put } from '../api'
import { Check, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { days, money, nameOf, number, plural } from '../texts'
import type { TPremiumTariff, TPremiumTier, TTier } from '../types'
import { Badge, Button, Card, Dialog, Facts, Field, Notice, Skeleton, Tabs } from '../ui'

import { AddButton, EditButton, Group, NumberField } from './Tariffs'

type TTiers = { freePhotos: number; tiers: TPremiumTier[] }

const monthsText = (count: number) => `${count} ${plural(count, 'месяц', 'месяца', 'месяцев')}`

export const PremiumTariffs = ({ canEdit }: { canEdit: boolean }) => {
	const [chosen, setChosen] = useState<TPremiumTariff | 'NEW' | null>(null)
	const [tier, setTier] = useState<TTier>('PREMIUM')
	const tariffs = useQuery({
		queryKey: ['/premium-tariffs'],
		queryFn: () => get<TPremiumTariff[]>('/premium-tariffs')
	})
	const tiers = useQuery({
		queryKey: ['/premium-tiers'],
		queryFn: () => get<TTiers>('/premium-tiers')
	})
	const error = tariffs.error ?? tiers.error
	if (error) return <Notice>{error.message}</Notice>
	if (!tariffs.data || !tiers.data) return <Skeleton />
	const data = tariffs.data.filter(tariff => tariff.tier === tier)
	const perks = tiers.data.tiers.find(item => item.tier === tier)!
	const isSold = data.some(({ isActive }) => isActive)
	return (
		<Group
			title='Тарифы Premium'
			hint='Новая цена действует сразу. Кто уже оплатил Premium, доплачивать не будет. О новой цене автопродления человек узнаёт за неделю до списания, а если предупредить за три дня не получилось, один раз спишется прежняя. На iPhone цену меняют отдельно, в App Store Connect.'
			action={canEdit && <AddButton onClick={() => setChosen('NEW')} />}
		>
			<div className='grid gap-3 lg:col-span-3'>
				<Tabs
					label='Тариф'
					value={tier}
					onChange={setTier}
					items={tiers.data.tiers.map(item => ({ value: item.tier, text: nameOf(item.name) }))}
				/>
				{!isSold && (
					<Notice>
						Тариф ещё не продаётся: в приложении его не видно. Проверьте цены и состав, затем
						отметьте «Продаётся» у нужных сроков.
					</Notice>
				)}
				<TierCard
					key={tier}
					perks={perks}
					freePhotos={tiers.data.freePhotos}
					canEdit={canEdit}
				/>
			</div>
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
					tier={tier}
					tierName={nameOf(perks.name)}
					onClose={() => setChosen(null)}
				/>
			)}
		</Group>
	)
}

const PremiumDialog = ({
	tariff,
	tier,
	tierName,
	onClose
}: {
	tariff?: TPremiumTariff
	tier: TTier
	tierName: string
	onClose: () => void
}) => {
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
				: post('/premium-tariffs', { ...dto, durationMonths: Number(months), tier })
		},
		tariff ? 'Тариф сохранён' : 'Тариф создан',
		onClose
	)
	const isOldPriceWrong = !!form.oldPrice && Number(form.oldPrice) <= Number(form.price)
	return (
		<Dialog
			title={tariff ? `${tierName}: ${nameOf(tariff.name)}` : `Новый срок ${tierName}`}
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
						Отметить как самый популярный. Такая отметка бывает только у одного срока.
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

/** Что получает человек с этим тарифом. Приложение показывает это на экране выбора */
const TierCard = ({
	perks,
	freePhotos,
	canEdit
}: {
	perks: TPremiumTier
	freePhotos: number
	canEdit: boolean
}) => {
	const [isOpen, setIsOpen] = useState(false)
	const name = nameOf(perks.name)
	return (
		<Card title={`Что даёт ${name}`}>
			<p className='-mt-2 mb-3 text-sm text-ink-soft'>{nameOf(perks.note)}</p>
			<Facts
				items={[
					['Фото еды в день', `${perks.photoLimit}, без Premium ${freePhotos}`],
					[
						'Скидка на программы и марафоны тренеров',
						perks.trainerDiscount ? `${perks.trainerDiscount}%` : 'нет'
					],
					['Посещения залов партнёров в месяц', perks.gymVisits ? String(perks.gymVisits) : 'нет'],
					['Поддержка без очереди', perks.isPriority ? 'да' : 'нет'],
					['За выполненный челлендж', days(perks.rewardDays)]
				]}
			/>
			{canEdit && (
				<EditButton
					name={`Состав ${name}`}
					onClick={() => setIsOpen(true)}
				/>
			)}
			{isOpen && (
				<TierDialog
					perks={perks}
					freePhotos={freePhotos}
					onClose={() => setIsOpen(false)}
				/>
			)}
		</Card>
	)
}

const TierDialog = ({
	perks,
	freePhotos,
	onClose
}: {
	perks: TPremiumTier
	freePhotos: number
	onClose: () => void
}) => {
	const [form, setForm] = useState({
		name: fullText(perks.name),
		note: fullText(perks.note),
		photoLimit: String(perks.photoLimit),
		trainerDiscount: String(perks.trainerDiscount),
		gymVisits: String(perks.gymVisits),
		isPriority: perks.isPriority,
		rewardDays: String(perks.rewardDays),
		freePhotos: String(freePhotos)
	})
	const change = (values: Partial<typeof form>) => setForm(old => ({ ...old, ...values }))
	const save = useAction(
		() =>
			put(`/premium-tiers/${perks.tier}`, {
				...form,
				photoLimit: Number(form.photoLimit),
				trainerDiscount: Number(form.trainerDiscount),
				gymVisits: Number(form.gymVisits),
				rewardDays: Number(form.rewardDays),
				freePhotos: Number(form.freePhotos)
			}),
		'Состав тарифа сохранён',
		onClose
	)
	return (
		<Dialog
			title={`Что даёт ${nameOf(perks.name)}`}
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
					label='Кому подойдёт'
					hint='Одна строка под названием на экране выбора тарифа.'
					value={form.note}
					isFull
					maxLength={120}
					onChange={note => change({ note })}
				/>
				<div className='grid items-start gap-4 md:grid-cols-2'>
					<NumberField
						label='Фото еды в день'
						hint='Сколько фотографий распознаёт приложение, от 1 до 200.'
						value={form.photoLimit}
						isRequired
						onChange={photoLimit => change({ photoLimit })}
					/>
					<NumberField
						label='Фото еды в день без Premium'
						hint='Одно число на всех, кто не платит, от 0 до 50. Ноль: только с Premium.'
						value={form.freePhotos}
						isRequired
						onChange={value => change({ freePhotos: value })}
					/>
					<NumberField
						label='Скидка у тренеров, %'
						hint='На программы, планы питания и марафоны, от 0 до 50. Её оплачивает FIT.ME: тренер получает столько же, сколько без скидки. С промокодом не складывается, действует большая.'
						value={form.trainerDiscount}
						isRequired
						onChange={trainerDiscount => change({ trainerDiscount })}
					/>
					<NumberField
						label='Дней за выполненный челлендж'
						hint='От 1 до 90. На уже начатые челленджи не влияет.'
						value={form.rewardDays}
						isRequired
						onChange={rewardDays => change({ rewardDays })}
					/>
					<NumberField
						label='Посещений залов в месяц'
						hint='Во все залы партнёров вместе, от 0 до 31. Сами залы добавляют в разделе «Реклама», на вкладке «Бонусы».'
						value={form.gymVisits}
						isRequired
						onChange={gymVisits => change({ gymVisits })}
					/>
				</div>
				<Check
					value={form.isPriority}
					onChange={isPriority => change({ isPriority })}
				>
					Поддержка отвечает без очереди: такие обращения стоят в списке первыми.
				</Check>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
