import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, post, remove } from '../api'
import { PAGE_SIZE, useAction, useDelayed, useList, usePage } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { ago, change as changeText, nameOf, number } from '../texts'
import type { TMarathonFull, TMember, TMemberTab, TMembersPage, TSmallPerson } from '../types'
import { Button, Dialog, Field, Notice, Pager, Person, SearchBox, Table, Tabs } from '../ui'

import { GOALS } from './shared'

const COLUMNS = { workouts: 'Тренировки', food: 'Питание', body: 'Замеры', other: 'Остальное' }
type TGroup = keyof typeof COLUMNS
const EMPTY: Record<TMemberTab, string> = {
	JOINED: 'Пока никто не записался.',
	REQUESTED: 'Новых заявок нет.',
	LEFT: 'Никто не вышел.'
}
const LEFT: Record<string, string> = {
	LEFT: 'вышел сам',
	REMOVED: 'исключён',
	REFUNDED: 'деньги возвращены или участие отменено'
}

export const Members = ({ marathon }: { marathon: TMarathonFull }) => {
	const { filter, searchTerm, page, change } = useList<TMemberTab>('JOINED')
	const canEdit = useCanEdit('marathons')
	const { rights } = useStaff()
	const [isAdding, setIsAdding] = useState(false)
	const [removed, setRemoved] = useState<TMember | null>(null)
	const path = `/marathons/${marathon.id}/members`
	const isLive = ['JOINING', 'SOON', 'RUNNING'].includes(marathon.phase)
	const { data, isLoading, isPlaceholderData, error } = useQuery({
		queryKey: [path, filter, searchTerm, page],
		queryFn: () =>
			get<TMembersPage>(path, {
				status: filter,
				search: searchTerm,
				take: PAGE_SIZE,
				skip: (page - 1) * PAGE_SIZE
			}),
		placeholderData: keepPreviousData
	})
	const decide = useAction(
		({ id, isAccepted }: { id: string; isAccepted: boolean }) =>
			post(`${path}/${id}/decision`, { isAccepted }),
		'Решение сохранено'
	)
	const exclude = useAction(
		(id: string) => remove(`${path}/${id}`),
		'Участник исключён',
		() => setRemoved(null)
	)
	const groups = (Object.keys(COLUMNS) as TGroup[]).filter(key => data?.total[key])
	return (
		<>
			<div className='mb-4 grid gap-3'>
				<Tabs
					label='Какие участники'
					value={filter}
					onChange={value => change({ filter: value })}
					items={[
						{ value: 'JOINED', text: 'Участвуют' },
						...(marathon.isByRequest ? [{ value: 'REQUESTED' as const, text: 'Заявки' }] : []),
						{ value: 'LEFT', text: 'Вышли' }
					]}
				/>
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<SearchBox
						value={searchTerm}
						placeholder='Имя'
						onChange={search => change({ search })}
					/>
					{canEdit && isLive && rights.users !== 'none' && (
						<Button onClick={() => setIsAdding(true)}>Добавить без оплаты</Button>
					)}
				</div>
			</div>
			<Table<TMember>
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={searchTerm ? 'Никого не нашли.' : EMPTY[filter]}
				to={({ id }) => (canEdit && filter === 'JOINED' ? `${path}/${id}` : null)}
				columns={[
					{
						title: 'Участник',
						cell: ({ person, package: chosen, stream, note }) => (
							<Person
								name={person.name}
								avatar={person.avatar}
								hint={[
									marathon.packages.length > 1 && nameOf(chosen.name),
									marathon.streams.length > 1 && GOALS[stream.goal],
									filter === 'REQUESTED' && note
								]
									.filter(Boolean)
									.join(' · ')}
							/>
						)
					},
					...(filter === 'JOINED'
						? [
								{ title: 'Баллы', cell: ({ points }: TMember) => number(points), isRight: true },
								...groups.map(key => ({
									title: COLUMNS[key],
									cell: ({ groups: done, package: chosen }: TMember) =>
										chosen.isViewer ? '—' : `${done[key] ?? 0} из ${data!.total[key]}`,
									isRight: true
								})),
								{ title: 'Пропуски', cell: ({ misses }: TMember) => misses, isRight: true },
								{
									title: 'Вес',
									cell: ({ weightChange }: TMember) =>
										weightChange === null
											? '—'
											: weightChange
												? changeText(weightChange, 'кг')
												: 'без изменений',
									isRight: true
								},
								{
									title: 'Последний отчёт',
									cell: ({ lastReportAt }: TMember) => ago(lastReportAt)
								},
								...(canEdit && isLive
									? [
											{
												title: 'Действия',
												cell: (member: TMember) =>
													member.person.id !== marathon.ownerId && (
														<Button
															look='danger'
															onClick={() => setRemoved(member)}
														>
															Исключить
														</Button>
													)
											}
										]
									: [])
							]
						: filter === 'REQUESTED'
							? [
									{ title: 'Заявка', cell: ({ createdAt }: TMember) => ago(createdAt) },
									...(canEdit
										? [
												{
													title: 'Решение',
													cell: ({ id }: TMember) => (
														<span className='flex flex-wrap gap-2 max-md:justify-end'>
															<Button
																look='main'
																disabled={decide.isPending}
																onClick={() => decide.mutate({ id, isAccepted: true })}
															>
																Принять
															</Button>
															<Button
																disabled={decide.isPending}
																onClick={() => decide.mutate({ id, isAccepted: false })}
															>
																Отклонить
															</Button>
														</span>
													)
												}
											]
										: [])
								]
							: [{ title: 'Почему', cell: ({ status }: TMember) => LEFT[status] ?? status }])
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
			{isAdding && (
				<AddMember
					marathon={marathon}
					onClose={() => setIsAdding(false)}
				/>
			)}
			{removed && (
				<Dialog
					title={`Исключить: ${removed.person.name}?`}
					onClose={() => setRemoved(null)}
				>
					<p className='mb-4 text-ink-soft'>
						{marathon.phase === 'RUNNING'
							? 'Человек больше не увидит ленту и задания. Деньги после старта сами не возвращаются: если нужно, верните их в разделе «Оплата».'
							: 'Человек больше не увидит марафон, а деньги за участие вернутся на карту.'}
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setRemoved(null)}>Отмена</Button>
						<Button
							look='danger'
							isBusy={exclude.isPending}
							onClick={() => exclude.mutate(removed.id)}
						>
							Исключить
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}

const AddMember = ({ marathon, onClose }: { marathon: TMarathonFull; onClose: () => void }) => {
	const { packages, streams } = marathon
	const [term, setTerm] = useState('')
	const [person, setPerson] = useState<TSmallPerson | null>(null)
	const [packageId, setPackageId] = useState(packages[0].id)
	const [streamId, setStreamId] = useState(streams[0].id)
	const searchTerm = useDelayed(term.trim())
	const { data, error } = usePage<TSmallPerson & { email: string }>('/users', { searchTerm }, 1)
	const add = useAction(
		() => post(`/marathons/${marathon.id}/members`, { userId: person?.id, packageId, streamId }),
		'Участник добавлен',
		onClose
	)
	return (
		<Dialog
			title='Добавить участника'
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (person && !add.isPending) add.mutate(undefined)
				}}
			>
				<p className='text-ink-soft'>
					Человек участвует бесплатно и сразу получит уведомление. Запись останется в журнале.
				</p>
				{person ? (
					<div className='flex items-center justify-between gap-3'>
						<Person
							name={person.name}
							avatar={person.avatar}
						/>
						<Button onClick={() => setPerson(null)}>Другой</Button>
					</div>
				) : (
					<div>
						<Field label='Кого добавить'>
							{id => (
								<input
									id={id}
									type='search'
									placeholder='Имя, телефон или почта'
									value={term}
									onChange={({ target }) => setTerm(target.value)}
									className='input'
								/>
							)}
						</Field>
						{error && <Notice>{error.message}</Notice>}
						{searchTerm && data && (
							<ul className='mt-2 max-h-60 overflow-y-auto'>
								{data.items.map(item => (
									<li key={item.id}>
										<button
											type='button'
											onClick={() => setPerson(item)}
											className='w-full rounded-xl px-2 py-2 text-left hover:bg-ground'
										>
											<Person
												name={item.name}
												avatar={item.avatar}
												hint={item.email}
											/>
										</button>
									</li>
								))}
								{!data.items.length && (
									<li className='py-4 text-center text-ink-soft'>Никого не нашли.</li>
								)}
							</ul>
						)}
					</div>
				)}
				{packages.length > 1 && (
					<Field label='Пакет'>
						{id => (
							<select
								id={id}
								value={packageId}
								onChange={({ target }) => setPackageId(target.value)}
								className='input'
							>
								{packages.map(item => (
									<option
										key={item.id}
										value={item.id}
									>
										{nameOf(item.name)}
									</option>
								))}
							</select>
						)}
					</Field>
				)}
				{streams.length > 1 && (
					<Field label='Поток'>
						{id => (
							<select
								id={id}
								value={streamId}
								onChange={({ target }) => setStreamId(target.value)}
								className='input'
							>
								{streams.map(item => (
									<option
										key={item.id}
										value={item.id}
									>
										{GOALS[item.goal]}
									</option>
								))}
							</select>
						)}
					</Field>
				)}
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!person}
						isBusy={add.isPending}
					>
						Добавить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
