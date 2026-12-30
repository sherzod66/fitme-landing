import { Copy, Plus, Trash2 } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { put } from '../api'
import {
	LeaveGuard,
	NumberInput,
	Order,
	SaveBar,
	newKey,
	removeAt,
	replaceAt,
	swap
} from '../builder/shared'
import { type TFullText, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { date, days as daysText, nameOf, number, plural } from '../texts'
import type { TMarathonFull, TTaskOfDay } from '../types'
import { Button, Card, Dialog, Field, Notice, PageHead, Skeleton } from '../ui'

import { Failed, TASKS, points as pointsText, useMarathon } from './shared'

const KINDS = Object.keys(TASKS) as TTaskOfDay[]
const MAX_PER_DAY = 8
type TItem = {
	key: string
	kind: TTaskOfDay
	text: TFullText
	link: string
	target: string
	points: string
}
/** Задания по номеру дня */
type TDays = Record<number, TItem[]>

const daysOf = ({ tasks }: TMarathonFull) => {
	const result: TDays = {}
	for (const { id, day, kind, text, link, target, points } of tasks)
		(result[day] ??= []).push({
			key: id,
			kind,
			text: fullText(text),
			link: link ?? '',
			target: target ? String(target) : '',
			points: String(points)
		})
	return result
}
const isLink = (link: string) => !link || /^https:\/\/\S+\.\S+/.test(link)
const isReady = ({ kind, text, link, target, points }: TItem) =>
	isLink(link) &&
	Number(points) <= 100 &&
	(kind !== 'CHECK' || Object.values(text).some(value => !!value.trim())) &&
	(!TASKS[kind].target || Number(target) > 0) &&
	(kind !== 'FOOD_PHOTO' || Number(target) <= 8)

export const MarathonTasks = () => {
	const { data, error } = useMarathon()
	if (error) return <Failed text={error.message} />
	if (!data) return <Skeleton />
	return (
		<Editor
			key={data.id}
			marathon={data}
		/>
	)
}

const Editor = ({ marathon }: { marathon: TMarathonFull }) => {
	const { id, days: total, phase, startsAt } = marathon
	const canEdit = useCanEdit('marathons')
	const navigate = useNavigate()
	const isOver = phase === 'FINISHED' || phase === 'CANCELED'
	/** Дни, которые уже начались, закрыты */
	const first =
		phase === 'DRAFT' || phase === 'WAITING' ? 1 : Math.min(total, Math.max(0, marathon.day) + 1)
	const [list, setList] = useState(() => daysOf(marathon))
	const [day, setDay] = useState(first)
	const [isCopy, setIsCopy] = useState(false)
	const isDirty = useRef(false)
	const items = useMemo(() => list[day] ?? [], [list, day])
	const isLocked = phase !== 'DRAFT' && phase !== 'WAITING' && day < Math.max(0, marathon.day) + 1
	const change = (next: TDays) => {
		isDirty.current = true
		setList(next)
	}
	const set = (next: TItem[]) => change({ ...list, [day]: next })
	const save = useAction(
		() =>
			put(`/marathons/${id}/tasks`, {
				tasks: Array.from({ length: total }, (_, index) => index + 1).flatMap(number =>
					(list[number] ?? []).map(({ kind, text, link, target, points }) => ({
						day: number,
						kind,
						text,
						link: link || null,
						target: TASKS[kind].target ? Number(target) : null,
						points: Number(points)
					}))
				)
			}),
		'Задания сохранены',
		() => {
			isDirty.current = false
			navigate(`/marathons/${id}`)
		}
	)
	if (!canEdit || isOver)
		return (
			<Navigate
				to={`/marathons/${id}`}
				replace
			/>
		)
	const wrong = Array.from({ length: total }, (_, index) => index + 1).filter(
		number => !(list[number] ?? []).every(isReady)
	)
	const count = Object.entries(list).reduce(
		(sum, [number, tasks]) => sum + (Number(number) <= total ? tasks.length : 0),
		0
	)
	const sum = items.reduce((all, { points }) => all + Number(points), 0)
	return (
		<>
			<LeaveGuard isDirty={() => isDirty.current} />
			<PageHead
				title='Задания по дням'
				hint={`«${nameOf(marathon.name)}», ${daysText(total)}. Участник видит задания сегодняшнего и завтрашнего дня.`}
				back={{ to: `/marathons/${id}`, text: 'К марафону' }}
			/>
			<form
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<div className='grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]'>
					<Card title='Дни'>
						<div
							role='group'
							aria-label='Дни марафона'
							className='grid grid-cols-7 gap-1.5 lg:grid-cols-5'
						>
							{Array.from({ length: total }, (_, index) => index + 1).map(number => {
								const tasks = list[number] ?? []
								return (
									<button
										key={number}
										type='button'
										aria-pressed={number === day}
										aria-label={`День ${number}: ${tasks.length} ${plural(tasks.length, 'задание', 'задания', 'заданий')}`}
										onClick={() => setDay(number)}
										className={`relative grid min-h-[44px] place-items-center rounded-lg text-sm font-semibold tabular-nums ${
											number === day
												? 'bg-ink text-white'
												: tasks.length
													? 'bg-[#DDF7E5] hover:bg-[#C9F0D5]'
													: 'bg-ground text-ink-soft hover:bg-line'
										}`}
									>
										{number}
										{wrong.includes(number) && (
											<span className='absolute right-1 top-1 h-2 w-2 rounded-full bg-accent' />
										)}
									</button>
								)
							})}
						</div>
						<p className='mt-3 text-sm text-ink-soft'>
							Зелёные дни с заданиями. В пустые дни участники отдыхают, пропуском это не считается.
						</p>
					</Card>
					<Card
						title={`День ${day}, ${date(new Date(Date.parse(startsAt) + (day - 1) * 86_400_000).toISOString())}`}
						action={
							items.length > 0 && (
								<Button onClick={() => setIsCopy(true)}>
									<Copy size={18} />
									Повторить в другие дни
								</Button>
							)
						}
					>
						{isLocked && (
							<div className='mb-4'>
								<Notice>Этот день уже начался, задания менять нельзя.</Notice>
							</div>
						)}
						<fieldset
							disabled={isLocked}
							className='min-w-0'
						>
							{items.length ? (
								<ul className='grid gap-6'>
									{items.map((item, index) => (
										<li
											key={item.key}
											className='border-t border-line pt-5 first:border-0 first:pt-0'
										>
											<TaskFields
												item={item}
												index={index}
												count={items.length}
												onMove={to => set(swap(items, index, to))}
												onRemove={() => set(removeAt(items, index))}
												onChange={values =>
													set(replaceAt(items, index, old => ({ ...old, ...values })))
												}
											/>
										</li>
									))}
								</ul>
							) : (
								<p className='py-6 text-center text-ink-soft'>В этот день заданий нет.</p>
							)}
							<div className='mt-5 flex flex-wrap items-center justify-between gap-3'>
								{items.length < MAX_PER_DAY && (
									<Button
										onClick={() =>
											set([
												...items,
												{
													key: newKey(),
													kind: 'CHECK',
													text: fullText(),
													link: '',
													target: '',
													points: '5'
												}
											])
										}
									>
										<Plus size={18} />
										Добавить задание
									</Button>
								)}
								{items.length > 0 && (
									<span className='text-ink-soft'>За день можно получить {pointsText(sum)}</span>
								)}
							</div>
						</fieldset>
					</Card>
				</div>
				<SaveBar
					problem={
						wrong.length
							? `Проверьте ${wrong.length === 1 ? 'день' : 'дни'} ${wrong.slice(0, 5).join(', ')}${wrong.length > 5 ? ' и другие' : ''}: там заполнено не всё.`
							: null
					}
					isBusy={save.isPending}
				>
					{number(count)} {plural(count, 'задание', 'задания', 'заданий')} за весь марафон.
				</SaveBar>
			</form>
			{isCopy && (
				<CopyDialog
					day={day}
					first={phase === 'DRAFT' || phase === 'WAITING' ? 1 : first}
					total={total}
					onClose={() => setIsCopy(false)}
					onSubmit={numbers => {
						const next = { ...list }
						for (const number of numbers)
							next[number] = items.map(item => ({ ...item, key: newKey() }))
						change(next)
						setIsCopy(false)
					}}
				/>
			)}
		</>
	)
}

const TaskFields = ({
	item,
	index,
	count,
	onMove,
	onRemove,
	onChange
}: {
	item: TItem
	index: number
	count: number
	onMove: (to: number) => void
	onRemove: () => void
	onChange: (values: Partial<TItem>) => void
}) => {
	const { name, hint, target } = TASKS[item.kind]
	return (
		<div className='grid gap-3'>
			<div className='grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_130px_100px_auto]'>
				<Field label={`Задание ${index + 1}`}>
					{id => (
						<select
							id={id}
							value={item.kind}
							onChange={({ target: { value } }) =>
								onChange({
									kind: value as TTaskOfDay,
									target: value === 'FOOD_PHOTO' ? '3' : value === 'STEPS' ? '8000' : ''
								})
							}
							className='input'
						>
							{KINDS.map(kind => (
								<option
									key={kind}
									value={kind}
								>
									{TASKS[kind].name}
								</option>
							))}
						</select>
					)}
				</Field>
				{target ? (
					<Field label={target}>
						{id => (
							<NumberInput
								id={id}
								value={item.target}
								onChange={value => onChange({ target: value })}
							/>
						)}
					</Field>
				) : (
					<span className='max-sm:hidden' />
				)}
				<Field label='Баллы'>
					{id => (
						<NumberInput
							id={id}
							maxLength={3}
							value={item.points}
							onChange={points => onChange({ points })}
						/>
					)}
				</Field>
				<span className='inline-flex items-center'>
					<Order
						name={name}
						index={index}
						count={count}
						onMove={onMove}
					/>
					<button
						type='button'
						aria-label={`Убрать задание ${index + 1}`}
						onClick={onRemove}
						className='grid h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-ground hover:text-accent'
					>
						<Trash2 size={18} />
					</button>
				</span>
			</div>
			<p className='text-sm text-ink-soft'>{hint}</p>
			<TextField
				label={item.kind === 'CHECK' ? 'Что сделать' : 'Пояснение, если нужно'}
				value={item.text}
				rows={2}
				maxLength={500}
				onChange={text => onChange({ text })}
			/>
			<Field
				label='Ссылка, если нужна'
				hint='Например, на эфир или видео. Начинается с https://'
			>
				{id => (
					<input
						id={id}
						type='url'
						maxLength={500}
						placeholder='https://'
						value={item.link}
						onChange={({ target: { value } }) => onChange({ link: value.trim() })}
						className='input'
					/>
				)}
			</Field>
		</div>
	)
}

const STEPS = {
	1: 'в каждый день',
	2: 'через день',
	3: 'в каждый третий день',
	7: 'раз в неделю'
}
const CopyDialog = ({
	day,
	first,
	total,
	onSubmit,
	onClose
}: {
	day: number
	first: number
	total: number
	onSubmit: (days: number[]) => void
	onClose: () => void
}) => {
	const [from, setFrom] = useState(String(Math.min(total, Math.max(first, day + 1))))
	const [to, setTo] = useState(String(total))
	const [step, setStep] = useState(1)
	const start = Number(from)
	const end = Number(to)
	const numbers =
		start >= first && end <= total && start <= end
			? Array.from({ length: end - start + 1 }, (_, index) => start + index).filter(
					number => (number - start) % step === 0 && number !== day
				)
			: []
	return (
		<Dialog
			title={`Повторить задания дня ${day}`}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (numbers.length) onSubmit(numbers)
				}}
			>
				<div className='grid grid-cols-2 gap-3'>
					<Field label='С дня'>
						{id => (
							<NumberInput
								id={id}
								maxLength={3}
								value={from}
								onChange={setFrom}
							/>
						)}
					</Field>
					<Field label='По день'>
						{id => (
							<NumberInput
								id={id}
								maxLength={3}
								value={to}
								onChange={setTo}
							/>
						)}
					</Field>
				</div>
				<Field label='Как часто'>
					{id => (
						<select
							id={id}
							value={step}
							onChange={({ target }) => setStep(Number(target.value))}
							className='input'
						>
							{Object.entries(STEPS).map(([value, text]) => (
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
				<p className='text-ink-soft'>
					{numbers.length
						? `Заполним ${daysText(numbers.length)}. То, что в них уже было, заменится.`
						: `Укажите дни от ${first} до ${total}.`}
				</p>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!numbers.length}
					>
						Повторить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
