import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { post } from '../api'
import { Left, StaffSelect } from '../crm/shared'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { TASK_RESULTS, dateTime, fromInput, plural, toInput } from '../texts'
import type { TTaskRow } from '../types'
import { Button, Dialog, Field, PageHead, Pager, Person, SearchBox, Table, Tabs } from '../ui'

import { DeadlinesDialog } from './Deadlines'

type TFilter = 'ALL' | 'MINE' | 'TRAINERS' | 'COMPLAINTS' | 'CLIENTS' | 'DONE'

export const taskTitle = ({ kind, title }: Pick<TTaskRow, 'kind' | 'title'>) =>
	kind === 'TRAINER_CHECK'
		? 'Тренер ждёт проверки'
		: kind === 'COMPLAINT'
			? 'Поступила жалоба'
			: (title ?? 'Задача')
export const taskText = ({ kind, text }: Pick<TTaskRow, 'kind' | 'text'>) =>
	kind === 'TRAINER_CHECK'
		? 'Посмотреть анкету и документы, одобрить или объяснить, что исправить.'
		: kind === 'COMPLAINT'
			? 'Прочитать жалобу, принять меры и отметить её разобранной.'
			: text

export const Tasks = () => {
	const staff = useStaff()
	const canCreate = useCanEdit('crm')
	const canSetDeadlines = useCanEdit('settings')
	const { filter, searchTerm, page, change } = useList<TFilter>('ALL')
	const [open, setOpen] = useState<'new' | 'deadlines' | null>(null)
	const { data, isLoading, isPlaceholderData, error } = usePage<TTaskRow, TFilter>(
		'/tasks',
		{ filter, searchTerm },
		page
	)
	const take = useAction((id: string) => post(`/tasks/${id}/take`), 'Задача ваша')
	const isDone = filter === 'DONE'
	const late = (data as { late?: number } | undefined)?.late ?? 0
	const canSee = (section: 'trainers' | 'crm') => staff.rights[section] === 'full'
	const tabs: [TFilter, string][] = [
		['ALL', 'Все'],
		['MINE', 'Мои'],
		...((canSee('trainers')
			? [
					['TRAINERS', 'Тренеры'],
					['COMPLAINTS', 'Жалобы']
				]
			: []) as [TFilter, string][]),
		...((canSee('crm') ? [['CLIENTS', 'Клиенты']] : []) as [TFilter, string][]),
		['DONE', 'Сделанные']
	]
	return (
		<>
			<PageHead
				title='Задачи'
				hint={
					late
						? `Срок вышел у ${late} ${plural(late, 'задачи. Она стоит первой.', 'задач. Они стоят первыми.', 'задач. Они стоят первыми.')}`
						: 'Всё, что ждёт решения человека. Сверху то, что нужно сделать раньше.'
				}
				action={
					<div className='flex flex-wrap gap-2'>
						{canSetDeadlines && (
							<Button onClick={() => setOpen('deadlines')}>Сроки и ИИ-помощник</Button>
						)}
						{canCreate && (
							<Button
								look='main'
								onClick={() => setOpen('new')}
							>
								<Plus size={18} />
								Новая задача
							</Button>
						)}
					</div>
				}
			/>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Имя человека или название задачи'
					onChange={search => change({ search })}
				/>
				<Tabs
					label='Какие задачи'
					value={filter}
					onChange={value => change({ filter: value })}
					items={tabs.map(([value, text]) => ({
						value,
						text,
						count: value === 'DONE' ? undefined : data?.counts[value]
					}))}
				/>
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm
						? 'Таких задач нет.'
						: isDone
							? 'Сделанных задач пока нет.'
							: 'Всё сделано: новых задач нет.'
				}
				to={({ id }) => `/tasks/${id}`}
				columns={[
					{
						title: 'Что случилось',
						cell: task => (
							<>
								<span className='block'>{taskTitle(task)}</span>
								<span className='block text-sm font-normal text-ink-soft'>{taskText(task)}</span>
							</>
						)
					},
					{
						title: 'О ком',
						cell: ({ user }) =>
							user ? (
								<Person
									name={user.name}
									avatar={user.avatar}
									hint={user.phoneNumber}
								/>
							) : (
								'—'
							)
					},
					isDone
						? {
								title: 'Итог',
								cell: ({ result, doneAt }) => (
									<>
										{result && TASK_RESULTS[result]}
										<span className='block text-sm text-ink-soft'>{dateTime(doneAt)}</span>
									</>
								)
							}
						: { title: 'Срок', cell: ({ dueAt }) => <Left until={dueAt} /> },
					{
						title: 'Кто занимается',
						cell: task =>
							isDone ? (
								(task.doneBy?.name ?? '—')
							) : task.staff ? (
								task.staff.id === staff.id ? (
									<b>вы</b>
								) : (
									task.staff.name
								)
							) : (
								<Button
									className='whitespace-nowrap'
									isBusy={take.isPending && take.variables === task.id}
									onClick={() => take.mutate(task.id)}
								>
									Взять себе
								</Button>
							)
					}
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
			{open === 'new' && <NewTask onClose={() => setOpen(null)} />}
			{open === 'deadlines' && <DeadlinesDialog onClose={() => setOpen(null)} />}
		</>
	)
}

/** Задача вручную: о человеке, если открыта из его карточки, или обычное поручение */
export const NewTask = ({
	user,
	onClose
}: {
	user?: { id: string; name: string }
	onClose: () => void
}) => {
	const navigate = useNavigate()
	const [form, setForm] = useState(() => ({
		title: '',
		text: '',
		staffId: '',
		dueAt: toInput(new Date(Date.now() + 24 * 3600_000))
	}))
	const set = (values: Partial<typeof form>) => setForm(old => ({ ...old, ...values }))
	const save = useAction(
		() =>
			post<{ id: string }>('/tasks', {
				title: form.title,
				text: form.text || undefined,
				staffId: form.staffId || undefined,
				userId: user?.id,
				dueAt: fromInput(form.dueAt)
			}),
		'Задача создана',
		({ id }) => navigate(`/tasks/${id}`)
	)
	return (
		<Dialog
			title={user ? `Задача о человеке: ${user.name}` : 'Новая задача'}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<Field label='Что сделать'>
					{id => (
						<input
							id={id}
							required
							minLength={3}
							maxLength={150}
							value={form.title}
							onChange={({ target }) => set({ title: target.value })}
							className='input'
						/>
					)}
				</Field>
				<Field
					label='Подробности'
					hint='Необязательно.'
				>
					{id => (
						<textarea
							id={id}
							rows={3}
							maxLength={1000}
							value={form.text}
							onChange={({ target }) => set({ text: target.value })}
							className='input'
						/>
					)}
				</Field>
				<Field
					label='Сделать до'
					hint='По ташкентскому времени.'
				>
					{id => (
						<input
							id={id}
							type='datetime-local'
							required
							value={form.dueAt}
							onChange={({ target }) => set({ dueAt: target.value })}
							className='input'
						/>
					)}
				</Field>
				<div>
					<p className='mb-1.5 text-sm font-semibold'>Кто займётся</p>
					<StaffSelect
						section='crm'
						label='Кто займётся'
						value={form.staffId}
						onChange={staffId => set({ staffId })}
					/>
				</div>
				<div className='flex justify-end gap-2'>
					<Button
						type='submit'
						look='main'
						isBusy={save.isPending}
					>
						Создать задачу
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
