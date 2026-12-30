import { useQuery, useQueryClient } from '@tanstack/react-query'
import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'

import { get, post, put } from '../api'
import { Earlier } from '../crm/Contacts'
import {
	CallLink,
	ClientLink,
	History,
	Left,
	StaffSelect,
	premiumText,
	slotsOf
} from '../crm/shared'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { LANGUAGES, TOPICS, ago, date, dateTime, fill } from '../texts'
import type { TReadyText, TTicketCard, TTicketMessage, TTopic } from '../types'
import { Badge, Button, Card, Facts, Notice, PageHead, Skeleton } from '../ui'

import { NewTask } from './Tasks'

const PLATFORMS: Record<string, string> = { ios: 'iPhone', android: 'Android' }

export const TicketCard = () => {
	const { id = '' } = useParams()
	const canEdit = useCanEdit('crm')
	const [isTaskOpen, setIsTaskOpen] = useState(false)
	const key = ['/tickets', id]
	const { data: ticket, error } = useQuery({
		queryKey: key,
		queryFn: () => get<TTicketCard>(`/tickets/${id}`),
		// Человек может ответить, пока страница открыта
		refetchInterval: 10_000
	})
	const assign = useAction(
		(staffId: string) => put(`/tickets/${id}/staff`, { staffId }),
		'Обращение передано'
	)
	const setTopic = useAction(
		(topic: string) => put(`/tickets/${id}/topic/${topic}`),
		'Тема изменена'
	)
	const close = useAction(() => post(`/tickets/${id}/close`), 'Обращение закрыто')
	const back = { to: '/tickets', text: 'Обращения' }
	if (error && !ticket)
		return (
			<>
				<PageHead
					title='Обращение'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!ticket) return <Skeleton />
	const { user } = ticket
	const isOpen = ticket.status === 'OPEN'
	return (
		<>
			<PageHead
				title={user.name}
				hint={`Обращение № ${ticket.number} от ${date(ticket.createdAt)}`}
				back={back}
				action={
					canEdit &&
					isOpen && (
						<Button
							isBusy={close.isPending}
							onClick={() => close.mutate(undefined)}
						>
							Закрыть обращение
						</Button>
					)
				}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<Card>
					<Messages
						messages={ticket.messages}
						readAt={ticket.userReadAt}
					/>
					{canEdit && (
						<Answer
							ticket={ticket}
							queryKey={key}
						/>
					)}
				</Card>
				<div className='grid min-w-0 gap-4'>
					<Card>
						<Facts
							items={[
								[
									'Статус',
									isOpen ? (
										ticket.dueAt ? (
											<Left until={ticket.dueAt} />
										) : (
											<Badge tone='green'>ответ дан</Badge>
										)
									) : (
										<Badge tone='grey'>Закрыто</Badge>
									)
								],
								...((ticket.rating ? [['Оценка', `${ticket.rating} из 5`]] : []) as [
									string,
									string
								][])
							]}
						/>
						{canEdit && isOpen && (
							<div className='mt-3 grid gap-3'>
								<label className='grid gap-1.5 text-sm font-semibold'>
									Тема
									<select
										value={ticket.topic}
										onChange={({ target }) => setTopic.mutate(target.value)}
										className='input font-normal'
									>
										{(Object.keys(TOPICS) as TTopic[]).map(topic => (
											<option
												key={topic}
												value={topic}
											>
												{TOPICS[topic]}
											</option>
										))}
									</select>
								</label>
								<div>
									<p className='mb-1.5 text-sm font-semibold'>Кто ведёт</p>
									<StaffSelect
										section='crm'
										label='Кто ведёт'
										value={ticket.staff?.id ?? ''}
										onChange={assign.mutate}
									/>
								</div>
							</div>
						)}
					</Card>
					<Card
						title='Кто пишет'
						action={canEdit && <Button onClick={() => setIsTaskOpen(true)}>Создать задачу</Button>}
					>
						<Facts
							items={[
								['Имя', <ClientLink client={user} />],
								['Телефон', <CallLink phone={user.phoneNumber} />],
								['Язык', LANGUAGES[user.language] ?? user.language],
								['Premium', premiumText(user.premium)],
								[
									'Приложение',
									user.phone
										? `${PLATFORMS[user.phone.platform] ?? user.phone.platform} ${user.phone.version ?? ''}`
										: 'нет данных'
								],
								['Последний вход', ago(user.lastSeenAt)]
							]}
						/>
					</Card>
					{ticket.earlier.length > 0 && (
						<Card title='Прежние обращения'>
							<Earlier tickets={ticket.earlier} />
						</Card>
					)}
					{ticket.history.length > 0 && (
						<Card title='Задачи об этом человеке'>
							<History tasks={ticket.history} />
						</Card>
					)}
				</div>
			</div>
			{isTaskOpen && (
				<NewTask
					user={user}
					onClose={() => setIsTaskOpen(false)}
				/>
			)}
		</>
	)
}

const Messages = ({ messages, readAt }: { messages: TTicketMessage[]; readAt: string }) => {
	const list = useRef<HTMLUListElement>(null)
	const last = messages[messages.length - 1]?.id
	useEffect(() => {
		list.current?.scrollTo({ top: list.current.scrollHeight })
	}, [last])
	return (
		<ul
			ref={list}
			aria-label='Переписка'
			tabIndex={0}
			className='grid max-h-[60vh] gap-2 overflow-y-auto pr-1'
		>
			{messages.map(message => (
				<li
					key={message.id}
					className={clsx(
						'max-w-[85%] rounded-2xl px-4 py-2.5',
						message.isNote
							? 'justify-self-end border border-dashed border-[#E3C467] bg-[#FFF9E8]'
							: message.isStaff
								? 'justify-self-end bg-[#E0F1FE]'
								: 'justify-self-start bg-ground'
					)}
				>
					{message.isNote && <p className='text-sm font-semibold'>Заметка для своих</p>}
					{message.isAi && <p className='text-sm font-semibold'>Ответил ИИ-помощник</p>}
					<p className='whitespace-pre-line break-words'>{message.text}</p>
					<p className='mt-1 text-xs text-ink-soft'>
						{[
							message.isStaff && !message.isAi && message.staffName,
							dateTime(message.createdAt),
							message.isStaff &&
								!message.isNote &&
								(message.createdAt <= readAt ? 'прочитано' : 'отправлено')
						]
							.filter(Boolean)
							.join(', ')}
					</p>
				</li>
			))}
		</ul>
	)
}

const Answer = ({ ticket, queryKey }: { ticket: TTicketCard; queryKey: string[] }) => {
	const client = useQueryClient()
	const me = useStaff()
	const [text, setText] = useState('')
	const [isNote, setIsNote] = useState(false)
	const { data: replies } = useQuery({
		queryKey: ['/ready-texts', 'REPLY'],
		queryFn: () => get<TReadyText[]>('/ready-texts', { kind: 'REPLY' })
	})
	const { user } = ticket
	const isClosed = ticket.status !== 'OPEN'
	const isNoteNow = isNote || isClosed
	const send = useAction(
		() =>
			post<TTicketCard>(`/tickets/${ticket.id}/messages`, {
				text,
				isNote: isNoteNow
			}),
		undefined,
		card => {
			setText('')
			client.setQueryData(queryKey, card)
		}
	)
	return (
		<form
			className='mt-4 grid gap-3 border-t border-line pt-4'
			onSubmit={event => {
				event.preventDefault()
				if (text.trim()) send.mutate(undefined)
			}}
		>
			{isClosed && (
				<p className='text-ink-soft'>
					Обращение закрыто. Если человек напишет в ближайшие три дня, оно откроется снова. Здесь
					можно оставить заметку для своих.
				</p>
			)}
			{!isNoteNow && !!replies?.length && (
				<select
					aria-label='Вставить готовый ответ'
					value=''
					onChange={({ target }) => {
						const reply = replies.find(({ id }) => id === target.value)
						if (reply?.kind !== 'REPLY') return
						const ready = fill(
							reply.content[user.language] || reply.content.ru,
							slotsOf(user.name, me.name, user.premium)
						)
						setText(old => (old.trim() ? `${old.trimEnd()}\n${ready}` : ready))
					}}
					className='input'
				>
					<option value=''>Вставить готовый ответ…</option>
					{replies.map(({ id, name }) => (
						<option
							key={id}
							value={id}
						>
							{name}
						</option>
					))}
				</select>
			)}
			<textarea
				aria-label={isNoteNow ? 'Заметка' : 'Ответ'}
				placeholder={
					isNoteNow
						? 'Человек этого не увидит'
						: `Ответ. Язык человека: ${LANGUAGES[user.language]}`
				}
				rows={4}
				maxLength={2000}
				value={text}
				onChange={({ target }) => setText(target.value)}
				onKeyDown={event => {
					if (event.key === 'Enter' && (event.ctrlKey || event.metaKey))
						event.currentTarget.form?.requestSubmit()
				}}
				className={clsx('input', isNoteNow && '!bg-[#FFF9E8]')}
			/>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				{isClosed ? (
					<span />
				) : (
					<label className='flex min-h-[42px] cursor-pointer items-center gap-2.5'>
						<input
							type='checkbox'
							checked={isNote}
							onChange={({ target }) => setIsNote(target.checked)}
							className='h-5 w-5 accent-accent'
						/>
						Заметка для своих
					</label>
				)}
				<Button
					type='submit'
					look='main'
					disabled={!text.trim()}
					isBusy={send.isPending}
				>
					{isNoteNow ? 'Сохранить заметку' : 'Отправить'}
				</Button>
			</div>
		</form>
	)
}
