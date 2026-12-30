import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'

import { fileUrl, get, post, put, remove, uploadFile } from '../api'
import { Check, PhotoField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, shortDate } from '../texts'
import type { TAd, TLanguage } from '../types'
import { Badge, Button, Dialog, Field, Notice, Skeleton } from '../ui'

const CODES = Object.keys(LANGUAGES) as TLanguage[]
type TOpen = { ad: TAd | null; isRemove?: boolean } | null

export const OwnCards = () => {
	const canEdit = useCanEdit('ads')
	const [open, setOpen] = useState<TOpen>(null)
	const { data, error } = useQuery({ queryKey: ['/ads'], queryFn: () => get<TAd[]>('/ads') })
	const close = () => setOpen(null)
	const erase = useAction((id: string) => remove(`/ads/${id}`), 'Карточка удалена', close)
	const show = useAction(
		({ id, image, video, link, isActive }: TAd) =>
			put(`/ads/${id}`, { image: fullText(image), video, link, isActive: !isActive }),
		'Готово'
	)
	return (
		<>
			<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
				<p className='max-w-2xl text-ink-soft'>
					Собственные картинки и короткие видео FIT.ME, которые сменяют друг друга на главном
					экране.
				</p>
				{canEdit && (
					<Button
						look='main'
						onClick={() => setOpen({ ad: null })}
					>
						<Plus size={18} />
						Добавить карточку
					</Button>
				)}
			</div>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : data.length ? (
				<ul className='grid gap-4 md:grid-cols-2'>
					{data.map(ad => (
						<li
							key={ad.id}
							className='flex flex-col gap-3 rounded-2xl bg-white p-4'
						>
							<Preview ad={ad} />
							<div className='flex flex-wrap items-center justify-between gap-2'>
								{ad.isActive ? (
									<Badge tone='green'>Показывается</Badge>
								) : (
									<Badge tone='grey'>Выключена</Badge>
								)}
								<span className='text-sm text-ink-soft'>добавлена {shortDate(ad.createdAt)}</span>
							</div>
							<p className='break-all text-[15px]'>
								{ad.link ? (
									<a
										href={ad.link}
										target='_blank'
										rel='noreferrer'
										className='underline decoration-line underline-offset-4'
									>
										{ad.link}
									</a>
								) : (
									<span className='text-ink-soft'>Без ссылки: нажатие ничего не открывает</span>
								)}
							</p>
							{canEdit && (
								<div className='mt-auto flex flex-wrap gap-2'>
									<Button
										isBusy={show.isPending}
										onClick={() => show.mutate(ad)}
									>
										{ad.isActive ? 'Выключить' : 'Показывать'}
									</Button>
									<Button onClick={() => setOpen({ ad })}>Изменить</Button>
									<Button
										look='danger'
										onClick={() => setOpen({ ad, isRemove: true })}
									>
										Удалить
									</Button>
								</div>
							)}
						</li>
					))}
				</ul>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					Карточек пока нет. Если нет и рекламы партнёров, их место на главном экране не видно.
				</p>
			)}
			{open?.isRemove && open.ad ? (
				<Dialog
					title='Удалить карточку?'
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>
						Вернуть её будет нельзя. Если карточка ещё понадобится, лучше её выключить.
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={close}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => open.ad && erase.mutate(open.ad.id)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			) : (
				open && (
					<AdForm
						ad={open.ad}
						onClose={close}
					/>
				)
			)}
		</>
	)
}

/** Те же пропорции, что в приложении */
const Preview = ({ ad: { image, video } }: { ad: Pick<TAd, 'image' | 'video'> }) => (
	<div className='aspect-[1308/640] overflow-hidden rounded-xl bg-ground'>
		{video ? (
			<video
				src={fileUrl(video) ?? undefined}
				poster={fileUrl(image?.ru) ?? undefined}
				muted
				controls
				preload='metadata'
				className='h-full w-full object-cover'
			/>
		) : (
			<img
				src={fileUrl(image?.ru) ?? undefined}
				alt='Карточка'
				loading='lazy'
				className='h-full w-full object-cover'
			/>
		)}
	</div>
)

const AdForm = ({ ad, onClose }: { ad: TAd | null; onClose: () => void }) => {
	const [form, setForm] = useState(() => {
		const image = fullText(ad?.image)
		return {
			// Сервер хранит русскую картинку и там, где своей для языка нет
			image: {
				...image,
				uz: image.uz === image.ru ? '' : image.uz,
				en: image.en === image.ru ? '' : image.en
			},
			video: ad?.video ?? '',
			link: ad?.link ?? '',
			isActive: ad?.isActive ?? true
		}
	})
	const change = (values: Partial<typeof form>) => setForm(previous => ({ ...previous, ...values }))
	const save = useAction(
		() => {
			const body = { ...form, link: form.link.trim(), video: form.video || null }
			return ad ? put(`/ads/${ad.id}`, body) : post('/ads', body)
		},
		'Карточка сохранена',
		onClose
	)
	return (
		<Dialog
			title={ad ? 'Изменить карточку' : 'Новая карточка'}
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
				<p className='text-ink-soft'>
					Лучше всего подходит картинка 1308 × 640: в приложении она видна целиком. Если для языка
					своей картинки нет, показывается русская.
				</p>
				<div className='grid gap-4 md:grid-cols-3'>
					{CODES.map(code => (
						<PhotoField
							key={code}
							label={LANGUAGES[code]}
							path='/ads/file'
							value={form.image[code]}
							onChange={value => change({ image: { ...form.image, [code]: value } })}
						/>
					))}
				</div>
				<VideoField
					value={form.video}
					onChange={video => change({ video })}
				/>
				<Field
					label='Ссылка'
					hint='Откроется по нажатию. Можно оставить пустой.'
				>
					{id => (
						<input
							id={id}
							type='url'
							maxLength={1000}
							placeholder='https://'
							value={form.link}
							onChange={({ target }) => change({ link: target.value })}
							className='input'
						/>
					)}
				</Field>
				<Check
					value={form.isActive}
					onChange={isActive => change({ isActive })}
				>
					Показывать в приложении
				</Check>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!form.image.ru && !form.video}
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}

const VideoField = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => {
	const [isBusy, setIsBusy] = useState(false)
	const load = async (file?: File) => {
		if (!file) return
		setIsBusy(true)
		try {
			onChange(await uploadFile(file, '/ads/file'))
		} catch (error) {
			toast.error((error as Error).message)
		} finally {
			setIsBusy(false)
		}
	}
	return (
		<div>
			<p className='mb-1 text-sm font-semibold'>Видео вместо картинки</p>
			<p className='mb-2 text-sm text-ink-soft'>
				Необязательно. MP4 до 50 МБ, играет без звука и по кругу.
			</p>
			{value && (
				<video
					src={fileUrl(value) ?? undefined}
					muted
					controls
					preload='metadata'
					className='mb-2 h-32 rounded-xl bg-ground'
				/>
			)}
			<div className='flex flex-wrap gap-2'>
				<label className='inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border border-line px-4 font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-accent hover:bg-ground'>
					{isBusy ? 'Загружаем…' : value ? 'Заменить видео' : 'Выбрать видео'}
					<input
						type='file'
						accept='video/mp4,video/quicktime,video/webm'
						disabled={isBusy}
						className='sr-only'
						onChange={event => {
							void load(event.target.files?.[0])
							event.target.value = ''
						}}
					/>
				</label>
				{value && <Button onClick={() => onChange('')}>Убрать видео</Button>}
			</div>
		</div>
	)
}
