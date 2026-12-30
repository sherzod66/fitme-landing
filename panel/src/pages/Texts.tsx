import { useState } from 'react'

import { put } from '../api'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, PLACES } from '../texts'
import type { TAppText, TLanguage } from '../types'
import { Badge, Button, Dialog, PageHead, Pager, SearchBox, Table, Tabs } from '../ui'

type TFilter = 'ALL' | 'CHANGED'
const CODES = Object.keys(LANGUAGES) as TLanguage[]

const shown = ({ source, changed }: TAppText, code: TLanguage) => changed[code] ?? source[code]
const slotsOf = (text = '') => [...new Set(text.match(/{{\s*[\w.]+\s*}}/g) ?? [])]

/** Тексты экранов приложения: исправление видно людям без выпуска новой версии */
export const Texts = () => {
	const canEdit = useCanEdit('settings')
	const { filter, searchTerm, page, param, change } = useList<TFilter>('ALL')
	const [open, setOpen] = useState<TAppText | null>(null)
	const { data, isLoading, isPlaceholderData, error } = usePage<TAppText, TFilter>(
		'/texts',
		{ filter, searchTerm, place: param('place') },
		page
	)
	return (
		<>
			<PageHead
				title='Тексты приложения'
				hint='Исправленный текст человек увидит, когда в следующий раз откроет приложение. Новая версия в магазинах для этого не нужна.'
			/>
			<div className='mb-4 grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_260px]'>
				<SearchBox
					value={searchTerm}
					placeholder='Слова с экрана на любом языке'
					onChange={search => change({ search })}
				/>
				<select
					aria-label='Где виден текст'
					value={param('place')}
					onChange={({ target }) => change({ place: target.value })}
					className='input'
				>
					<option value=''>Все экраны</option>
					{Object.entries(PLACES).map(([value, text]) => (
						<option
							key={value}
							value={value}
						>
							{text}
						</option>
					))}
				</select>
				<Tabs
					label='Какие тексты'
					value={filter}
					onChange={value => change({ filter: value })}
					items={[
						{ value: 'ALL', text: 'Все', count: data?.counts.ALL },
						{ value: 'CHANGED', text: 'Исправленные', count: data?.counts.CHANGED }
					]}
				/>
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					filter === 'CHANGED' && !searchTerm && !param('place')
						? 'Здесь появятся тексты, которые вы исправите.'
						: 'Ничего не нашли. Проверьте слова или выберите другой экран.'
				}
				columns={[
					...CODES.map(code => ({
						title: LANGUAGES[code],
						cell: (text: TAppText) => (
							<span
								lang={code}
								className='line-clamp-3 whitespace-pre-line break-words'
							>
								{shown(text, code) ?? '—'}
							</span>
						)
					})),
					{
						title: 'Где виден',
						cell: ({ place, changed }: TAppText) => (
							<span className='inline-flex flex-wrap gap-1 max-md:justify-end'>
								<span className='text-sm text-ink-soft'>
									{PLACES[place as keyof typeof PLACES]}
								</span>
								{Object.keys(changed).length > 0 && <Badge tone='blue'>исправлен</Badge>}
							</span>
						)
					},
					...(canEdit
						? [
								{
									title: 'Действия',
									isRight: true,
									cell: (text: TAppText) => (
										<Button
											aria-label={`Изменить «${shown(text, 'ru') ?? text.id}»`}
											onClick={() => setOpen(text)}
										>
											Изменить
										</Button>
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
			{open && (
				<TextForm
					text={open}
					onClose={() => setOpen(null)}
				/>
			)}
		</>
	)
}

const TextForm = ({ text, onClose }: { text: TAppText; onClose: () => void }) => {
	const { id, source, changed } = text
	const codes = CODES.filter(code => source[code] !== undefined)
	const [form, setForm] = useState(() =>
		Object.fromEntries(codes.map(code => [code, shown(text, code) ?? '']))
	)
	const save = useAction(
		(values: Partial<Record<TLanguage, string>>) => put(`/texts/${encodeURIComponent(id)}`, values),
		'Текст сохранён',
		onClose
	)
	const lostSlots = (code: TLanguage) =>
		slotsOf(source[code]).filter(slot => !form[code].includes(slot))
	const isLong = (code: TLanguage) =>
		form[code].trim().length > Math.max(12, (source[code] ?? '').length * 1.3)
	const isReady = codes.every(code => form[code].trim() && !lostSlots(code).length)
	const isChanged = Object.keys(changed).length > 0
	return (
		<Dialog
			title='Текст приложения'
			isForm
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (isReady) save.mutate(form)
				}}
			>
				{codes.map(code => (
					<label
						key={code}
						className='block'
					>
						<span className='mb-1.5 block text-sm font-semibold'>{LANGUAGES[code]}</span>
						<textarea
							lang={code}
							rows={Math.min(8, Math.max(2, Math.ceil(form[code].length / 80)))}
							maxLength={2000}
							value={form[code]}
							onChange={({ target }) =>
								setForm(previous => ({ ...previous, [code]: target.value }))
							}
							className='input'
						/>
						{form[code] !== source[code] && (
							<span className='mt-1 block whitespace-pre-line text-sm text-ink-soft'>
								Исходный: {source[code]}
							</span>
						)}
						{!form[code].trim() ? (
							<span className='mt-1 block text-sm font-medium text-accent-deep'>
								Пустым текст оставить нельзя.
							</span>
						) : lostSlots(code).length ? (
							<span className='mt-1 block text-sm font-medium text-accent-deep'>
								Верните в текст {lostSlots(code).join(' и ')}: на этом месте приложение показывает
								число, имя или дату.
							</span>
						) : (
							isLong(code) && (
								<span className='mt-1 block text-sm font-medium text-[#7A4B00]'>
									Текст заметно длиннее исходного. Проверьте в приложении, помещается ли он.
								</span>
							)
						)}
					</label>
				))}
				<div className='flex flex-wrap justify-end gap-2'>
					{isChanged && (
						<Button
							isBusy={save.isPending}
							onClick={() => save.mutate(Object.fromEntries(codes.map(code => [code, ''])))}
						>
							Вернуть исходный
						</Button>
					)}
					<Button
						type='submit'
						look='main'
						disabled={!isReady}
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
