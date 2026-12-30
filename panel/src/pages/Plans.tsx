import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { put } from '../api'
import { Missing } from '../forms'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit } from '../session'
import { LEVEL_NAMES, ago, money, nameOf, number, plural } from '../texts'
import type { TPlanKind, TPlanRow } from '../types'
import { Badge, Button, ButtonLink, PageHead, Pager, Person, SearchBox, Table, Tabs } from '../ui'

const FILTERS = {
	ALL: 'В каталоге',
	WAITING: 'На проверке',
	FITME: 'FIT.ME',
	TRAINER: 'Тренеров',
	FREE: 'Бесплатные',
	DRAFT: 'Черновики',
	HIDDEN: 'Скрытые'
}
type TFilter = keyof typeof FILTERS

export const PlanAccess = ({ plan, kind }: { plan: TPlanRow; kind: TPlanKind }) =>
	// План питания без цены добавляют себе только с Premium
	plan.isFree && kind === 'workout' ? (
		<Badge tone='green'>Бесплатно</Badge>
	) : plan.price ? (
		<Badge tone='blue'>{money(plan.price)}</Badge>
	) : (
		<Badge tone='grey'>Premium</Badge>
	)

export const PlanState = ({ plan }: { plan: TPlanRow }) =>
	plan.isHidden ? (
		<Badge tone='red'>Скрыто</Badge>
	) : plan.moderation === 'WAITING' ? (
		<Badge tone='yellow'>{plan.isPublic ? 'В каталоге, изменена' : 'Ждёт проверки'}</Badge>
	) : plan.isPublic ? (
		<Badge tone='green'>В каталоге</Badge>
	) : plan.moderation === 'REJECTED' ? (
		<Badge tone='red'>Отклонена</Badge>
	) : plan.audience !== 'ALL' ? (
		<Badge tone='grey'>{plan.audience === 'LINK' ? 'По ссылке' : 'Для учеников'}</Badge>
	) : (
		<Badge tone='yellow'>Черновик</Badge>
	)

const DAY = 24 * 3600_000

/** Тренеру обещан ответ в течение суток */
export const Waiting = ({ since }: { since: string | null }) =>
	since && Date.now() - new Date(since).getTime() > DAY ? (
		<Badge tone='red'>{ago(since)}, пора ответить</Badge>
	) : (
		<>{ago(since)}</>
	)

export const Plans = () => {
	const params = useParams()
	const navigate = useNavigate()
	const kind: TPlanKind = params.kind === 'nutrition' ? 'nutrition' : 'workout'
	const canEdit = useCanEdit('programs')
	return (
		<>
			<PageHead
				title='Программы'
				hint='Здесь то, что люди видят в каталоге. Личные программы людей сюда не попадают.'
				action={
					canEdit && (
						<ButtonLink
							look='main'
							to={`/plans/${kind}/new`}
						>
							{kind === 'workout' ? 'Составить программу' : 'Составить план питания'}
						</ButtonLink>
					)
				}
			/>
			<div className='mb-3'>
				<Tabs
					label='Вид'
					value={kind}
					onChange={value => navigate(`/plans/${value}`)}
					items={[
						{ value: 'workout', text: 'Тренировки' },
						{ value: 'nutrition', text: 'Планы питания' }
					]}
				/>
			</div>
			<List
				key={kind}
				kind={kind}
			/>
		</>
	)
}

const List = ({ kind }: { kind: TPlanKind }) => {
	const canEdit = useCanEdit('programs') && kind === 'workout'
	const { filter, searchTerm, page, change } = useList<TFilter>('ALL')
	const [chosen, setChosen] = useState<string[]>([])
	const { data, isLoading, isPlaceholderData, error } = usePage<TPlanRow, TFilter>(
		`/plans/${kind}`,
		{ filter, searchTerm },
		page
	)
	const setFree = useAction(
		(isFree: boolean) => put('/plans/workout/free', { ids: chosen, isFree }),
		'Доступ изменён',
		() => setChosen([])
	)
	const go = (values: Record<string, string>) => {
		// Выбранное на прежней странице не видно, поэтому выбор начинается заново
		setChosen([])
		change(values)
	}
	const count = chosen.length

	return (
		<>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Название'
					onChange={search => go({ search })}
				/>
				<Tabs
					label='Какие программы'
					value={filter}
					onChange={value => go({ filter: value })}
					items={Object.entries(FILTERS).map(([value, text]) => ({
						value: value as TFilter,
						text: kind === 'nutrition' && value === 'FREE' ? 'Входят в Premium' : text,
						count: data?.counts[value as TFilter]
					}))}
				/>
				{canEdit &&
					(count ? (
						<div className='sticky top-2 z-[5] flex flex-wrap items-center gap-2 rounded-2xl bg-ink p-3 text-white max-md:top-16'>
							<span className='mr-auto px-1'>
								Выбрано: {count} {plural(count, 'программа', 'программы', 'программ')}
							</span>
							<Button
								isBusy={setFree.isPending}
								onClick={() => setFree.mutate(true)}
							>
								Открыть бесплатно
							</Button>
							<Button
								isBusy={setFree.isPending}
								onClick={() => setFree.mutate(false)}
							>
								Только с Premium
							</Button>
						</div>
					) : (
						<p className='text-sm text-ink-soft'>
							Отметьте программы FIT.ME, чтобы открыть их бесплатно или только с Premium. Цену
							программы тренера назначает сам тренер.
						</p>
					))}
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={searchTerm ? 'Ничего не нашли. Проверьте название.' : 'Здесь пока пусто.'}
				to={({ id }) => `/plans/${kind}/${id}`}
				columns={[
					{
						title: 'Название',
						cell: ({ title, banner, weeks, level, calories }) => (
							<Person
								name={nameOf(title)}
								avatar={banner}
								hint={
									[
										weeks && `${weeks} ${plural(weeks, 'неделя', 'недели', 'недель')}`,
										level && LEVEL_NAMES[level],
										calories && `${number(calories)} ккал`
									]
										.filter(Boolean)
										.join(', ') || null
								}
							/>
						)
					},
					{
						title: 'Автор',
						cell: ({ isFitMe, author }) => (isFitMe ? 'FIT.ME' : (author?.name ?? 'аккаунт удалён'))
					},
					{
						title: 'Доступ',
						cell: plan => (
							<PlanAccess
								plan={plan}
								kind={kind}
							/>
						)
					},
					{ title: 'Состояние', cell: plan => <PlanState plan={plan} /> },
					...(filter === 'WAITING'
						? [
								{
									title: 'Отправлена',
									cell: ({ moderationAt }: TPlanRow) => <Waiting since={moderationAt} />
								}
							]
						: []),
					{ title: 'Перевод', cell: ({ missing }) => <Missing languages={missing} /> },
					{ title: 'Добавили себе', cell: ({ people }) => number(people), isRight: true },
					...(canEdit
						? [
								{
									title: 'Выбрать',
									isRight: true,
									cell: ({ id, isFitMe, title }: TPlanRow) =>
										isFitMe ? (
											<label className='-m-3 inline-block cursor-pointer p-3'>
												<input
													type='checkbox'
													aria-label={`Выбрать «${nameOf(title)}»`}
													checked={chosen.includes(id)}
													onChange={({ target }) =>
														setChosen(previous =>
															target.checked
																? [...previous, id]
																: previous.filter(other => other !== id)
														)
													}
													className='block h-5 w-5 accent-accent'
												/>
											</label>
										) : (
											'—'
										)
								}
							]
						: [])
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => go({ page: String(next) })}
			/>
		</>
	)
}
