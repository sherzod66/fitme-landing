import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { useParams } from 'react-router-dom'

import { get, post, put } from '../api'
import {
	CallLink,
	Chips,
	ClientLink,
	History,
	Left,
	StaffSelect,
	StepList,
	Talk,
	premiumText,
	slotsOf
} from '../crm/shared'
import { useAction } from '../hooks'
import { useStaff } from '../session'
import {
	CONTACTS,
	GOALS,
	LANGUAGES,
	TASK_RESULTS,
	ago,
	dateTime,
	fromInput,
	nameOf,
	toInput
} from '../texts'
import type { TContact, TTaskCard, TTaskResult } from '../types'
import {
	Badge,
	Button,
	ButtonLink,
	Card,
	Dialog,
	Facts,
	Field,
	Notice,
	PageHead,
	Skeleton
} from '../ui'

import { taskText, taskTitle } from './Tasks'
import { WriteDialog } from './WriteDialog'

type TOpen = 'finish' | 'postpone' | 'note' | 'write'

export const TaskCard = () => {
	const { id = '' } = useParams()
	const me = useStaff()
	const [open, setOpen] = useState<TOpen | null>(null)
	const { data: task, error } = useQuery({
		queryKey: ['/tasks', id],
		queryFn: () => get<TTaskCard>(`/tasks/${id}`)
	})
	const take = useAction(() => post(`/tasks/${id}/take`), 'Задача ваша')
	const release = useAction(() => post(`/tasks/${id}/release`), 'Задача снова свободна')
	const assign = useAction(
		(staffId: string) => put(`/tasks/${id}/staff`, { staffId }),
		'Задача передана'
	)
	const back = { to: '/tasks', text: 'Задачи' }
	if (error)
		return (
			<>
				<PageHead
					title='Задача'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!task) return <Skeleton />

	const { user, person, script } = task
	const isOpen = task.status === 'OPEN'
	const isSenior = me.position === 'SUPER_ADMIN' || me.position === 'ADMIN'
	const isMine = task.staff?.id === me.id
	const canAct = isOpen && (isMine || isSenior || !task.staff)
	// Такую задачу закрывает решение по анкете или жалобе
	const decision =
		task.kind === 'TRAINER_CHECK' && user
			? { to: `/trainers/${user.id}`, text: 'Открыть анкету тренера' }
			: task.kind === 'COMPLAINT'
				? { to: '/complaints', text: 'Открыть жалобы' }
				: null
	const close = () => setOpen(null)
	return (
		<>
			<PageHead
				title={taskTitle(task)}
				hint={taskText(task)}
				back={back}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<div className='grid min-w-0 gap-4'>
					{user && person && (
						<Card title='О ком'>
							<Facts
								items={[
									['Имя', <ClientLink client={user} />],
									['Телефон', <CallLink phone={user.phoneNumber} />],
									['Говорит на языке', LANGUAGES[user.language] ?? user.language],
									['Premium', premiumText(person.premium)],
									...((person.questionnaire
										? [['Цель', GOALS[person.questionnaire.goal]]]
										: []) as [string, ReactNode][]),
									...((person.onboarding
										? [
												[
													'Знакомство с FIT.ME',
													`${person.onboarding.done} из ${person.onboarding.total} шагов`
												]
											]
										: []) as [string, ReactNode][]),
									...((person.onboarding?.next
										? [['Остановился на шаге', nameOf(person.onboarding.next)]]
										: []) as [string, ReactNode][]),
									['Последний вход', ago(person.lastSeenAt)]
								]}
							/>
						</Card>
					)}
					{script?.kind === 'TALK' && (
						<Card title={`Разговор: ${script.name}`}>
							<Talk
								steps={script.content.steps}
								language={user?.language}
								slots={user ? slotsOf(user.name, me.name, person?.premium ?? null) : undefined}
							/>
						</Card>
					)}
					{task.steps.length > 0 && (
						<Card title='Что уже сделано'>
							<StepList steps={task.steps} />
						</Card>
					)}
					{task.history.length > 0 && (
						<Card title='Прежние задачи об этом человеке'>
							<History tasks={task.history} />
						</Card>
					)}
				</div>
				<Card className='max-lg:order-first lg:sticky lg:top-4'>
					<div className='grid gap-4'>
						<Facts
							items={[
								[
									'Статус',
									isOpen ? (
										<Left until={task.dueAt} />
									) : (
										<Badge tone={task.status === 'DONE' ? 'green' : 'grey'}>
											{task.result ? TASK_RESULTS[task.result] : 'Закрыта'}
										</Badge>
									)
								],
								isOpen ? ['Сделать до', dateTime(task.dueAt)] : ['Закрыта', dateTime(task.doneAt)],
								['Создана', dateTime(task.createdAt)],
								...((isSenior && isOpen
									? []
									: [['Кто занимается', (isOpen ? task.staff : task.doneBy)?.name ?? 'никто']]) as [
									string,
									ReactNode
								][])
							]}
						/>
						{isSenior && isOpen && (
							<div>
								<p className='mb-1.5 text-sm font-semibold'>Кто занимается</p>
								<StaffSelect
									section={task.section === 'trainers' ? 'trainers' : 'crm'}
									label='Кто занимается'
									value={task.staff?.id ?? ''}
									onChange={assign.mutate}
								/>
							</div>
						)}
						{canAct && (
							<div className='grid gap-2'>
								{!task.staff && (
									<Button
										look={decision ? 'plain' : 'main'}
										isBusy={take.isPending}
										onClick={() => take.mutate(undefined)}
									>
										Взять себе
									</Button>
								)}
								{decision ? (
									<ButtonLink
										to={decision.to}
										look='main'
									>
										{decision.text}
									</ButtonLink>
								) : (
									<>
										<Button
											look={task.staff ? 'main' : 'plain'}
											onClick={() => setOpen('finish')}
										>
											Завершить
										</Button>
										<Button onClick={() => setOpen('postpone')}>Перенести</Button>
										<Button onClick={() => setOpen('note')}>Добавить запись</Button>
										{user && me.rights.crm === 'full' && (
											<Button onClick={() => setOpen('write')}>Написать в приложение</Button>
										)}
									</>
								)}
								{isMine && (
									<Button
										isBusy={release.isPending}
										onClick={() => release.mutate(undefined)}
									>
										Отказаться от задачи
									</Button>
								)}
							</div>
						)}
						{isOpen && !canAct && (
							<p className='text-sm text-ink-soft'>
								Задачу ведёт другой сотрудник. Передать её может админ.
							</p>
						)}
					</div>
				</Card>
			</div>
			{open === 'write' && user ? (
				<WriteDialog
					user={user}
					onClose={close}
				/>
			) : (
				open &&
				open !== 'write' && (
					<StepDialog
						id={id}
						kind={open}
						hasPerson={!!user}
						onClose={close}
					/>
				)
			)}
		</>
	)
}

const TITLES = { finish: 'Завершить задачу', postpone: 'Перенести задачу', note: 'Новая запись' }

const StepDialog = ({
	id,
	kind,
	hasPerson,
	onClose
}: {
	id: string
	kind: keyof typeof TITLES
	hasPerson: boolean
	onClose: () => void
}) => {
	const [contact, setContact] = useState<TContact | null>(null)
	const [result, setResult] = useState<TTaskResult | null>(null)
	const [text, setText] = useState('')
	const [dueAt, setDueAt] = useState(() => toInput(new Date(Date.now() + 24 * 3600_000)))
	const save = useAction(
		() => {
			const step = { contact: contact ?? undefined, text: text.trim() || undefined }
			return kind === 'finish'
				? post(`/tasks/${id}/finish`, { ...step, result })
				: kind === 'postpone'
					? post(`/tasks/${id}/postpone`, { ...step, dueAt: fromInput(dueAt) })
					: post(`/tasks/${id}/steps`, step)
		},
		kind === 'finish' ? 'Задача закрыта' : kind === 'postpone' ? 'Срок перенесён' : 'Записано',
		onClose
	)
	const isReady =
		kind === 'finish' ? !!result : kind === 'postpone' ? !!dueAt : !!contact || !!text.trim()
	return (
		<Dialog
			title={TITLES[kind]}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (isReady) save.mutate(undefined)
				}}
			>
				{kind === 'finish' && (
					<div>
						<p className='mb-1.5 text-sm font-semibold'>Чем закончилось</p>
						<Chips
							label='Чем закончилось'
							items={TASK_RESULTS}
							value={result}
							onChange={setResult}
						/>
					</div>
				)}
				{hasPerson && (
					<div>
						<p className='mb-1.5 text-sm font-semibold'>Как связались</p>
						<Chips
							label='Как связались'
							items={CONTACTS}
							value={contact}
							onChange={value => setContact(value === contact ? null : value)}
						/>
					</div>
				)}
				{kind === 'postpone' && (
					<Field
						label='Вернуться к задаче'
						hint='По ташкентскому времени.'
					>
						{field => (
							<input
								id={field}
								type='datetime-local'
								required
								value={dueAt}
								onChange={({ target }) => setDueAt(target.value)}
								className='input'
							/>
						)}
					</Field>
				)}
				<Field
					label='Что узнали'
					hint='Увидят коллеги, когда будут говорить с человеком в следующий раз.'
				>
					{field => (
						<textarea
							id={field}
							rows={4}
							maxLength={1000}
							value={text}
							onChange={({ target }) => setText(target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!isReady}
						isBusy={save.isPending}
					>
						{kind === 'finish' ? 'Завершить' : kind === 'postpone' ? 'Перенести' : 'Сохранить'}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
