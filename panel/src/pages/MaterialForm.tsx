import { useState } from 'react'

import { post, put } from '../api'
import { Check, PhotoField, type TFullText, TextField, fullText, isNamed } from '../forms'
import { useAction } from '../hooks'
import type { TCategory, TCategoryType, TExercise, TGuide, TProduct } from '../types'
import { Button, Dialog, Field } from '../ui'

import { CategoryOptions } from './Bases'

export type TKind = 'exercises' | 'products' | 'guides' | 'categories'
type TExtra<T> = Partial<Omit<T, 'id' | 'name' | 'type' | 'video'>>
export type TItem = Pick<TCategory, 'id' | 'name'> &
	TExtra<TExercise> &
	TExtra<TProduct> &
	TExtra<TGuide> &
	TExtra<TCategory> & { type?: string; video?: TExercise['video'] | TGuide['video'] }

const TITLES: Record<TKind, [string, string]> = {
	exercises: ['Новое упражнение', 'Упражнение'],
	products: ['Новый продукт', 'Продукт'],
	guides: ['Новая статья', 'Статья'],
	categories: ['Новая категория', 'Категория']
}
const NUTRIENTS = {
	calories: 'Калории, ккал',
	protein: 'Белки, г',
	oil: 'Жиры, г',
	carb: 'Углеводы, г'
}
type TNumber = keyof typeof NUTRIENTS | 'fiber' | 'pieceWeight'

/** «1,5» и «1.5» означают одно и то же. Пустое поле — это «не указано», а не ноль */
const toNumber = (value: string) => (value.trim() ? Number(value.replace(',', '.')) : null)

const firstState = (item: TItem | null, parentId?: string) => ({
	name: fullText(item?.name),
	description: fullText(item?.description),
	muscles: fullText(item?.muscles),
	extraMuscles: fullText(item?.extraMuscles),
	equipment: fullText(item?.equipment),
	tips: fullText(item?.tips),
	videos: fullText(typeof item?.video === 'object' ? item.video : null),
	video: typeof item?.video === 'string' ? item.video : '',
	image: item?.image ?? '',
	startImage: item?.startImage ?? '',
	endImage: item?.endImage ?? '',
	categoryId: item?.categoryId ?? '',
	isPremium: item?.isPremium ?? false,
	order: String(item?.order ?? 0),
	parentId: item?.parentId ?? parentId ?? '',
	type: item?.type === 'PER_PIECE' ? 'PER_PIECE' : 'PER_100G',
	calories: String(item?.calories ?? ''),
	protein: String(item?.protein ?? ''),
	oil: String(item?.oil ?? ''),
	carb: String(item?.carb ?? ''),
	fiber: String(item?.fiber ?? ''),
	pieceWeight: String(item?.pieceWeight ?? '')
})
type TForm = ReturnType<typeof firstState>
type TTextKey =
	'name' | 'description' | 'muscles' | 'extraMuscles' | 'equipment' | 'tips' | 'videos'

const bodyOf = (kind: TKind, form: TForm, type: TCategoryType) => {
	const { name, description, image, categoryId } = form
	switch (kind) {
		case 'exercises': {
			const { video, muscles, extraMuscles, equipment, tips } = form
			return {
				name,
				description,
				image,
				startImage: form.startImage,
				endImage: form.endImage,
				categoryId,
				video: video.trim(),
				muscles,
				extraMuscles,
				equipment,
				tips
			}
		}
		case 'products':
			return {
				name,
				image,
				categoryId,
				type: form.type,
				...Object.fromEntries(
					[...Object.keys(NUTRIENTS), 'fiber', 'pieceWeight'].map(key => [
						key,
						toNumber(form[key as TNumber])
					])
				),
				// Вес штуки нужен только продукту, который считают штуками
				...(form.type === 'PER_100G' && { pieceWeight: null })
			}
		case 'guides':
			return { name, description, image, categoryId, video: form.videos, isPremium: form.isPremium }
		case 'categories':
			return { name, type, order: Number(form.order) || 0, parentId: form.parentId || null }
	}
}

export const MaterialForm = ({
	kind,
	type,
	categories,
	item,
	parentId,
	onClose
}: {
	kind: TKind
	type: TCategoryType
	categories: TCategory[]
	item: TItem | null
	parentId?: string
	onClose: () => void
}) => {
	const [form, setForm] = useState(() => firstState(item, parentId))
	const set = (values: Partial<TForm>) => setForm(previous => ({ ...previous, ...values }))
	const save = useAction(
		() => {
			const body = bodyOf(kind, form, type)
			return item ? put(`/${kind}/${item.id}`, body) : post(`/${kind}`, body)
		},
		item ? 'Сохранено' : 'Добавлено',
		onClose
	)
	const text = (key: TTextKey) => ({
		value: form[key],
		onChange: (value: TFullText) => set({ [key]: value })
	})
	const numberField = (key: TNumber, label: string, hint?: string) => (
		<Field
			key={key}
			label={label}
			hint={hint}
		>
			{id => (
				<input
					id={id}
					inputMode='decimal'
					value={form[key]}
					onChange={({ target }) => {
						if (/^\d*[.,]?\d*$/.test(target.value)) set({ [key]: target.value })
					}}
					className='input'
				/>
			)}
		</Field>
	)
	const isReady =
		isNamed(form.name) &&
		(kind === 'categories' || !!form.categoryId) &&
		(kind !== 'products' ||
			(Object.keys(NUTRIENTS) as TNumber[]).every(key => form[key].trim() !== ''))

	return (
		<Dialog
			title={TITLES[kind][item ? 1 : 0]}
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
					hint='Русское и узбекское нужны сразу. Без английского человек увидит русское.'
					isRequired
					maxLength={200}
					{...text('name')}
				/>
				{kind !== 'categories' && (
					<Field label='Категория'>
						{id => (
							<select
								id={id}
								required
								value={form.categoryId}
								onChange={({ target }) => set({ categoryId: target.value })}
								className='input md:max-w-sm'
							>
								<option
									value=''
									disabled
								>
									Выберите категорию
								</option>
								<CategoryOptions categories={categories} />
							</select>
						)}
					</Field>
				)}
				{kind === 'products' && (
					<>
						<Field label='Калории и БЖУ указаны'>
							{id => (
								<select
									id={id}
									value={form.type}
									onChange={({ target }) => set({ type: target.value as TForm['type'] })}
									className='input md:max-w-sm'
								>
									<option value='PER_100G'>на 100 г</option>
									<option value='PER_PIECE'>на одну штуку</option>
								</select>
							)}
						</Field>
						<div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
							{Object.entries(NUTRIENTS).map(([key, label]) => numberField(key as TNumber, label))}
							{numberField('fiber', 'Клетчатка, г', 'Оставьте пустым, если не знаете.')}
							{form.type === 'PER_PIECE' &&
								numberField('pieceWeight', 'Вес штуки, г', 'Оставьте пустым, если не знаете.')}
						</div>
					</>
				)}
				{(kind === 'exercises' || kind === 'guides') && (
					<TextField
						label={kind === 'exercises' ? 'Как выполнять' : 'Текст статьи'}
						rows={kind === 'exercises' ? 6 : 12}
						{...text('description')}
					/>
				)}
				{kind === 'exercises' && (
					<>
						<TextField
							label='Основные мышцы'
							maxLength={500}
							{...text('muscles')}
						/>
						<TextField
							label='Дополнительные мышцы'
							maxLength={500}
							{...text('extraMuscles')}
						/>
						<TextField
							label='Что понадобится'
							hint='Например: штанга, скамья.'
							maxLength={500}
							{...text('equipment')}
						/>
						<TextField
							label='Советы'
							rows={4}
							{...text('tips')}
						/>
						<Field
							label='Ссылка на видео'
							hint='Оставьте пустым, если видео ещё нет.'
						>
							{id => (
								<input
									id={id}
									type='url'
									value={form.video}
									onChange={({ target }) => set({ video: target.value })}
									className='input'
								/>
							)}
						</Field>
					</>
				)}
				{kind === 'guides' && (
					<>
						<TextField
							label='Ссылка на видео'
							hint='Необязательно. На каждом языке может быть своё видео.'
							isUrl
							{...text('videos')}
						/>
						<Check
							value={form.isPremium}
							onChange={isPremium => set({ isPremium })}
						>
							Открывать только с Premium
						</Check>
					</>
				)}
				{kind === 'categories' ? (
					<div className='grid gap-3 md:grid-cols-2'>
						<Field label='Где находится'>
							{id => (
								<select
									id={id}
									// Категорию с подкатегориями вложить нельзя: уровней только два
									disabled={!!item?.children?.length}
									value={form.parentId}
									onChange={({ target }) => set({ parentId: target.value })}
									className='input'
								>
									<option value=''>Отдельная категория</option>
									{categories
										.filter(({ id: other }) => other !== item?.id)
										.map(({ id: other, name }) => (
											<option
												key={other}
												value={other}
											>
												внутри «{name.ru}»
											</option>
										))}
								</select>
							)}
						</Field>
						<Field
							label='Порядок'
							hint='Чем меньше число, тем выше категория.'
						>
							{id => (
								<input
									id={id}
									inputMode='numeric'
									value={form.order}
									onChange={({ target }) =>
										set({ order: target.value.replace(/\D/g, '').slice(0, 4) })
									}
									className='input'
								/>
							)}
						</Field>
					</div>
				) : (
					<PhotoField
						value={form.image}
						onChange={image => set({ image })}
					/>
				)}
				{kind === 'exercises' && (
					<div className='grid gap-4 sm:grid-cols-2'>
						<PhotoField
							label='Фото: начало движения'
							value={form.startImage}
							onChange={startImage => set({ startImage })}
						/>
						<PhotoField
							label='Фото: конец движения'
							value={form.endImage}
							onChange={endImage => set({ endImage })}
						/>
						<p className='text-sm text-ink-soft sm:col-span-2'>
							Можно не загружать. Когда есть оба фото, карточка упражнения в приложении показывает
							их рядом. Видео техники задаётся ссылкой выше.
						</p>
					</div>
				)}
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!isReady}
						isBusy={save.isPending}
					>
						{item ? 'Сохранить' : 'Добавить'}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
