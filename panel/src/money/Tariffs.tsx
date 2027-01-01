import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { get, put } from '../api'
import { Check, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { MARATHONS, money, nameOf, number, plural } from '../texts'
import type { TTrainerTariff } from '../types'
import { Button, Card, Dialog, Facts, Field, Notice, Skeleton } from '../ui'

import { PremiumTariffs } from './PremiumTariffs'

/** Все тарифы: Premium для учеников и подписка для тренеров */
export const Tariffs = () => {
	const canEdit = useCanEdit('tariffs')
	return (
		<div className='grid gap-8'>
			{!canEdit && <Notice>Тарифы меняют супер-админ и администратор.</Notice>}
			<PremiumTariffs canEdit={canEdit} />
			<TrainerTariffs canEdit={canEdit} />
		</div>
	)
}

export const Group = ({
	title,
	hint,
	action,
	children
}: {
	title: string
	hint: string
	action?: ReactNode
	children: ReactNode
}) => (
	<section>
		<div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
			<h2>{title}</h2>
			{action}
		</div>
		<div className='grid items-stretch gap-4 lg:grid-cols-3'>{children}</div>
		<p className='mt-3 max-w-3xl text-sm text-ink-soft'>{hint}</p>
	</section>
)

export const EditButton = ({ name, onClick }: { name: string; onClick: () => void }) => (
	<Button
		className='mt-4'
		aria-label={`Изменить тариф «${name}»`}
		onClick={onClick}
	>
		<Pencil size={18} />
		Изменить
	</Button>
)

/** Только цифры: сумма, лимит или процент */
export const NumberField = ({
	label,
	hint,
	value,
	isRequired,
	onChange
}: {
	label: string
	hint: string
	value: string
	isRequired?: boolean
	onChange: (value: string) => void
}) => (
	<Field
		label={label}
		hint={hint}
	>
		{id => (
			<input
				id={id}
				inputMode='numeric'
				required={isRequired}
				value={value}
				onChange={({ target }) => onChange(target.value.replace(/\D/g, '').slice(0, 8))}
				className='input'
			/>
		)}
	</Field>
)

const TrainerTariffs = ({ canEdit }: { canEdit: boolean }) => {
	const [chosen, setChosen] = useState<TTrainerTariff | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/trainer-tariffs'],
		queryFn: () => get<TTrainerTariff[]>('/trainer-tariffs')
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const limit = (value: number | null) =>
		value === null ? 'без ограничений' : `до ${number(value)}`
	return (
		<Group
			title='Тарифы тренеров'
			hint='Новая цена действует со следующей оплаты, о списании тренер узнаёт за три дня. Новая комиссия считается только с новых продаж. Если уменьшить лимит, нынешние ученики и программы останутся, но добавить новых тренер не сможет.'
		>
			{data.map(tariff => (
				<Card
					key={tariff.id}
					title={`«${nameOf(tariff.name)}»`}
				>
					<p className='-mt-2 mb-3 text-sm text-ink-soft'>
						{number(tariff.trainers)} {plural(tariff.trainers, 'тренер', 'тренера', 'тренеров')}
					</p>
					<Facts
						items={[
							['Цена', tariff.price ? `${money(tariff.price)} в месяц` : 'бесплатно'],
							['Ученики', limit(tariff.studentsLimit)],
							['Программы в каталоге', limit(tariff.plansLimit)],
							['Комиссия FIT.ME', `${tariff.commission}%`],
							['Марафоны', MARATHONS[tariff.marathons]],
							['Помощник (скоро)', tariff.hasAssistant ? 'есть' : 'нет'],
							['Конструктор упражнений в 3D', tariff.hasConstructor ? 'есть' : 'нет']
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
				<TrainerTariffDialog
					tariff={chosen}
					isFirst={chosen.id === data[0].id}
					onClose={() => setChosen(null)}
				/>
			)}
		</Group>
	)
}

const TrainerTariffDialog = ({
	tariff,
	isFirst,
	onClose
}: {
	tariff: TTrainerTariff
	isFirst: boolean
	onClose: () => void
}) => {
	const [form, setForm] = useState({
		name: fullText(tariff.name),
		price: String(tariff.price),
		studentsLimit: String(tariff.studentsLimit ?? ''),
		plansLimit: String(tariff.plansLimit ?? ''),
		commission: String(tariff.commission),
		marathons: tariff.marathons,
		hasAssistant: tariff.hasAssistant,
		hasConstructor: tariff.hasConstructor
	})
	const change = (values: Partial<typeof form>) => setForm(old => ({ ...old, ...values }))
	const save = useAction(
		() =>
			put(`/trainer-tariffs/${tariff.id}`, {
				...form,
				price: Number(form.price),
				commission: Number(form.commission),
				studentsLimit: form.studentsLimit ? Number(form.studentsLimit) : null,
				plansLimit: form.plansLimit ? Number(form.plansLimit) : null
			}),
		'Тариф сохранён',
		onClose
	)
	return (
		<Dialog
			title={`Тариф «${nameOf(tariff.name)}»`}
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
				<div className='grid items-start gap-4 md:grid-cols-2'>
					<NumberField
						label='Цена в месяц, сум'
						hint={
							isFirst
								? 'Ноль: тариф бесплатный и есть у каждого тренера. Если поставить цену, без оплаты нельзя будет брать новых учеников и добавлять программы в каталог.'
								: 'Списывается с карты тренера раз в месяц. Чтобы тариф покупали и на iPhone, для этой цены нужна строка в «Правилах», в списке «Цены на iPhone».'
						}
						value={form.price}
						isRequired
						onChange={price => change({ price })}
					/>
					<NumberField
						label='Комиссия FIT.ME, %'
						hint='С каждой продажи тренера, от 0 до 90.'
						value={form.commission}
						isRequired
						onChange={commission => change({ commission })}
					/>
					<NumberField
						label='Учеников, не больше'
						hint='Пустое поле: без ограничений.'
						value={form.studentsLimit}
						onChange={studentsLimit => change({ studentsLimit })}
					/>
					<NumberField
						label='Программ в каталоге, не больше'
						hint='Вместе с планами питания. Пустое поле: без ограничений.'
						value={form.plansLimit}
						onChange={plansLimit => change({ plansLimit })}
					/>
					<Field
						label='Марафоны'
						hint='Какие марафоны тренер может проводить.'
					>
						{id => (
							<select
								id={id}
								value={form.marathons}
								onChange={({ target }) =>
									change({ marathons: target.value as TTrainerTariff['marathons'] })
								}
								className='input'
							>
								{Object.entries(MARATHONS).map(([value, text]) => (
									<option
										key={value}
										value={value}
									>
										{text}
									</option>
								))}
							</select>
						)}
					</Field>
					<div className='md:pt-7'>
						<Check
							value={form.hasAssistant}
							onChange={hasAssistant => change({ hasAssistant })}
						>
							Помощник тренера. Тренер увидит его с пометкой «скоро».
						</Check>
					</div>
					<div className='md:pt-7'>
						<Check
							value={form.hasConstructor}
							onChange={hasConstructor => change({ hasConstructor })}
						>
							Конструктор упражнений. Тренер собирает свои упражнения с показом техники на
							3D-фигуре.
						</Check>
					</div>
				</div>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={Number(form.commission) > 90}
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}

export const AddButton = ({ onClick }: { onClick: () => void }) => (
	<Button onClick={onClick}>
		<Plus size={18} />
		Новый тариф
	</Button>
)
