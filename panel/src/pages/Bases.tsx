import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { get, post, remove } from '../api'
import { Missing } from '../forms'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit } from '../session'
import { nameOf, number } from '../texts'
import type { TCategory, TCategoryType, TExercise, TGuide, TProduct } from '../types'
import {
	Badge,
	Button,
	Card,
	Dialog,
	Notice,
	PageHead,
	Pager,
	Person,
	SearchBox,
	Skeleton,
	Table,
	Tabs
} from '../ui'

import { MaterialForm, type TItem, type TKind } from './MaterialForm'
import { Translation } from './Translation'

const KINDS: Record<TKind, { text: string; add: string; type: TCategoryType }> = {
	exercises: { text: 'Упражнения', add: 'Добавить упражнение', type: 'EXERCISE' },
	products: { text: 'Продукты', add: 'Добавить продукт', type: 'PRODUCT' },
	guides: { text: 'Статьи', add: 'Добавить статью', type: 'FITNESS_GUIDE' },
	categories: { text: 'Категории', add: 'Добавить категорию', type: 'EXERCISE' }
}
const TYPES: Record<TCategoryType, string> = {
	EXERCISE: 'Для упражнений',
	PRODUCT: 'Для продуктов',
	FITNESS_GUIDE: 'Для статей'
}

export const Bases = () => {
	const params = useParams()
	const navigate = useNavigate()
	const isTranslation = params.kind === 'translation'
	const kind = (params.kind && params.kind in KINDS ? params.kind : 'exercises') as TKind
	return (
		<>
			<PageHead
				title='Базы'
				hint='Общие материалы для всех людей. Личные упражнения и продукты людей сюда не попадают.'
			/>
			<div className='mb-3'>
				<Tabs
					label='База'
					value={isTranslation ? 'translation' : kind}
					onChange={value => navigate(`/bases/${value}`)}
					items={[
						...Object.entries(KINDS).map(([value, { text }]) => ({ value, text })),
						{ value: 'translation', text: 'Перевод' }
					]}
				/>
			</div>
			{isTranslation ? (
				<Translation />
			) : kind === 'categories' ? (
				<Categories />
			) : (
				<Materials
					key={kind}
					kind={kind}
				/>
			)}
		</>
	)
}

const useCategories = (type: TCategoryType) =>
	useQuery({
		queryKey: ['/categories', type],
		queryFn: () => get<TCategory[]>(`/categories/${type}`)
	})

/** Открыто окно: новый материал, правка или удаление */
type TOpen = { item: TItem | null; isRemove?: boolean; parentId?: string } | null

type TReady = { total: number; waiting: number; missing: string[] }

/** Готовые движения FIT.ME для упражнений базы: одной кнопкой встают черновиками */
const ReadyTechniques = () => {
	const canEdit = useCanEdit('programs')
	const { change } = useList('')
	const { data } = useQuery({
		queryKey: ['/technique/ready'],
		queryFn: () => get<TReady>('/technique/ready')
	})
	const apply = useAction(
		() => post<{ added: number; broken: number }>('/technique/ready'),
		undefined,
		({ added, broken }) => {
			toast.success(
				`Черновиков добавлено: ${added}.${broken ? ` Не подошло движений: ${broken}.` : ''} Проверьте каждый и покажите людям.`
			)
			change({ technique: 'DRAFT' })
		}
	)
	if (!data?.waiting || !canEdit) return null
	return (
		<div className='mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFF6DC] px-4 py-3 text-[#5E3B00]'>
			<p className='min-w-0 flex-1'>
				Готовые 3D-техники есть для упражнений без техники: {data.waiting}. Они встанут черновиками,
				людям их покажут после вашей проверки.
			</p>
			<Button
				isBusy={apply.isPending}
				onClick={() => apply.mutate(undefined)}
			>
				Подставить готовые техники
			</Button>
		</div>
	)
}

const Materials = ({ kind }: { kind: Exclude<TKind, 'categories'> }) => {
	const canEdit = useCanEdit('programs')
	const { searchTerm, page, param, change } = useList('')
	const [open, setOpen] = useState<TOpen>(null)
	const { data: categories = [] } = useCategories(KINDS[kind].type)
	const { data, isLoading, isPlaceholderData, error } = usePage<TExercise & TProduct & TGuide>(
		`/${kind}`,
		{
			searchTerm,
			categoryId: param('category'),
			untranslated: param('untranslated'),
			technique: kind === 'exercises' ? param('technique') : undefined
		},
		page
	)
	return (
		<>
			{kind === 'exercises' && <ReadyTechniques />}
			<div
				className={clsx(
					'mb-4 grid items-center gap-3',
					kind === 'exercises'
						? 'md:grid-cols-[minmax(0,1fr)_200px_200px_200px_auto]'
						: 'md:grid-cols-[minmax(0,1fr)_220px_220px_auto]'
				)}
			>
				<SearchBox
					value={searchTerm}
					placeholder='Название'
					onChange={search => change({ search })}
				/>
				<select
					aria-label='Категория'
					value={param('category')}
					onChange={({ target }) => change({ category: target.value })}
					className='input'
				>
					<option value=''>Все категории</option>
					<CategoryOptions categories={categories} />
				</select>
				<select
					aria-label='Перевод'
					value={param('untranslated')}
					onChange={({ target }) => change({ untranslated: target.value })}
					className='input'
				>
					<option value=''>С любым переводом</option>
					<option value='uz'>Без узбекского</option>
					<option value='en'>Без английского</option>
				</select>
				{kind === 'exercises' && (
					<select
						aria-label='3D-техника'
						value={param('technique')}
						onChange={({ target }) => change({ technique: target.value })}
						className='input'
					>
						<option value=''>С любой 3D-техникой</option>
						<option value='NONE'>Без 3D-техники</option>
						<option value='DRAFT'>3D: черновик</option>
						<option value='PUBLISHED'>3D: показывается</option>
					</select>
				)}
				{canEdit && (
					<Button
						look='main'
						onClick={() => setOpen({ item: null })}
					>
						<Plus size={18} />
						{KINDS[kind].add}
					</Button>
				)}
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm || param('category') || param('untranslated') || param('technique')
						? 'Ничего не нашли. Измените поиск или фильтры.'
						: 'Здесь пока пусто.'
				}
				columns={[
					{
						title: 'Название',
						cell: ({ name, image, type, pieceWeight }) => (
							<Person
								name={nameOf(name)}
								avatar={image}
								hint={
									type === 'PER_PIECE'
										? `одна штука${pieceWeight ? `, ${number(pieceWeight)} г` : ''}`
										: null
								}
							/>
						)
					},
					{
						title: 'Категория',
						cell: ({ category }) => (category ? nameOf(category.name) : 'не выбрана')
					},
					...(kind === 'products'
						? [
								{
									title: 'Ккал',
									cell: ({ calories }: TProduct) => number(calories),
									isRight: true
								},
								{
									title: 'Белки / жиры / углеводы, г',
									isRight: true,
									cell: ({ protein, oil, carb }: TProduct) =>
										[protein, oil, carb].map(number).join(' / ')
								}
							]
						: []),
					...(kind === 'exercises'
						? [
								{
									title: 'Видео',
									cell: ({ video }: TExercise) =>
										video ? <Badge tone='green'>Есть</Badge> : <Badge tone='yellow'>Нет</Badge>
								},
								{
									title: '3D-техника',
									cell: ({ id, technique }: TExercise) => (
										<Link
											to={`/bases/exercises/${id}/technique`}
											className='inline-flex min-h-11 items-center md:min-h-0'
											aria-label='Открыть 3D-технику'
										>
											{technique === 'PUBLISHED' ? (
												<Badge tone='green'>Показывается</Badge>
											) : technique === 'DRAFT' ? (
												<Badge tone='yellow'>Черновик</Badge>
											) : (
												<Badge tone='grey'>Собрать</Badge>
											)}
										</Link>
									)
								}
							]
						: []),
					...(kind === 'guides'
						? [
								{
									title: 'Доступ',
									cell: ({ isPremium }: TGuide) =>
										isPremium ? (
											<Badge tone='grey'>Premium</Badge>
										) : (
											<Badge tone='green'>Бесплатно</Badge>
										)
								}
							]
						: []),
					{ title: 'Перевод', cell: ({ missing }) => <Missing languages={missing} /> },
					...(canEdit
						? [
								{
									title: 'Действия',
									isRight: true,
									cell: (item: TItem) => (
										<RowActions
											item={item}
											onOpen={setOpen}
										/>
									)
								}
							]
						: [])
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
			<Windows
				kind={kind}
				type={KINDS[kind].type}
				categories={categories}
				open={open}
				onClose={() => setOpen(null)}
			/>
		</>
	)
}

const Categories = () => {
	const canEdit = useCanEdit('programs')
	const { filter: type, change } = useList<TCategoryType>('EXERCISE')
	const [open, setOpen] = useState<TOpen>(null)
	const { data, error } = useCategories(type)
	const row = (category: TCategory, isChild = false) => (
		<li
			key={category.id}
			className={
				isChild
					? 'flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 pl-5'
					: 'flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 font-semibold'
			}
		>
			<span className='min-w-0'>
				{nameOf(category.name)}
				<span className='block text-sm font-normal text-ink-soft'>
					{[category.name.uz || 'нет узбекского', category.name.en || 'нет английского'].join(
						' · '
					)}
				</span>
			</span>
			{canEdit && (
				<span className='flex flex-wrap gap-2'>
					{!isChild && (
						<Button onClick={() => setOpen({ item: null, parentId: category.id })}>
							Подкатегория
						</Button>
					)}
					<RowActions
						item={category}
						onOpen={setOpen}
					/>
				</span>
			)}
		</li>
	)
	return (
		<>
			<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
				<Tabs
					label='Для чего категории'
					value={type}
					onChange={value => change({ filter: value })}
					items={Object.entries(TYPES).map(([value, text]) => ({
						value: value as TCategoryType,
						text
					}))}
				/>
				{canEdit && (
					<Button
						look='main'
						onClick={() => setOpen({ item: null })}
					>
						<Plus size={18} />
						{KINDS.categories.add}
					</Button>
				)}
			</div>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : data.length ? (
				<Card>
					<ul className='-my-2 [&>li:first-child]:border-0'>
						{data.flatMap(category => [
							row(category),
							...(category.children ?? []).map(child => row(child, true))
						])}
					</ul>
				</Card>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					Категорий пока нет.
				</p>
			)}
			<Windows
				kind='categories'
				type={type}
				categories={data ?? []}
				open={open}
				onClose={() => setOpen(null)}
			/>
		</>
	)
}

const RowActions = ({ item, onOpen }: { item: TItem; onOpen: (open: TOpen) => void }) => (
	<span className='inline-flex gap-2'>
		<Button
			aria-label={`Изменить «${nameOf(item.name)}»`}
			onClick={() => onOpen({ item })}
		>
			Изменить
		</Button>
		<Button
			look='danger'
			aria-label={`Удалить «${nameOf(item.name)}»`}
			onClick={() => onOpen({ item, isRemove: true })}
		>
			Удалить
		</Button>
	</span>
)

export const CategoryOptions = ({ categories }: { categories: TCategory[] }) =>
	categories.flatMap(({ id, name, children = [] }) => [
		<option
			key={id}
			value={id}
		>
			{nameOf(name)}
		</option>,
		...children.map(child => (
			<option
				key={child.id}
				value={child.id}
			>
				{nameOf(name)}: {nameOf(child.name)}
			</option>
		))
	])

const REMOVE_TEXTS: Record<TKind, string> = {
	exercises: 'Упражнение пропадёт из базы. В программах, где оно уже есть, оно останется.',
	products: 'Продукт пропадёт из поиска. В дневниках и планах питания он останется.',
	guides: 'Статья пропадёт из приложения. Вернуть её будет нельзя.',
	categories: 'Удалить можно только пустую категорию.'
}

const Windows = ({
	kind,
	type,
	categories,
	open,
	onClose
}: {
	kind: TKind
	type: TCategoryType
	categories: TCategory[]
	open: TOpen
	onClose: () => void
}) => {
	const erase = useAction((id: string) => remove(`/${kind}/${id}`), 'Удалено', onClose)
	if (!open) return null
	if (open.isRemove && open.item) {
		const { id, name } = open.item
		return (
			<Dialog
				title={`Удалить «${nameOf(name)}»?`}
				onClose={onClose}
			>
				<p className='mb-4 text-ink-soft'>{REMOVE_TEXTS[kind]}</p>
				<div className='flex justify-end gap-2'>
					<Button onClick={onClose}>Оставить</Button>
					<Button
						look='danger'
						isBusy={erase.isPending}
						onClick={() => erase.mutate(id)}
					>
						Удалить
					</Button>
				</div>
			</Dialog>
		)
	}
	return (
		<MaterialForm
			kind={kind}
			type={type}
			categories={categories}
			item={open.item}
			parentId={open.parentId}
			onClose={onClose}
		/>
	)
}
