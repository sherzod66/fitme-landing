import { useQuery } from '@tanstack/react-query'

import { get, post } from '../api'
import { NumberInput } from '../builder/shared'
import { useDelayed } from '../hooks'
import { GOALS, LANGUAGES, days, number, plural } from '../texts'
import type { TConditions, TPage, TPeopleList } from '../types'
import { Field } from '../ui'

const CHOICES = {
	role: ['Кто', { USER: 'Спортсмены', TRAINER: 'Тренеры' }],
	language: ['Язык приложения', LANGUAGES],
	premium: [
		'Premium',
		{ ACTIVE: 'Действует сейчас', ENDED: 'Был, но закончился', NEVER: 'Никогда не было' }
	],
	goal: ['Цель', GOALS],
	gender: ['Пол', { FEMALE: 'Женщины', MALE: 'Мужчины' }]
} as const satisfies Partial<Record<keyof TConditions, [string, Record<string, string>]>>

const PERIODS = {
	newDays: ['Пришли в FIT.ME за последние, дней', n => `пришли за ${days(n)}`],
	activeDays: ['Заходили за последние, дней', n => `заходили за ${days(n)}`],
	inactiveDays: ['Не заходили уже, дней', n => `не заходили ${days(n)}`],
	noFoodDays: ['Не записывали питание, дней', n => `без записей о питании ${days(n)}`],
	noWorkoutDays: ['Не тренировались, дней', n => `без тренировок ${days(n)}`]
} as const satisfies Partial<Record<keyof TConditions, [string, (n: number) => string]>>

const NEEDS = { PROGRAMS: 'Нет программ в каталоге', STUDENTS: 'Нет учеников' }

/** Условия словами: «спортсмены, Premium закончился, не заходили 14 дней» */
export const describe = (conditions: TConditions) => {
	const parts = [
		...(Object.keys(CHOICES) as (keyof typeof CHOICES)[]).map(key => {
			const value = conditions[key]
			const text = value && (CHOICES[key][1] as Record<string, string>)[value]
			if (!text) return null
			return key === 'premium'
				? `Premium: ${text.toLowerCase()}`
				: key === 'language'
					? `язык ${text}`
					: key === 'goal'
						? `цель «${text}»`
						: text.toLowerCase()
		}),
		...(Object.keys(PERIODS) as (keyof typeof PERIODS)[]).map(key => {
			const value = conditions[key]
			return value ? PERIODS[key][1](value) : null
		}),
		conditions.trainerId && 'ученики выбранного тренера',
		conditions.trainerNeeds && NEEDS[conditions.trainerNeeds].toLowerCase()
	].filter(Boolean)
	const text = parts.join(', ') || 'все спортсмены и тренеры'
	return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Пустые поля на сервер не уходят */
const clean = (conditions: TConditions) =>
	Object.fromEntries(Object.entries(conditions).filter(([, value]) => value)) as TConditions

export const ConditionsFields = ({
	value,
	onChange
}: {
	value: TConditions
	onChange: (value: TConditions) => void
}) => {
	const { data: trainers } = useQuery({
		queryKey: ['/trainers', 'for-mailings'],
		queryFn: () =>
			get<TPage<{ id: string; name: string }>>('/trainers', { filter: 'APPROVED', take: 100 })
	})
	const set = (key: keyof TConditions, next: string | number | undefined) => {
		const conditions = { ...value, [key]: next || undefined }
		// Условие только для тренеров у спортсменов не имеет смысла, и наоборот
		if (key === 'role' && next !== 'TRAINER') delete conditions.trainerNeeds
		if (key === 'role' && next === 'TRAINER') delete conditions.trainerId
		onChange(clean(conditions))
	}
	const select = (key: keyof TConditions, label: string, items: [string, string][]) => (
		<Field
			key={key}
			label={label}
		>
			{id => (
				<select
					id={id}
					value={value[key] ?? ''}
					onChange={({ target }) => set(key, target.value)}
					className='input'
				>
					<option value=''>Не важно</option>
					{items.map(([code, text]) => (
						<option
							key={code}
							value={code}
						>
							{text}
						</option>
					))}
				</select>
			)}
		</Field>
	)
	const people = trainers?.items ?? []
	return (
		<div className='grid gap-4 sm:grid-cols-2'>
			{(Object.keys(CHOICES) as (keyof typeof CHOICES)[]).map(key =>
				select(key, CHOICES[key][0], Object.entries(CHOICES[key][1]))
			)}
			{value.role === 'TRAINER'
				? select('trainerNeeds', 'Чего не хватает тренеру', Object.entries(NEEDS))
				: select('trainerId', 'Занимаются у тренера', [
						...people.map(({ id, name }) => [id, name] as [string, string]),
						...((value.trainerId && !people.some(({ id }) => id === value.trainerId)
							? [[value.trainerId, 'Выбранный тренер']]
							: []) as [string, string][])
					])}
			{(Object.keys(PERIODS) as (keyof typeof PERIODS)[]).map(key => (
				<Field
					key={key}
					label={PERIODS[key][0]}
				>
					{id => (
						<NumberInput
							id={id}
							value={value[key] ? String(value[key]) : ''}
							maxLength={3}
							placeholder='Не важно'
							onChange={text => set(key, Math.min(730, Number(text)))}
						/>
					)}
				</Field>
			))}
		</div>
	)
}

export const peopleText = (count: number) =>
	`${number(count)} ${plural(count, 'человек', 'человека', 'человек')}`

/** Сколько людей подходит прямо сейчас */
export const Reach = ({ conditions, isOffer }: { conditions: TConditions; isOffer?: boolean }) => {
	const delayed = useDelayed(JSON.stringify({ conditions, isOffer }))
	const { data, isFetching } = useQuery({
		queryKey: ['/mailings/count', delayed],
		queryFn: () =>
			post<{ people: number; phones: number }>('/mailings/count', JSON.parse(delayed) as object),
		placeholderData: previous => previous
	})
	return (
		<div
			aria-live='polite'
			className={isFetching ? 'opacity-60' : undefined}
		>
			<p className='text-2xl font-extrabold tabular-nums'>{data ? peopleText(data.people) : '…'}</p>
			{isOffer !== undefined && data && (
				<p className='mt-1 text-sm text-ink-soft'>
					На телефон уведомление получат {number(data.phones)}: остальные не разрешили{' '}
					{isOffer ? 'присылать акции' : 'такие уведомления'}. Они прочитают его в приложении, в
					разделе «Уведомления».
				</p>
			)}
		</div>
	)
}

/** Подставить сохранённый список получателей */
export const ListSelect = ({ onPick }: { onPick: (conditions: TConditions) => void }) => {
	const { data } = useQuery({
		queryKey: ['/people-lists'],
		queryFn: () => get<TPeopleList[]>('/people-lists')
	})
	if (!data?.length) return null
	return (
		<select
			aria-label='Взять готовый список'
			value=''
			onChange={({ target }) => {
				const list = data.find(({ id }) => id === target.value)
				if (list) onPick(list.conditions)
			}}
			className='input sm:w-auto'
		>
			<option value=''>Взять готовый список…</option>
			{data.map(({ id, name }) => (
				<option
					key={id}
					value={id}
				>
					{name}
				</option>
			))}
		</select>
	)
}
