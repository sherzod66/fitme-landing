import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { post, put } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { dateTime } from '../texts'
import type { TRole } from '../types'
import { Button, Card, Field, Notice, ReasonDialog } from '../ui'

type TAction = 'block' | 'role' | 'remove'

/** Общие действия с аккаунтом спортсмена и тренера */
export const AccountActions = ({
	id,
	name,
	role,
	blockedAt,
	blockReason
}: {
	id: string
	name: string
	role: TRole
	blockedAt: string | null
	blockReason: string | null
}) => {
	const canEdit = useCanEdit('users')
	const navigate = useNavigate()
	const [open, setOpen] = useState<TAction | null>(null)
	const [typed, setTyped] = useState('')
	const close = () => {
		setOpen(null)
		setTyped('')
	}
	const isTrainer = role === 'TRAINER'
	const block = useAction(
		(reason: string) => put(`/users/${id}/blocked`, { isBlocked: !blockedAt, reason }),
		blockedAt ? 'Аккаунт разблокирован' : 'Аккаунт заблокирован',
		close
	)
	const change = useAction(
		(reason: string) => put(`/users/${id}/role`, { role: isTrainer ? 'USER' : 'TRAINER', reason }),
		isTrainer ? 'Теперь это спортсмен' : 'Теперь это тренер',
		() => navigate(`/${isTrainer ? 'users' : 'trainers'}/${id}`, { replace: true })
	)
	const erase = useAction(
		(reason: string) => post(`/users/${id}/remove`, { reason }),
		'Аккаунт удалён',
		() => navigate(isTrainer ? '/trainers' : '/users', { replace: true })
	)
	const isAdmin = role === 'ADMIN' || role === 'SUPERADMIN'

	return (
		<Card title='Аккаунт'>
			{blockedAt && (
				<div className='mb-3'>
					<Notice>
						Заблокирован {dateTime(blockedAt)}. Причина: {blockReason ?? 'не указана'}
					</Notice>
				</div>
			)}
			{isAdmin ? (
				<p className='text-ink-soft'>
					Это администратор приложения. Его аккаунт меняется только в самом приложении.
				</p>
			) : canEdit ? (
				<div className='grid gap-2'>
					<Button onClick={() => setOpen('role')}>
						{isTrainer ? 'Сделать спортсменом' : 'Сделать тренером'}
					</Button>
					<Button
						look={blockedAt ? 'plain' : 'danger'}
						onClick={() => setOpen('block')}
					>
						{blockedAt ? 'Разблокировать' : 'Заблокировать'}
					</Button>
					<Button
						look='danger'
						onClick={() => setOpen('remove')}
					>
						Удалить по просьбе человека
					</Button>
				</div>
			) : (
				<p className='text-ink-soft'>Блокировать и менять аккаунты может админ или супер-админ.</p>
			)}
			{open === 'block' && (
				<ReasonDialog
					title={blockedAt ? 'Разблокировать аккаунт?' : 'Заблокировать аккаунт?'}
					text={
						blockedAt
							? 'Человек снова сможет войти. Автопродление подписки само не включится.'
							: 'Человек сразу выйдет из приложения на всех устройствах и не сможет войти. Карта больше не будет списываться. Подписку через Apple человек отменяет сам.'
					}
					button={blockedAt ? 'Разблокировать' : 'Заблокировать'}
					isDanger={!blockedAt}
					isBusy={block.isPending}
					onSubmit={block.mutate}
					onClose={close}
				/>
			)}
			{open === 'role' && (
				<ReasonDialog
					title={isTrainer ? 'Сделать спортсменом?' : 'Сделать тренером?'}
					text={
						isTrainer
							? 'Кабинет тренера закроется, тренер пропадёт из каталога. Программы и переписка сохранятся.'
							: 'Человеку откроется кабинет тренера, и он появится в каталоге. Записи о тренировках и питании сохранятся.'
					}
					button={isTrainer ? 'Сделать спортсменом' : 'Сделать тренером'}
					isBusy={change.isPending}
					onSubmit={change.mutate}
					onClose={close}
				/>
			)}
			{open === 'remove' && (
				<ReasonDialog
					title='Удалить аккаунт навсегда?'
					text='Сотрутся профиль, записи, замеры и переписка. Вернуть их будет нельзя. Платежи останутся для бухгалтерии без имени.'
					button='Удалить навсегда'
					isDanger
					isBusy={erase.isPending}
					canSubmit={typed.trim() === name.trim()}
					onSubmit={erase.mutate}
					onClose={close}
				>
					<Field label={`Чтобы подтвердить, введите имя: ${name}`}>
						{fieldId => (
							<input
								id={fieldId}
								autoComplete='off'
								value={typed}
								onChange={event => setTyped(event.target.value)}
								className='input'
							/>
						)}
					</Field>
				</ReasonDialog>
			)}
		</Card>
	)
}
