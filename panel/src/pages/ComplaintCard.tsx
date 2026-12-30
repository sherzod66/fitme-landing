import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { type ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { get, mediaUrl, patch, post } from '../api'
import { LINK } from '../crm/shared'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import {
	COMPLAINT_REASONS,
	DECISIONS,
	MARATHON_SUBJECTS,
	ago,
	date,
	dateTime,
	days as daysText,
	money,
	nameOf
} from '../texts'
import type { TChatLine, TComplaintCard, TDecision } from '../types'
import { Badge, Button, Card, Dialog, Facts, Field, Notice, PageHead, Skeleton } from '../ui'

const STATES = {
	ACTIVE: 'идёт',
	FINISHED: 'закончилось',
	STOPPED: 'остановлено раньше срока',
	REFUNDED: 'деньги возвращены'
}

export const ComplaintCard = () => {
	const { id = '' } = useParams()
	const { rights, position } = useStaff()
	const canEdit = useCanEdit('trainers')
	const [decision, setDecision] = useState<TDecision | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/complaints', id],
		queryFn: () => get<TComplaintCard>(`/complaints/${id}`)
	})
	const reopen = useAction(
		() => patch(`/complaints/${id}`, { isResolved: false }),
		'Жалоба снова ждёт решения'
	)
	const back = { to: '/complaints', text: 'Жалобы' }
	if (error)
		return (
			<>
				<PageHead
					title='Жалоба'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!data) return <Skeleton />

	const { author, targetUser, trainerId, coachings, workoutPlan, nutritionPlan } = data
	const plan = workoutPlan ?? nutritionPlan
	const person = ({ id: personId, name, role }: { id: string; name: string; role: string }) => {
		const section = role === 'TRAINER' ? 'trainers' : 'users'
		return rights[section] === 'none' ? (
			name
		) : (
			<Link
				to={`/${section}/${personId}`}
				className={LINK}
			>
				{name}
			</Link>
		)
	}
	const isActive = coachings.some(({ status }) => status === 'ACTIVE')
	const decisions = (Object.keys(DECISIONS) as TDecision[]).filter(
		item => item === 'SOLVED' || item === 'DECLINED' || (isActive && position !== 'MODERATOR')
	)
	return (
		<>
			<PageHead
				title={COMPLAINT_REASONS[data.reason] ?? 'Жалоба'}
				hint={`Получена ${dateTime(data.createdAt)}`}
				back={back}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<div className='grid min-w-0 gap-4'>
					<Card title='Что случилось'>
						{data.text && <p className='mb-4 whitespace-pre-line break-words'>«{data.text}»</p>}
						<Facts
							items={[
								['Автор', person(author)],
								...(data.marathon
									? ([
											[
												'Марафон',
												rights.marathons === 'none' ? (
													nameOf(data.marathon.name)
												) : (
													<Link
														to={`/marathons/${data.marathon.id}`}
														className={LINK}
													>
														{nameOf(data.marathon.name)}
													</Link>
												)
											]
										] as [string, ReactNode][])
									: []),
								plan
									? [
											workoutPlan ? 'Программа' : 'План питания',
											rights.programs === 'none' ? (
												nameOf(data.title)
											) : (
												<Link
													to={`/plans/${workoutPlan ? 'workout' : 'nutrition'}/${plan.id}`}
													className={LINK}
												>
													{nameOf(data.title)}
												</Link>
											)
										]
									: ['На кого', targetUser ? person(targetUser) : 'аккаунт удалён'],
								...(targetUser
									? ([['Другие жалобы на этого человека', data.others || 'нет']] as [
											string,
											string
										][])
									: []),
								...(data.hasChat
									? ([
											['Тренер писал', data.trainerWroteAt ? ago(data.trainerWroteAt) : 'ни разу'],
											['Ученик писал', data.clientWroteAt ? ago(data.clientWroteAt) : 'ни разу']
										] as [string, string][])
									: [])
							]}
						/>
					</Card>
					{MARATHON_SUBJECTS[data.kind] && (
						<Subject
							complaint={data}
							canEdit={canEdit && !data.isResolved}
						/>
					)}
					{trainerId && (
						<Card title='Занятия с тренером'>
							{coachings.length ? (
								<ul className='divide-y divide-line'>
									{coachings.map(item => (
										<li
											key={item.id}
											className='py-3 first:pt-0 last:pb-0'
										>
											<p className='font-semibold'>{item.service?.name ?? 'Услуга удалена'}</p>
											<p className='text-sm text-ink-soft'>
												{date(item.startsAt)} – {date(item.endsAt)}, {STATES[item.status]}
											</p>
											{item.payment && (
												<p className='text-sm'>
													{rights.payments === 'none' ? (
														<>Оплачено: {money(item.payment.amount)}</>
													) : (
														<Link
															to={`/money/payments/${item.payment.id}`}
															className={LINK}
														>
															Платёж № {item.payment.number}, {money(item.payment.amount)}
														</Link>
													)}
												</p>
											)}
										</li>
									))}
								</ul>
							) : (
								<p className='text-ink-soft'>Оплаченных занятий у этих людей не было.</p>
							)}
						</Card>
					)}
					{data.hasChat && canEdit && <Chat complaint={data} />}
				</div>
				<Card title='Решение'>
					{data.isResolved ? (
						<div className='grid gap-3'>
							<p>
								<b>{data.decision ? DECISIONS[data.decision].done : 'Жалоба разобрана'}</b>
								{data.resolvedAt && (
									<span className='block text-sm text-ink-soft'>{dateTime(data.resolvedAt)}</span>
								)}
							</p>
							{data.answer && (
								<p className='whitespace-pre-line break-words'>Ответ автору: «{data.answer}»</p>
							)}
							{canEdit && (
								<Button
									isBusy={reopen.isPending}
									onClick={() => reopen.mutate(undefined)}
								>
									Вернуть в работу
								</Button>
							)}
						</div>
					) : canEdit ? (
						<div className='grid gap-2'>
							{decisions.map(item => (
								<Button
									key={item}
									look={item === 'STOPPED' ? 'danger' : item === decisions[0] ? 'main' : 'plain'}
									onClick={() => setDecision(item)}
								>
									{DECISIONS[item].button}
								</Button>
							))}
							{isActive && position === 'MODERATOR' && (
								<p className='text-sm text-ink-soft'>
									Продлить или остановить занятия может админ.
								</p>
							)}
						</div>
					) : (
						<p className='text-ink-soft'>Решает модератор, админ или супер-админ.</p>
					)}
				</Card>
			</div>
			{decision && (
				<Decide
					id={id}
					decision={decision}
					onClose={() => setDecision(null)}
				/>
			)}
		</>
	)
}

const Decide = ({
	id,
	decision,
	onClose
}: {
	id: string
	decision: TDecision
	onClose: () => void
}) => {
	const { button, text } = DECISIONS[decision]
	const [days, setDays] = useState('7')
	const [answer, setAnswer] = useState('')
	const isExtended = decision === 'EXTENDED'
	const count = Number(days)
	const isReady = !isExtended || (Number.isInteger(count) && count >= 1 && count <= 60)
	const save = useAction(
		() =>
			post(`/complaints/${id}/decision`, {
				decision,
				...(isExtended && { days: count }),
				...(answer.trim() && { answer: answer.trim() })
			}),
		'Решение сохранено',
		onClose
	)
	return (
		<Dialog
			title={`${button}?`}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (isReady && !save.isPending) save.mutate(undefined)
				}}
			>
				<p className='text-ink-soft'>{text}</p>
				{isExtended && (
					<Field
						label='На сколько дней'
						hint='От 1 до 60.'
					>
						{fieldId => (
							<input
								id={fieldId}
								inputMode='numeric'
								value={days}
								onChange={event => setDays(event.target.value.replace(/\D/g, '').slice(0, 2))}
								className='input'
							/>
						)}
					</Field>
				)}
				<Field
					label='Сообщение автору жалобы'
					hint='Придёт в раздел «Поддержка» в приложении. Можно оставить пустым.'
				>
					{fieldId => (
						<textarea
							id={fieldId}
							rows={4}
							maxLength={1000}
							value={answer}
							onChange={event => setAnswer(event.target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex flex-wrap justify-end gap-2'>
					<Button onClick={onClose}>Отмена</Button>
					<Button
						type='submit'
						look={decision === 'STOPPED' ? 'danger' : 'main'}
						isBusy={save.isPending}
						disabled={!isReady}
					>
						{isExtended && isReady ? `Продлить на ${daysText(count)}` : button}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}

/** Слова сохранены в самой жалобе, поэтому видны, даже если автор уже всё удалил */
const Subject = ({ complaint, canEdit }: { complaint: TComplaintCard; canEdit: boolean }) => {
	const erase = useAction(() => post(`/complaints/${complaint.id}/erase`), 'Удалено у всех')
	return (
		<Card title={`${MARATHON_SUBJECTS[complaint.kind]} в марафоне`}>
			<p className='whitespace-pre-line break-words'>
				{complaint.title ? `«${nameOf(complaint.title)}»` : 'Без текста: только фото или видео.'}
			</p>
			{canEdit && (
				<div className='mt-4'>
					<Button
						look='danger'
						disabled={erase.isSuccess}
						isBusy={erase.isPending}
						onClick={() => erase.mutate(undefined)}
					>
						{erase.isSuccess ? 'Удалено' : 'Удалить у всех'}
					</Button>
				</div>
			)}
		</Card>
	)
}

/** Переписка закрыта, пока сотрудник не подтвердит, что она нужна для решения */
const Chat = ({ complaint }: { complaint: TComplaintCard }) => {
	const [isSure, setIsSure] = useState(false)
	const { id, trainerId, author, targetUser } = complaint
	const open = useAction(() => post<TChatLine[]>(`/complaints/${id}/chat`))
	const nameById = (senderId: string) =>
		senderId === author.id ? author.name : (targetUser?.name ?? 'Собеседник')
	if (!open.data)
		return (
			<Card title='Переписка'>
				<p className='mb-3 text-ink-soft'>
					Личную переписку открывают, только чтобы разобрать жалобу. Запись об этом останется в
					журнале.
				</p>
				<Check
					value={isSure}
					onChange={setIsSure}
				>
					Без переписки решение не принять
				</Check>
				<div className='mt-3'>
					<Button
						disabled={!isSure}
						isBusy={open.isPending}
						onClick={() => open.mutate(undefined)}
					>
						Открыть переписку
					</Button>
				</div>
			</Card>
		)
	return (
		<Card title='Переписка'>
			{open.data.length ? (
				<ul className='grid max-h-[70vh] gap-2 overflow-y-auto'>
					{open.data.map(({ id: messageId, senderId, text, media, createdAt }) => (
						<li
							key={messageId}
							className={clsx(
								'max-w-[85%] rounded-xl px-3 py-2',
								senderId === trainerId ? 'justify-self-end bg-accent/10' : 'bg-line/40'
							)}
						>
							<p className='text-sm text-ink-soft'>
								{nameById(senderId)}, {dateTime(createdAt)}
							</p>
							{text && <p className='whitespace-pre-line break-words'>{text}</p>}
							{media &&
								(media.kind === 'PHOTO' ? (
									<img
										src={mediaUrl(media.path)}
										alt='Фото из переписки'
										loading='lazy'
										className='mt-1 max-h-72 rounded-lg'
									/>
								) : media.kind === 'VOICE' ? (
									<audio
										controls
										preload='none'
										src={mediaUrl(media.path)}
										className='mt-1 max-w-full'
									/>
								) : (
									<video
										controls
										preload='metadata'
										src={mediaUrl(media.path)}
										className='mt-1 max-h-72 rounded-lg'
									/>
								))}
						</li>
					))}
				</ul>
			) : (
				<p className='text-ink-soft'>Сообщений нет.</p>
			)}
			{open.data.length >= 200 && (
				<p className='mt-2'>
					<Badge tone='grey'>Показаны последние 200 сообщений</Badge>
				</p>
			)}
		</Card>
	)
}
