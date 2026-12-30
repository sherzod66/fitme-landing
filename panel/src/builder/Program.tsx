import { Copy, Plus, X } from 'lucide-react'
import { useState } from 'react'

import { PhotoField, type TFullText, TextField, fullText } from '../forms'
import { LEVEL_NAMES, nameOf, number, plural } from '../texts'
import type { TProgramContent } from '../types'
import { Badge, Button, Card, Field } from '../ui'

import {
	NumberInput,
	Order,
	Picker,
	PriceField,
	SaveBar,
	Steps,
	type TAccess,
	type TNamed,
	insertAt,
	isFilled,
	isHalfFilled,
	newKey,
	removeAt,
	replaceAt,
	swap
} from './shared'

type TExerciseRow = {
	key: string
	id?: string
	approach: string
	repetitions: string
	notes: string
	/** Первое стоит в программе, остальные человек может выбрать вместо него */
	options: TNamed[]
}
type TWorkout = {
	key: string
	id?: string
	title: TFullText
	notes: string
	exercises: TExerciseRow[]
}
type TForm = {
	title: TFullText
	description: TFullText
	details: TFullText
	rules: TFullText
	video: TFullText
	banner: string
	gender: 'MALE' | 'FEMALE'
	level: 'NEWBIE' | 'EXPERIENCED' | 'ADVANCED'
	access: TAccess
	price: string
	weeks: { key: string; workouts: TWorkout[] }[]
}

const LIMIT = { weeks: 12, workouts: 7, exercises: 15, options: 5, sets: 20 }

const newWorkout = (): TWorkout => ({ key: newKey(), title: fullText(), notes: '', exercises: [] })
/** Копия — это новые тренировки: результаты людей остаются у прежних */
const copyWorkout = (workout: TWorkout): TWorkout => ({
	...workout,
	key: newKey(),
	id: undefined,
	exercises: workout.exercises.map(exercise => ({ ...exercise, key: newKey(), id: undefined }))
})

export const toProgramForm = (plan?: TProgramContent): TForm => ({
	title: fullText(plan?.title),
	description: fullText(plan?.description),
	details: fullText(plan?.details),
	rules: fullText(plan?.rules),
	video: fullText(plan?.video),
	banner: plan?.banner ?? '',
	gender: plan?.gender ?? 'MALE',
	level: plan?.level ?? 'NEWBIE',
	access: plan?.isFree ? 'FREE' : plan?.price ? 'PRICE' : 'PREMIUM',
	price: plan?.price ? String(plan.price) : '',
	weeks: Array.from({ length: Math.max(1, plan?.weeks ?? 1) }, (_, index) => ({
		key: newKey(),
		workouts: plan
			? plan.workouts
					.filter(({ weekIndex }) => weekIndex === index + 1)
					.map(({ id, title, notes, exercises }) => ({
						key: id,
						id,
						title: fullText(title),
						notes: notes ?? '',
						exercises: exercises.map(exercise => ({
							key: exercise.id,
							id: exercise.id,
							approach: String(exercise.approach),
							repetitions: exercise.repetitions,
							notes: exercise.notes ?? '',
							options: [...exercise.alternatives]
								.sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
								.map(({ alternativeId, alternative }) => ({
									id: alternativeId,
									name: alternative.name
								}))
						}))
					}))
			: [newWorkout()]
	}))
})

const toBody = ({ weeks, access, price, ...form }: TForm) => ({
	...form,
	isPublic: false,
	isFree: access === 'FREE',
	price: access === 'PRICE' ? Number(price) : 0,
	weeks: weeks.length,
	workouts: weeks.flatMap(({ workouts }, index) =>
		workouts.map(({ id, title, notes, exercises }) => ({
			id,
			title,
			notes,
			weekIndex: index + 1,
			exercises: exercises.map(({ id, approach, repetitions, notes, options }) => ({
				id,
				approach: Number(approach),
				repetitions,
				notes,
				alternatives: options.map((option, position) => ({
					alternativeId: option.id,
					isDefault: position === 0
				}))
			}))
		}))
	)
})

const isRowReady = ({ approach, repetitions, options }: TExerciseRow) =>
	Number(approach) > 0 &&
	Number(approach) <= LIMIT.sets &&
	!!repetitions.trim() &&
	options.length > 0
const isWorkoutReady = ({ title, exercises }: TWorkout) =>
	isFilled(title) && exercises.length > 0 && exercises.every(isRowReady)
const isWeekReady = ({ workouts }: TForm['weeks'][0]) =>
	workouts.length > 0 && workouts.every(isWorkoutReady)

const problemOf = (form: TForm) => {
	if (!isFilled(form.title)) return 'Заполните название на русском и узбекском.'
	const half = (
		[
			['Описание', form.description],
			['Подробности', form.details],
			['Правила', form.rules]
		] as [string, TFullText][]
	).find(([, text]) => isHalfFilled(text))
	if (half) return `«${half[0]}» нужно на русском и узбекском.`
	if (form.access === 'PRICE' && !Number(form.price)) return 'Укажите цену.'
	const week = form.weeks.findIndex(item => !isWeekReady(item))
	if (week < 0) return null
	const { workouts } = form.weeks[week]
	if (!workouts.length) return `Неделя ${week + 1}: добавьте тренировку или удалите неделю.`
	const index = workouts.findIndex(item => !isWorkoutReady(item))
	const place = `Неделя ${week + 1}, тренировка ${index + 1}`
	const workout = workouts[index]
	if (!isFilled(workout.title)) return `${place}: заполните название на русском и узбекском.`
	if (!workout.exercises.length) return `${place}: добавьте упражнения.`
	return `${place}: проверьте подходы (от 1 до ${LIMIT.sets}) и повторения.`
}

export const ProgramForm = ({
	plan,
	isBusy,
	onChange,
	onSave
}: {
	plan?: TProgramContent
	isBusy: boolean
	onChange: () => void
	onSave: (body: unknown) => void
}) => {
	const [form, setForm] = useState(() => toProgramForm(plan))
	const [week, setWeek] = useState(0)
	const change = (values: Partial<TForm>) => {
		setForm(previous => ({ ...previous, ...values }))
		onChange()
	}
	const { weeks } = form
	const { workouts } = weeks[week]
	const setWorkouts = (next: TWorkout[]) =>
		change({ weeks: replaceAt(weeks, week, item => ({ ...item, workouts: next })) })
	const field = (key: 'title' | 'description' | 'details' | 'rules') => ({
		value: form[key],
		onChange: (value: TFullText) => change({ [key]: value })
	})
	const problem = problemOf(form)
	const total = weeks.reduce((sum, item) => sum + item.workouts.length, 0)

	return (
		<form
			onSubmit={event => {
				event.preventDefault()
				if (!problem) onSave(toBody(form))
			}}
		>
			<div className='grid gap-4'>
				<Card title='О программе'>
					<div className='grid gap-5'>
						<TextField
							label='Название'
							maxLength={200}
							{...field('title')}
						/>
						<TextField
							label='Описание'
							hint='Коротко: кому подходит и какой даёт результат.'
							rows={3}
							{...field('description')}
						/>
						<div className='grid gap-3 sm:grid-cols-2'>
							<Field label='Для кого'>
								{id => (
									<select
										id={id}
										value={form.gender}
										onChange={({ target }) => change({ gender: target.value as TForm['gender'] })}
										className='input'
									>
										<option value='MALE'>Для мужчин</option>
										<option value='FEMALE'>Для женщин</option>
									</select>
								)}
							</Field>
							<Field label='Уровень'>
								{id => (
									<select
										id={id}
										value={form.level}
										onChange={({ target }) => change({ level: target.value as TForm['level'] })}
										className='input'
									>
										{Object.entries(LEVEL_NAMES).map(([value, text]) => (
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
						</div>
						<PriceField
							access={form.access}
							price={form.price}
							options={{
								PREMIUM: 'Только с Premium',
								FREE: 'Бесплатно всем',
								...(plan?.price ? { PRICE: 'Продаётся отдельно' } : {})
							}}
							onChange={change}
						/>
						<PhotoField
							label='Обложка'
							value={form.banner}
							onChange={banner => change({ banner })}
						/>
						<details>
							<summary className='cursor-pointer font-semibold'>
								Подробности и правила занятий
							</summary>
							<div className='mt-4 grid gap-5'>
								<TextField
									label='Подробности'
									rows={5}
									{...field('details')}
								/>
								<TextField
									label='Правила'
									rows={5}
									{...field('rules')}
								/>
							</div>
						</details>
					</div>
				</Card>

				<div className='flex flex-wrap items-center justify-between gap-3'>
					<Steps
						label='Недели'
						names={weeks.map((_, index) => `Неделя ${index + 1}`)}
						value={week}
						marked={weeks.map(item => !isWeekReady(item))}
						onChange={setWeek}
						add='Неделя'
						onAdd={
							weeks.length < LIMIT.weeks
								? () => {
										change({ weeks: [...weeks, { key: newKey(), workouts: [newWorkout()] }] })
										setWeek(weeks.length)
									}
								: undefined
						}
					/>
					<div className='flex flex-wrap gap-2'>
						{weeks.length < LIMIT.weeks && (
							<Button
								onClick={() => {
									const copy = { key: newKey(), workouts: workouts.map(copyWorkout) }
									change({ weeks: insertAt(weeks, week + 1, copy) })
									setWeek(week + 1)
								}}
							>
								<Copy size={16} />
								Повторить неделю
							</Button>
						)}
						{weeks.length > 1 && (
							<Button
								look='danger'
								onClick={() => {
									change({ weeks: removeAt(weeks, week) })
									setWeek(Math.max(0, week - 1))
								}}
							>
								Удалить неделю
							</Button>
						)}
					</div>
				</div>

				{workouts.map((workout, index) => (
					<Workout
						key={workout.key}
						workout={workout}
						index={index}
						count={workouts.length}
						onChange={next => setWorkouts(replaceAt(workouts, index, () => next))}
						onMove={to => setWorkouts(swap(workouts, index, to))}
						onRemove={() => setWorkouts(removeAt(workouts, index))}
						onCopy={
							workouts.length < LIMIT.workouts
								? () => setWorkouts(insertAt(workouts, index + 1, copyWorkout(workout)))
								: undefined
						}
					/>
				))}
				{workouts.length < LIMIT.workouts && (
					<div>
						<Button onClick={() => setWorkouts([...workouts, newWorkout()])}>
							<Plus size={18} />
							Добавить тренировку
						</Button>
					</div>
				)}
			</div>
			<SaveBar
				problem={problem}
				isBusy={isBusy}
			>
				{weeks.length} {plural(weeks.length, 'неделя', 'недели', 'недель')}, {number(total)}{' '}
				{plural(total, 'тренировка', 'тренировки', 'тренировок')}
			</SaveBar>
		</form>
	)
}

const Workout = ({
	workout,
	index,
	count,
	onChange,
	onMove,
	onRemove,
	onCopy
}: {
	workout: TWorkout
	index: number
	count: number
	onChange: (workout: TWorkout) => void
	onMove: (to: number) => void
	onRemove: () => void
	onCopy?: () => void
}) => {
	const { exercises } = workout
	/** Номер упражнения, для которого выбирают замену. −1: новое упражнение */
	const [picking, setPicking] = useState<number | null>(null)
	const set = (next: TExerciseRow[]) => onChange({ ...workout, exercises: next })
	return (
		<Card
			title={`Тренировка ${index + 1}`}
			action={
				<span className='flex flex-wrap items-center gap-2'>
					<Order
						name={`Тренировка ${index + 1}`}
						index={index}
						count={count}
						onMove={onMove}
					/>
					{onCopy && <Button onClick={onCopy}>Копировать</Button>}
					<Button
						look='danger'
						onClick={onRemove}
					>
						Удалить
					</Button>
				</span>
			}
		>
			<TextField
				label='Название'
				hint='Например, «Грудь и плечи».'
				maxLength={200}
				value={workout.title}
				onChange={title => onChange({ ...workout, title })}
			/>
			<ol className='mt-4'>
				{exercises.map((exercise, position) => (
					<Row
						key={exercise.key}
						exercise={exercise}
						index={position}
						count={exercises.length}
						onChange={next => set(replaceAt(exercises, position, () => next))}
						onMove={to => set(swap(exercises, position, to))}
						onRemove={() => set(removeAt(exercises, position))}
						onPick={() => setPicking(position)}
					/>
				))}
			</ol>
			{exercises.length < LIMIT.exercises && (
				<Button
					className='mt-3'
					onClick={() => setPicking(-1)}
				>
					<Plus size={18} />
					Добавить упражнение
				</Button>
			)}
			{picking !== null && (
				<Picker
					kind='exercises'
					title={picking < 0 ? 'Добавить упражнение' : 'Упражнение на замену'}
					taken={
						picking < 0
							? exercises.map(({ options }) => options[0]?.id ?? '')
							: exercises[picking].options.map(({ id }) => id)
					}
					onClose={() => setPicking(null)}
					onPick={({ id, name }) => {
						set(
							picking < 0
								? [
										...exercises,
										{
											key: newKey(),
											approach: '3',
											repetitions: '8-12',
											notes: '',
											options: [{ id, name }]
										}
									]
								: replaceAt(exercises, picking, item => ({
										...item,
										options: [...item.options, { id, name }]
									}))
						)
						setPicking(null)
					}}
				/>
			)}
		</Card>
	)
}

const Row = ({
	exercise,
	index,
	count,
	onChange,
	onMove,
	onRemove,
	onPick
}: {
	exercise: TExerciseRow
	index: number
	count: number
	onChange: (exercise: TExerciseRow) => void
	onMove: (to: number) => void
	onRemove: () => void
	onPick: () => void
}) => {
	const { options, approach, repetitions, notes } = exercise
	const [main, ...others] = options
	const name = main ? nameOf(main.name) : 'Упражнение удалено из базы'
	return (
		<li className='grid gap-2 border-t border-line py-3'>
			<div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
				<span className='min-w-0 flex-1 basis-48 break-words font-semibold'>
					{index + 1}. {name}
				</span>
				<label className='flex items-center gap-2 text-sm text-ink-soft'>
					Подходы
					<NumberInput
						aria-label={`${name}: подходы`}
						aria-invalid={!(Number(approach) > 0 && Number(approach) <= LIMIT.sets)}
						value={approach}
						maxLength={2}
						className='!w-16 text-center'
						onChange={value => onChange({ ...exercise, approach: value })}
					/>
				</label>
				<label className='flex items-center gap-2 text-sm text-ink-soft'>
					Повторения
					<input
						aria-label={`${name}: повторения`}
						aria-invalid={!repetitions.trim()}
						value={repetitions}
						maxLength={30}
						onChange={({ target }) => onChange({ ...exercise, repetitions: target.value })}
						className='input !w-24 text-center'
					/>
				</label>
				<Order
					name={name}
					index={index}
					count={count}
					onMove={onMove}
				/>
				<button
					type='button'
					aria-label={`Убрать «${name}»`}
					onClick={onRemove}
					className='grid h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-ground hover:text-accent-deep'
				>
					<X size={18} />
				</button>
			</div>
			<div className='flex flex-wrap items-center gap-2 text-sm'>
				<span className='text-ink-soft'>Можно заменить на:</span>
				{others.map(option => (
					<span
						key={option.id}
						className='inline-flex items-center'
					>
						<Badge tone='grey'>{nameOf(option.name)}</Badge>
						<button
							type='button'
							aria-label={`Убрать замену «${nameOf(option.name)}»`}
							onClick={() =>
								onChange({ ...exercise, options: options.filter(({ id }) => id !== option.id) })
							}
							className='grid h-8 w-7 place-items-center text-ink-soft hover:text-accent-deep'
						>
							<X size={14} />
						</button>
					</span>
				))}
				{options.length < LIMIT.options && (
					<button
						type='button'
						onClick={onPick}
						className='min-h-[32px] font-semibold text-accent-deep hover:underline'
					>
						{others.length ? 'ещё одно' : 'выбрать упражнение'}
					</button>
				)}
			</div>
			<input
				aria-label={`${name}: совет`}
				placeholder='Совет к упражнению, если нужен'
				value={notes}
				maxLength={1000}
				onChange={({ target }) => onChange({ ...exercise, notes: target.value })}
				className='input'
			/>
		</li>
	)
}
