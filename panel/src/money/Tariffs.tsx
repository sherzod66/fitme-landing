import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, put } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { nameOf, number, plural } from '../texts'
import type { TTrainerTariff } from '../types'
import { Button, Card, Field, Notice, Skeleton } from '../ui'

const MARATHONS: Record<TTrainerTariff['marathons'], string> = {
	NONE: 'марафонов нет',
	PRO: 'про-марафоны',
	MASS: 'массовые марафоны'
}

export const Tariffs = () => {
	const canEdit = useCanEdit('settings')
	const { data, error } = useQuery({
		queryKey: ['/trainer-tariffs'],
		queryFn: () => get<TTrainerTariff[]>('/trainer-tariffs')
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	return (
		<div className='grid gap-4'>
			{!canEdit && <Notice>Тарифы меняет только супер-админ.</Notice>}
			<div className='grid items-start gap-4 lg:grid-cols-3'>
				{data.map((tariff, index) => (
					<Tariff
						key={tariff.id}
						tariff={tariff}
						isFirst={!index}
						canEdit={canEdit}
					/>
				))}
			</div>
			<p className='max-w-3xl text-sm text-ink-soft'>
				Новая цена действует со следующей оплаты, о списании тренер узнаёт за три дня. Новая
				комиссия считается только с новых продаж. Если уменьшить лимит, нынешние ученики и программы
				останутся, но добавить новых тренер не сможет.
			</p>
		</div>
	)
}

const FIELDS = ['price', 'studentsLimit', 'plansLimit', 'commission'] as const
type TKey = (typeof FIELDS)[number]
type TForm = Record<TKey, string>
const formOf = (tariff: TTrainerTariff) =>
	Object.fromEntries(FIELDS.map(key => [key, String(tariff[key] ?? '')])) as TForm

const Tariff = ({
	tariff,
	isFirst,
	canEdit
}: {
	tariff: TTrainerTariff
	isFirst: boolean
	canEdit: boolean
}) => {
	const [form, setForm] = useState(() => formOf(tariff))
	const saved = formOf(tariff)
	const isChanged = FIELDS.some(key => form[key] !== saved[key])
	const save = useAction(
		() =>
			put(`/trainer-tariffs/${tariff.id}`, {
				price: Number(form.price),
				commission: Number(form.commission),
				studentsLimit: form.studentsLimit ? Number(form.studentsLimit) : null,
				plansLimit: form.plansLimit ? Number(form.plansLimit) : null
			}),
		'Тариф сохранён'
	)
	const field = (key: TKey, label: string, hint: string, isRequired = false) => (
		<Field
			label={label}
			hint={hint}
		>
			{id => (
				<input
					id={id}
					inputMode='numeric'
					required={isRequired}
					value={form[key]}
					onChange={({ target }) =>
						setForm(old => ({ ...old, [key]: target.value.replace(/\D/g, '').slice(0, 9) }))
					}
					className='input'
				/>
			)}
		</Field>
	)
	const { trainers, marathons, hasAssistant } = tariff
	return (
		<Card title={`«${nameOf(tariff.name)}»`}>
			<p className='-mt-2 mb-4 text-sm text-ink-soft'>
				{number(trainers)} {plural(trainers, 'тренер', 'тренера', 'тренеров')},{' '}
				{MARATHONS[marathons]}
				{hasAssistant && ', помощник (скоро)'}
			</p>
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
					{field(
						'price',
						'Цена в месяц, сум',
						isFirst
							? 'Ноль: тариф бесплатный и есть у каждого тренера. Если поставить цену, без оплаты нельзя будет брать новых учеников и добавлять программы в каталог.'
							: 'Списывается с карты тренера раз в месяц.',
						true
					)}
					{field('studentsLimit', 'Учеников, не больше', 'Пустое поле: без ограничений.')}
					{field('plansLimit', 'Программ в каталоге, не больше', 'Вместе с планами питания.')}
					{field('commission', 'Комиссия FIT.ME, %', 'С каждой продажи тренера, от 0 до 90.', true)}
					{canEdit && (
						<Button
							type='submit'
							look='main'
							disabled={!isChanged || Number(form.commission) > 90}
							isBusy={save.isPending}
						>
							Сохранить
						</Button>
					)}
				</fieldset>
			</form>
		</Card>
	)
}
