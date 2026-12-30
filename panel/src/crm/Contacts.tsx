import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { get } from '../api'
import { NewTask } from '../pages/Tasks'
import { WriteDialog } from '../pages/WriteDialog'
import { useCanEdit, useStaff } from '../session'
import { TOPICS, date } from '../texts'
import type { TPastTask, TTicketCard } from '../types'
import { Button, Card, Notice } from '../ui'

import { History, LINK } from './shared'

export const Earlier = ({ tickets }: { tickets: TTicketCard['earlier'] }) => (
	<ul className='grid gap-2'>
		{tickets.map(({ id, number, topic, createdAt, status }) => (
			<li key={id}>
				<Link
					to={`/tickets/${id}`}
					className={LINK}
				>
					Обращение № {number}
				</Link>
				<span className='block text-sm text-ink-soft'>
					{TOPICS[topic]}, {date(createdAt)}
					{status === 'OPEN' && ', ещё открыто'}
				</span>
			</li>
		))}
	</ul>
)

/** Карточка человека: о чём с ним уже говорили, написать или поставить задачу */
export const Contacts = ({ user }: { user: { id: string; name: string } }) => {
	const canSee = useStaff().rights.crm !== 'none'
	const canEdit = useCanEdit('crm')
	const [open, setOpen] = useState<'write' | 'task' | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/contacts', user.id],
		queryFn: () =>
			get<{ tasks: TPastTask[]; tickets: TTicketCard['earlier'] }>(`/users/${user.id}/contacts`),
		enabled: canSee
	})
	if (!canSee) return null
	return (
		<Card title='Общение с человеком'>
			{error && <Notice>{error.message}</Notice>}
			{data && (
				<div className='grid gap-4'>
					{data.tickets.length > 0 && <Earlier tickets={data.tickets} />}
					{data.tasks.length > 0 && <History tasks={data.tasks} />}
					{!data.tickets.length && !data.tasks.length && (
						<p className='text-ink-soft'>Обращений и звонков ещё не было.</p>
					)}
				</div>
			)}
			{canEdit && (
				<div className='mt-4 grid gap-2'>
					<Button onClick={() => setOpen('write')}>Написать</Button>
					<Button onClick={() => setOpen('task')}>Поставить задачу</Button>
				</div>
			)}
			{open === 'write' && (
				<WriteDialog
					user={user}
					onClose={() => setOpen(null)}
				/>
			)}
			{open === 'task' && (
				<NewTask
					user={user}
					onClose={() => setOpen(null)}
				/>
			)}
		</Card>
	)
}
