import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { post } from '../api'
import { useAction } from '../hooks'
import type { TTicketCard } from '../types'
import { Button, Dialog, Field } from '../ui'

/** Написать человеку первым: он увидит сообщение в «Поддержке» и ответит там же */
export const WriteDialog = ({
	user,
	onClose
}: {
	user: { id: string; name: string }
	onClose: () => void
}) => {
	const navigate = useNavigate()
	const [text, setText] = useState('')
	const send = useAction(
		() => post<TTicketCard>(`/users/${user.id}/message`, { text }),
		'Сообщение отправлено',
		({ id }) => navigate(`/tickets/${id}`)
	)
	return (
		<Dialog
			title={`Написать: ${user.name}`}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (text.trim()) send.mutate(undefined)
				}}
			>
				<Field
					label='Сообщение'
					hint='Человек получит уведомление и сможет ответить в приложении, в разделе «Поддержка».'
				>
					{id => (
						<textarea
							id={id}
							rows={5}
							maxLength={2000}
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
						disabled={!text.trim()}
						isBusy={send.isPending}
					>
						Отправить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
