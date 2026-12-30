import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { get, mediaUrl, put } from '../api'
import { LINK } from '../crm/shared'
import { PAGE_SIZE, useAction, useCounters, useList } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { REVIEW_TAGS, change as changeText, dateTime, nameOf, plural } from '../texts'
import type { TResultItem, TReviewItem, TReviewStatus, TShortPerson } from '../types'
import { Badge, Button, Card, Notice, PageHead, Pager, ReasonDialog, Skeleton, Tabs } from '../ui'

const FILTERS: Record<TReviewStatus, string> = {
	WAITING: 'Ждут проверки',
	PUBLISHED: 'Опубликованные',
	REJECTED: 'Отклонённые'
}
const KINDS = { reviews: 'Отзывы', results: 'Результаты учеников' }
type TKind = keyof typeof KINDS

export const Moderation = () => {
	const { tab } = useParams()
	const kind: TKind = tab === 'results' ? 'results' : 'reviews'
	const navigate = useNavigate()
	const checks = useCounters()?.checks
	return (
		<>
			<PageHead
				title='Модерация'
				hint='Отзывы с текстом и результаты учеников появляются в приложении после вашей проверки.'
			/>
			<div className='mb-4'>
				<Tabs
					label='Что проверить'
					value={kind}
					onChange={value => navigate(`/moderation/${value}`)}
					items={(Object.keys(KINDS) as TKind[]).map(value => ({
						value,
						text: KINDS[value],
						count: checks?.[value]
					}))}
				/>
			</div>
			<Queue
				key={kind}
				kind={kind}
			/>
		</>
	)
}

/** Очередь проверки. В карточке тренера показывает только его отзывы и результаты */
export const Queue = ({ kind, trainerId }: { kind: TKind; trainerId?: string }) => {
	const path = kind === 'reviews' ? '/reviews' : '/client-results'
	const { page, change } = useList('')
	const [status, setStatus] = useState<TReviewStatus>(trainerId ? 'PUBLISHED' : 'WAITING')
	const [rejected, setRejected] = useState<string | null>(null)
	const canEdit = useCanEdit('trainers')
	const { data, error } = useQuery({
		queryKey: [path, status, trainerId, page],
		queryFn: () =>
			get<{ items: (TReviewItem | TResultItem)[]; count: number; waiting: number }>(path, {
				status,
				trainerId,
				take: PAGE_SIZE,
				skip: (page - 1) * PAGE_SIZE
			}),
		placeholderData: keepPreviousData
	})
	const decide = useAction(
		({ id, reason }: { id: string; reason?: string }) =>
			put(`${path}/${id}/decision`, { isApproved: !reason, reason }),
		'Решение сохранено',
		() => setRejected(null)
	)
	const isReviews = kind === 'reviews'
	return (
		<>
			<div className='mb-4'>
				<Tabs
					label='Состояние'
					value={status}
					onChange={value => {
						setStatus(value)
						change({ page: '1' })
					}}
					items={(Object.keys(FILTERS) as TReviewStatus[]).map(value => ({
						value,
						text: FILTERS[value],
						count: value === 'WAITING' ? data?.waiting : undefined
					}))}
				/>
			</div>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : data.items.length ? (
				<div className='grid gap-3'>
					{data.items.map(item => (
						<Card key={item.id}>
							{'rating' in item ? <Review {...item} /> : <Result {...item} />}
							{item.status === 'REJECTED' && item.reason && (
								<p className='mt-2 text-sm text-ink-soft'>Причина отказа: {item.reason}</p>
							)}
							{canEdit && item.status !== 'REJECTED' && (
								<div className='mt-4 flex flex-wrap gap-2'>
									{item.status === 'WAITING' && (
										<Button
											look='main'
											isBusy={decide.isPending && decide.variables.id === item.id}
											onClick={() => decide.mutate({ id: item.id })}
										>
											Опубликовать
										</Button>
									)}
									<Button
										look='danger'
										onClick={() => setRejected(item.id)}
									>
										{item.status === 'WAITING' ? 'Отклонить' : 'Снять с публикации'}
									</Button>
								</div>
							)}
						</Card>
					))}
				</div>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					{status === 'WAITING' ? 'Всё проверено.' : 'Здесь пока пусто.'}
				</p>
			)}
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
			{rejected && (
				<ReasonDialog
					title={isReviews ? 'Не публиковать отзыв?' : 'Не публиковать результат?'}
					text={
						isReviews
							? 'Автор увидит причину и сможет исправить отзыв.'
							: 'Тренер увидит причину. Фото будут стёрты без возможности вернуть.'
					}
					button={isReviews ? 'Отклонить отзыв' : 'Отклонить результат'}
					isDanger
					isBusy={decide.isPending}
					onSubmit={reason => decide.mutate({ id: rejected, reason })}
					onClose={() => setRejected(null)}
				/>
			)}
		</>
	)
}

const PersonLink = ({ id, name, role }: TShortPerson) => {
	const { rights } = useStaff()
	const section = role === 'TRAINER' ? 'trainers' : 'users'
	return rights[section] === 'none' ? (
		<b>{name}</b>
	) : (
		<Link
			to={`/${section}/${id}`}
			className={LINK}
		>
			{name}
		</Link>
	)
}

export const Stars = ({ value }: { value: number }) => (
	<span
		role='img'
		aria-label={`Оценка ${value} из 5`}
		className='flex gap-0.5'
	>
		{[1, 2, 3, 4, 5].map(star => (
			<Star
				key={star}
				size={18}
				className={star <= value ? 'fill-accent text-accent' : 'text-line'}
			/>
		))}
	</span>
)

const Review = ({
	rating,
	tags,
	text,
	weight,
	sentAt,
	author,
	trainer,
	workoutPlan,
	nutritionPlan
}: TReviewItem) => (
	<>
		<Stars value={rating} />
		<p className='mt-2'>
			{workoutPlan ? (
				<>
					Программа: <b>{nameOf(workoutPlan.title)}</b>
				</>
			) : nutritionPlan ? (
				<>
					План питания: <b>{nameOf(nutritionPlan.name)}</b>
				</>
			) : trainer ? (
				<>
					Работа тренера: <PersonLink {...trainer} />
				</>
			) : (
				'Аккаунт тренера удалён'
			)}
		</p>
		{tags.length > 0 && (
			<div className='mt-2 flex flex-wrap gap-1'>
				{tags.map(tag => (
					<Badge
						key={tag}
						tone='grey'
					>
						{REVIEW_TAGS[tag] ?? tag}
					</Badge>
				))}
			</div>
		)}
		{text && <p className='mt-2 whitespace-pre-line break-words'>«{text}»</p>}
		{weight !== null && (
			<p className='mt-1 text-sm text-ink-soft'>
				Автор показывает результат: {changeText(weight, 'кг')}
			</p>
		)}
		<p className='mt-2 text-sm text-ink-soft'>
			Автор: <PersonLink {...author} />, {dateTime(sentAt)}. Оплата подтверждена.
		</p>
	</>
)

const Result = ({ client, trainer, shown, showFace, answeredAt }: TResultItem) => (
	<div className='grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]'>
		{shown.photos.length > 0 && (
			<div className='flex gap-2'>
				{shown.photos.map((path, index) => (
					<a
						key={path}
						href={mediaUrl(path)}
						target='_blank'
						rel='noreferrer'
					>
						<img
							src={mediaUrl(path)}
							alt={`Фото ${index ? 'после' : 'до'}. Нажмите, чтобы открыть полностью`}
							loading='lazy'
							className='h-56 w-40 rounded-xl border border-line object-cover'
						/>
					</a>
				))}
			</div>
		)}
		<div className='min-w-0'>
			<p>
				Ученик: <PersonLink {...client} />
			</p>
			<p>
				Тренер: <PersonLink {...trainer} />
			</p>
			<p className='mt-2'>
				В приложении увидят:{' '}
				<b>
					{[
						shown.name ?? 'имя скрыто',
						shown.weeks &&
							`${shown.weeks} ${plural(shown.weeks, 'неделя', 'недели', 'недель')} занятий`,
						shown.weight !== null && `вес ${changeText(shown.weight, 'кг')}`,
						shown.waist !== null && `талия ${changeText(shown.waist, 'см')}`
					]
						.filter(Boolean)
						.join(', ')}
				</b>
			</p>
			{shown.text && <p className='mt-1 whitespace-pre-line break-words'>«{shown.text}»</p>}
			<p className='mt-2 text-sm text-ink-soft'>
				Согласие получено {dateTime(answeredAt)}.{' '}
				{shown.photos.length > 0 &&
					(showFace
						? 'Лицо показывать можно.'
						: 'Лицо показывать нельзя: проверьте, что его не видно на фото.')}
			</p>
		</div>
	</div>
)
