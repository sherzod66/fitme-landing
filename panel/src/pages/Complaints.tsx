import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { get, patch } from '../api'
import { PAGE_SIZE, useAction, useList } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { COMPLAINT_REASONS, dateTime, nameOf } from '../texts'
import type { TComplaint } from '../types'
import { Badge, Button, Card, Notice, PageHead, Skeleton, Tabs } from '../ui'

const LINK = 'font-semibold underline decoration-line underline-offset-4 hover:decoration-ink'

export const Complaints = () => {
	const { filter, page, change } = useList<'WAITING' | 'DONE'>('WAITING')
	const canEdit = useCanEdit('trainers')
	const { rights } = useStaff()
	const { data, error } = useQuery({
		queryKey: ['/complaints', filter, page],
		queryFn: () =>
			get<{ items: TComplaint[]; waiting: number; isHasMore: boolean }>('/complaints', {
				isResolved: String(filter === 'DONE'),
				take: PAGE_SIZE,
				skip: (page - 1) * PAGE_SIZE
			}),
		placeholderData: keepPreviousData
	})
	const resolve = useAction(
		({ id, isResolved }: TComplaint) => patch(`/complaints/${id}`, { isResolved: !isResolved }),
		filter === 'DONE' ? 'Жалоба снова ждёт решения' : 'Жалоба разобрана'
	)
	const person = ({ id, name, role }: { id: string; name: string; role?: string }) => {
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
	const content = ({ workoutPlan, nutritionPlan, title }: TComplaint) => {
		const plan = workoutPlan ?? nutritionPlan
		const kind = workoutPlan ? 'workout' : 'nutrition'
		return !plan || rights.programs === 'none' ? (
			<b>{nameOf(title)}</b>
		) : (
			<Link
				to={`/plans/${kind}/${plan.id}`}
				className={LINK}
			>
				{nameOf(title)}
			</Link>
		)
	}
	return (
		<>
			<PageHead
				title='Жалобы'
				hint='Жалобы на людей в чате и на программы. Сначала примите меры в карточке, потом отметьте жалобу разобранной.'
			/>
			<div className='mb-4'>
				<Tabs
					label='Какие жалобы'
					value={filter}
					onChange={value => change({ filter: value })}
					items={[
						{ value: 'WAITING', text: 'Ждут решения', count: data?.waiting },
						{ value: 'DONE', text: 'Разобранные' }
					]}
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
							<div className='flex flex-wrap items-start justify-between gap-3'>
								<div className='min-w-0'>
									<Badge tone='red'>{COMPLAINT_REASONS[item.reason] ?? item.reason}</Badge>
									<p className='mt-2'>
										{item.kind === 'CHAT'
											? 'Переписка с человеком: '
											: item.kind === 'WORKOUT_PLAN'
												? 'Программа: '
												: 'План питания: '}
										{item.kind === 'CHAT'
											? item.targetUser
												? person(item.targetUser)
												: 'аккаунт удалён'
											: content(item)}
									</p>
									{item.text && (
										<p className='mt-1 whitespace-pre-line break-words'>«{item.text}»</p>
									)}
									<p className='mt-2 text-sm text-ink-soft'>
										Автор жалобы: {person(item.author)}, {dateTime(item.createdAt)}
									</p>
								</div>
								{canEdit && (
									<Button
										look={item.isResolved ? 'plain' : 'main'}
										isBusy={resolve.isPending && resolve.variables.id === item.id}
										onClick={() => resolve.mutate(item)}
									>
										{item.isResolved ? 'Вернуть в работу' : 'Разобрано'}
									</Button>
								)}
							</div>
						</Card>
					))}
				</div>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					{filter === 'DONE' ? 'Разобранных жалоб пока нет.' : 'Новых жалоб нет.'}
				</p>
			)}
			{(page > 1 || data?.isHasMore) && (
				<div className='mt-4 flex justify-center gap-3'>
					<Button
						disabled={page === 1}
						onClick={() => change({ page: String(page - 1) })}
					>
						Новее
					</Button>
					<Button
						disabled={!data?.isHasMore}
						onClick={() => change({ page: String(page + 1) })}
					>
						Старше
					</Button>
				</div>
			)}
		</>
	)
}
