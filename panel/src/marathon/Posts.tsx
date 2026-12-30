import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import { fileUrl, get, mediaUrl, post, remove } from '../api'
import { Check, PhotoField, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { dateTime, fromInput, nameOf, number, plural, toInput } from '../texts'
import type { TMarathonFull, TPost } from '../types'
import { Badge, Button, Card, Dialog, Field, Notice, Skeleton } from '../ui'

export const Posts = ({ marathon }: { marathon: TMarathonFull }) => {
	const canEdit = useCanEdit('marathons')
	const [isOpen, setIsOpen] = useState(false)
	const [erased, setErased] = useState<TPost | null>(null)
	const path = `/marathons/${marathon.id}/posts`
	const { data, error } = useQuery({ queryKey: [path], queryFn: () => get<TPost[]>(path) })
	const erase = useAction(
		(id: string) => remove(`${path}/${id}`),
		'Запись удалена',
		() => setErased(null)
	)
	return (
		<>
			<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
				<p className='max-w-2xl text-ink-soft'>
					Ленту видят участники и болельщики. Она закрывается через неделю после финала.
				</p>
				{canEdit && marathon.phase !== 'CANCELED' && (
					<Button
						look='main'
						onClick={() => setIsOpen(true)}
					>
						<Plus size={18} />
						Написать от FIT.ME
					</Button>
				)}
			</div>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : data.length ? (
				<div className='grid gap-3'>
					{data.map(item => (
						<Card key={item.id}>
							<div className='mb-2 flex flex-wrap items-center gap-2'>
								<b>{item.author?.name ?? 'FIT.ME'}</b>
								<span className='text-sm text-ink-soft'>{dateTime(item.publishAt)}</span>
								{Date.parse(item.publishAt) > Date.now() && (
									<Badge tone='yellow'>запланирована</Badge>
								)}
								{item.isPinned && <Badge tone='blue'>закреплена</Badge>}
								{item.isPush && <Badge tone='grey'>с уведомлением</Badge>}
							</div>
							{Object.values(item.text).some(Boolean) && (
								<p className='whitespace-pre-line break-words'>{nameOf(item.text)}</p>
							)}
							{item.image && (
								<img
									src={fileUrl(item.image)!}
									alt=''
									loading='lazy'
									className='mt-3 max-h-80 rounded-xl'
								/>
							)}
							{item.media &&
								(item.media.kind === 'PHOTO' ? (
									<img
										src={mediaUrl(item.media.path)}
										alt=''
										loading='lazy'
										className='mt-3 max-h-80 rounded-xl'
									/>
								) : (
									<video
										controls
										preload='metadata'
										src={mediaUrl(item.media.path)}
										className='mt-3 max-h-80 rounded-xl'
									/>
								))}
							<div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
								<span className='text-sm text-ink-soft'>
									Нравится: {number(item.likes)} · {number(item.comments)}{' '}
									{plural(item.comments, 'комментарий', 'комментария', 'комментариев')}
								</span>
								{canEdit && (
									<Button
										look='danger'
										onClick={() => setErased(item)}
									>
										Удалить
									</Button>
								)}
							</div>
						</Card>
					))}
				</div>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					В ленте пока ничего нет.
				</p>
			)}
			{isOpen && (
				<PostForm
					path={path}
					onClose={() => setIsOpen(false)}
				/>
			)}
			{erased && (
				<Dialog
					title='Удалить запись?'
					onClose={() => setErased(null)}
				>
					<p className='mb-4 text-ink-soft'>
						Она пропадёт у всех вместе с комментариями, вернуть её будет нельзя.
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setErased(null)}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => erase.mutate(erased.id)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}

const PostForm = ({ path, onClose }: { path: string; onClose: () => void }) => {
	const [form, setForm] = useState({
		text: fullText(),
		image: '',
		publishAt: '',
		isPinned: false,
		isPush: true
	})
	const change = (values: Partial<typeof form>) => setForm(old => ({ ...old, ...values }))
	const save = useAction(
		() =>
			post(path, {
				...form,
				image: form.image || undefined,
				publishAt: form.publishAt ? fromInput(form.publishAt) : undefined
			}),
		'Запись сохранена',
		onClose
	)
	return (
		<Dialog
			title='Запись от FIT.ME'
			isForm
			onClose={onClose}
		>
			<form
				className='grid gap-5'
				onSubmit={event => {
					event.preventDefault()
					if (!save.isPending) save.mutate(undefined)
				}}
			>
				<TextField
					label='Текст'
					hint='Если перевода нет, участник увидит русский текст.'
					value={form.text}
					rows={6}
					maxLength={3000}
					onChange={text => change({ text })}
				/>
				<PhotoField
					path='/ads/file'
					value={form.image}
					onChange={image => change({ image })}
				/>
				<Field
					label='Когда показать'
					hint='Время ташкентское. Пустое поле: сразу.'
				>
					{id => (
						<input
							id={id}
							type='datetime-local'
							min={toInput(new Date())}
							value={form.publishAt}
							onChange={({ target }) => change({ publishAt: target.value })}
							className='input md:max-w-xs'
						/>
					)}
				</Field>
				<div>
					<Check
						value={form.isPush}
						onChange={isPush => change({ isPush })}
					>
						Прислать участникам уведомление
					</Check>
					<Check
						value={form.isPinned}
						onChange={isPinned => change({ isPinned })}
					>
						Закрепить наверху
					</Check>
				</div>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!Object.values(form.text).some(value => value.trim()) && !form.image}
						isBusy={save.isPending}
					>
						Опубликовать
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
