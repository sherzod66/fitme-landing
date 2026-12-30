import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { useBlocker } from 'react-router-dom'

import { Missing, type TFullText } from '../forms'
import { usePage } from '../hooks'
import { nameOf, number } from '../texts'
import type { TExercise, TProduct, TText } from '../types'
import { Button, Dialog, Field, Notice, Person, SearchBox, Skeleton } from '../ui'

let lastKey = 0
/** Строкам нужен свой ключ и до того, как их сохранили на сервере */
export const newKey = () => `new-${++lastKey}`

export const replaceAt = <T,>(list: T[], index: number, change: (item: T) => T) =>
	list.map((item, position) => (position === index ? change(item) : item))
export const removeAt = <T,>(list: T[], index: number) =>
	list.filter((_, position) => position !== index)
export const insertAt = <T,>(list: T[], index: number, item: T) => [
	...list.slice(0, index),
	item,
	...list.slice(index)
]
export const swap = <T,>(list: T[], from: number, to: number) => {
	const next = [...list]
	;[next[from], next[to]] = [next[to], next[from]]
	return next
}

export const isFilled = ({ ru, uz }: TFullText) => !!ru.trim() && !!uz.trim()
/** Необязательный текст: либо пуст, либо есть на русском и узбекском */
export const isHalfFilled = ({ ru, uz, en }: TFullText) =>
	!!(ru.trim() || uz.trim() || en.trim()) && !(ru.trim() && uz.trim())

/** Уход со страницы с несохранёнными правками сначала переспрашивает */
export const LeaveGuard = ({ isDirty }: { isDirty: () => boolean }) => {
	const blocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			currentLocation.pathname !== nextLocation.pathname && isDirty()
	)
	useEffect(() => {
		const warn = (event: BeforeUnloadEvent) => {
			if (isDirty()) event.preventDefault()
		}
		window.addEventListener('beforeunload', warn)
		return () => window.removeEventListener('beforeunload', warn)
	}, [isDirty])
	if (blocker.state !== 'blocked') return null
	return (
		<Dialog
			title='Уйти без сохранения?'
			onClose={() => blocker.reset()}
		>
			<p className='mb-4 text-ink-soft'>Всё, что вы изменили на этой странице, пропадёт.</p>
			<div className='flex justify-end gap-2'>
				<Button onClick={() => blocker.reset()}>Остаться</Button>
				<Button
					look='danger'
					onClick={() => blocker.proceed()}
				>
					Уйти
				</Button>
			</div>
		</Dialog>
	)
}

export const Order = ({
	name,
	index,
	count,
	onMove
}: {
	name: string
	index: number
	count: number
	onMove: (to: number) => void
}) => (
	<span className='inline-flex'>
		{[
			{ to: index - 1, text: 'выше', Icon: ArrowUp },
			{ to: index + 1, text: 'ниже', Icon: ArrowDown }
		].map(({ to, text, Icon }) => (
			<button
				key={text}
				type='button'
				aria-label={`${name}: ${text}`}
				disabled={to < 0 || to >= count}
				onClick={() => onMove(to)}
				className='grid h-10 w-9 place-items-center rounded-lg text-ink-soft hover:bg-ground hover:text-ink disabled:opacity-25'
			>
				<Icon size={18} />
			</button>
		))}
	</span>
)

export const Steps = ({
	label,
	names,
	value,
	onChange,
	onAdd,
	add,
	marked
}: {
	label: string
	names: string[]
	value: number
	onChange: (index: number) => void
	/** Нет: больше добавлять нельзя */
	onAdd?: () => void
	add: string
	/** Где что-то не заполнено */
	marked: boolean[]
}) => (
	<div
		role='group'
		aria-label={label}
		className='flex flex-wrap gap-1.5'
	>
		{names.map((name, index) => (
			<button
				key={index}
				type='button'
				aria-pressed={index === value}
				onClick={() => onChange(index)}
				className={
					index === value
						? 'min-h-[40px] rounded-xl bg-ink px-3.5 font-semibold text-white'
						: 'min-h-[40px] rounded-xl bg-white px-3.5 font-semibold hover:bg-line'
				}
			>
				{name}
				{marked[index] && (
					<span
						className='ml-1.5 inline-block h-2 w-2 rounded-full bg-accent align-middle'
						role='img'
						aria-label='не заполнено'
					/>
				)}
			</button>
		))}
		{onAdd && (
			<button
				type='button'
				onClick={onAdd}
				className='inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-dashed border-ink-soft/50 px-3.5 font-semibold text-ink-soft hover:text-ink'
			>
				<Plus size={16} />
				{add}
			</button>
		)}
	</div>
)

export type TAccess = 'PREMIUM' | 'FREE' | 'PRICE'
export const PriceField = ({
	access,
	price,
	options,
	onChange
}: {
	access: TAccess
	price: string
	options: Partial<Record<TAccess, string>>
	onChange: (values: { access?: TAccess; price?: string }) => void
}) => (
	<div className='grid gap-3 sm:grid-cols-2'>
		<Field label='Доступ'>
			{id => (
				<select
					id={id}
					value={access}
					onChange={({ target }) => onChange({ access: target.value as TAccess })}
					className='input'
				>
					{Object.entries(options).map(([value, text]) => (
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
		{access === 'PRICE' && (
			<Field label='Цена, сум'>
				{id => (
					<NumberInput
						id={id}
						value={price}
						maxLength={9}
						onChange={value => onChange({ price: value })}
					/>
				)}
			</Field>
		)}
	</div>
)

/** Число в виде текста: пока его набирают, поле может быть пустым */
export const NumberInput = ({
	value,
	onChange,
	hasFraction,
	...rest
}: {
	value: string
	onChange: (value: string) => void
	hasFraction?: boolean
	id?: string
	maxLength?: number
	placeholder?: string
	className?: string
	'aria-label'?: string
	'aria-invalid'?: boolean
}) => (
	<input
		maxLength={5}
		{...rest}
		inputMode={hasFraction ? 'decimal' : 'numeric'}
		value={value}
		onChange={({ target }) =>
			onChange(
				hasFraction
					? target.value
							.replace(',', '.')
							.replace(/[^\d.]/g, '')
							.replace(/(\..*)\./g, '$1')
					: target.value.replace(/\D/g, '')
			)
		}
		className={`input tabular-nums ${rest.className ?? ''}`}
	/>
)

/** Выбор из базы: упражнение или продукт */
export const Picker = <K extends 'exercises' | 'products'>({
	kind,
	title,
	taken,
	onPick,
	onClose
}: {
	kind: K
	title: string
	/** Уже стоят здесь */
	taken: string[]
	onPick: (item: K extends 'exercises' ? TExercise : TProduct) => void
	onClose: () => void
}) => {
	const [searchTerm, setSearchTerm] = useState('')
	const { data, error } = usePage<TExercise & TProduct>(`/${kind}`, { searchTerm }, 1)
	return (
		<Dialog
			title={title}
			isForm
			onClose={onClose}
		>
			<SearchBox
				value={searchTerm}
				placeholder='Название'
				onChange={setSearchTerm}
			/>
			<div className='mt-3 h-[55vh] overflow-y-auto'>
				{error ? (
					<Notice>{error.message}</Notice>
				) : !data ? (
					<Skeleton />
				) : data.items.length ? (
					<ul>
						{data.items.map(item => {
							const isTaken = taken.includes(item.id)
							return (
								<li
									key={item.id}
									className='border-t border-line first:border-0'
								>
									<button
										type='button'
										disabled={isTaken}
										onClick={() => onPick(item as Parameters<typeof onPick>[0])}
										className='flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-ground disabled:opacity-50'
									>
										<Person
											name={nameOf(item.name)}
											avatar={item.image}
											hint={
												kind === 'products'
													? `${number(item.calories)} ккал на ${item.type === 'PER_PIECE' ? 'штуку' : '100 г'}`
													: item.category && nameOf(item.category.name)
											}
										/>
										{isTaken ? (
											<span className='shrink-0 text-sm text-ink-soft'>уже выбрано</span>
										) : (
											item.missing.length > 0 && <Missing languages={item.missing} />
										)}
									</button>
								</li>
							)
						})}
						{data.count > data.items.length && (
							<li className='px-2 py-4 text-center text-sm text-ink-soft'>
								Показаны первые {data.items.length} из {number(data.count)}. Уточните название.
							</li>
						)}
					</ul>
				) : (
					<p className='py-10 text-center text-ink-soft'>
						Ничего не нашли. Нового в базу добавляют в разделе «Базы».
					</p>
				)}
			</div>
		</Dialog>
	)
}

/** Кнопка сохранения всегда на виду, рядом то, чего не хватает */
export const SaveBar = ({
	problem,
	isBusy,
	children
}: {
	problem: string | null
	isBusy: boolean
	children?: ReactNode
}) => (
	<div className='sticky bottom-3 z-[5] mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink p-3 text-white shadow-lg max-md:bottom-20'>
		<p
			role='status'
			className='min-w-0 flex-1 basis-60 px-1 text-[15px]'
		>
			{problem ?? children}
		</p>
		<Button
			type='submit'
			look='main'
			disabled={!!problem}
			isBusy={isBusy}
		>
			Сохранить
		</Button>
	</div>
)

export type TNamed = { id: string; name: TText }
