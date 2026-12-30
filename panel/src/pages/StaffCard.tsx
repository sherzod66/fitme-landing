import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { JournalTable } from '../JournalTable'
import { get, post, put } from '../api'
import { useAction } from '../hooks'
import { useStaff } from '../session'
import { POSITIONS, ago, date, dateTime, deviceText } from '../texts'
import type { TJournalRow, TPage, TStaffCard } from '../types'
import { Badge, Button, Card, Dialog, Facts, Notice, PageHead, ReasonDialog, Skeleton } from '../ui'

import { StaffForm } from './Staff'

export const StaffCard = () => {
	const { id = '' } = useParams()
	const { rights } = useStaff()
	const canReadJournal = rights.journal !== 'none'
	const { data: staff, error } = useQuery({
		queryKey: ['/staff', id],
		queryFn: () => get<TStaffCard>(`/staff/${id}`)
	})
	const journal = useQuery({
		queryKey: ['/journal', 'staff', id],
		queryFn: () => get<TPage<TJournalRow>>('/journal', { staffId: id, take: 10, skip: 0 }),
		enabled: canReadJournal
	})
	const back = { to: '/staff', text: 'Сотрудники' }
	if (error)
		return (
			<>
				<PageHead
					title='Сотрудник'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!staff) return <Skeleton />
	const isLocked = staff.lockedUntil && new Date(staff.lockedUntil) > new Date()
	return (
		<>
			<PageHead
				title={staff.name}
				hint={POSITIONS[staff.position]}
				back={back}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<div className='grid min-w-0 gap-4'>
					<Card title='Карточка'>
						<Facts
							items={[
								['Почта для входа', <span className='break-all'>{staff.email}</span>],
								['Телефон', staff.phoneNumber ?? 'не указан'],
								[
									'Доступ',
									staff.isActive ? (
										<Badge tone='green'>Открыт</Badge>
									) : (
										<Badge tone='grey'>Отключён</Badge>
									)
								],
								...(isLocked
									? ([['Вход закрыт до', dateTime(staff.lockedUntil)]] as [string, string][])
									: []),
								...(staff.canAddStaff
									? ([['Особое право', 'добавляет сотрудников']] as [string, string][])
									: []),
								['Последний вход', staff.lastSignInAt ? ago(staff.lastSignInAt) : 'ещё не входил'],
								['Добавлен', date(staff.createdAt)],
								...(staff.createdBy
									? ([['Кто добавил', staff.createdBy.name]] as [string, string][])
									: [])
							]}
						/>
					</Card>
					<Card title='Где открыта панель'>
						{staff.sessions.length ? (
							<ul>
								{staff.sessions.map(session => (
									<li
										key={session.id}
										className='flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-2.5 first:border-0 first:pt-0'
									>
										<span className='font-medium'>
											{deviceText(session.userAgent)}
											{session.ip && (
												<span className='ml-2 text-sm font-normal text-ink-soft'>
													IP {session.ip}
												</span>
											)}
										</span>
										<span className='text-ink-soft'>{ago(session.lastSeenAt)}</span>
									</li>
								))}
							</ul>
						) : (
							<p className='text-ink-soft'>Сейчас нигде.</p>
						)}
					</Card>
				</div>
				<Actions staff={staff} />
			</div>
			{canReadJournal && (
				<section className='mt-6'>
					<div className='mb-3 flex items-baseline justify-between gap-3'>
						<h2>Последние действия</h2>
						<Link
							to='/journal'
							className='text-ink-soft underline decoration-line underline-offset-4'
						>
							Весь журнал
						</Link>
					</div>
					<JournalTable
						rows={journal.data?.items}
						isLoading={journal.isLoading}
						error={journal.error}
					/>
				</section>
			)}
		</>
	)
}

const Actions = ({ staff }: { staff: TStaffCard }) => {
	const me = useStaff()
	const [open, setOpen] = useState<'edit' | 'access' | 'reset' | null>(null)
	const close = () => setOpen(null)
	const access = useAction(
		(reason: string) => put(`/staff/${staff.id}/access`, { isActive: !staff.isActive, reason }),
		staff.isActive ? 'Доступ отключён' : 'Доступ открыт',
		close
	)
	const reset = useAction(() => post(`/staff/${staff.id}/reset`), 'Вход сброшен', close)
	return (
		<Card title='Действия'>
			{staff.canEdit ? (
				<div className='grid gap-2'>
					<Button
						look='main'
						onClick={() => setOpen('edit')}
					>
						Изменить карточку
					</Button>
					<Button onClick={() => setOpen('reset')}>Сбросить вход</Button>
					<Button
						look={staff.isActive ? 'danger' : 'plain'}
						onClick={() => setOpen('access')}
					>
						{staff.isActive ? 'Отключить доступ' : 'Открыть доступ'}
					</Button>
				</div>
			) : (
				<p className='text-ink-soft'>
					{staff.id === me.id
						? 'Это вы. Свою карточку может изменить только другой супер-админ.'
						: 'Изменить этого сотрудника может супер-админ.'}
				</p>
			)}
			{open === 'edit' && (
				<StaffForm
					staff={staff}
					positions={staff.positions}
					onClose={close}
				/>
			)}
			{open === 'access' && (
				<ReasonDialog
					title={staff.isActive ? 'Отключить доступ?' : 'Открыть доступ?'}
					text={
						staff.isActive
							? 'Сотрудник сразу выйдет из панели на всех устройствах и не сможет войти. Записи в журнале останутся.'
							: 'Сотрудник снова сможет войти по своей почте.'
					}
					button={staff.isActive ? 'Отключить' : 'Открыть'}
					isDanger={staff.isActive}
					isBusy={access.isPending}
					onSubmit={access.mutate}
					onClose={close}
				/>
			)}
			{open === 'reset' && (
				<Dialog
					title='Сбросить вход?'
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>
						Панель закроется на всех устройствах сотрудника. Чтобы вернуться, понадобится новый код
						из письма. Это помогает, если телефон или ноутбук потерян.
					</p>
					<div className='flex justify-end'>
						<Button
							look='main'
							isBusy={reset.isPending}
							onClick={() => reset.mutate(undefined)}
						>
							Сбросить
						</Button>
					</div>
				</Dialog>
			)}
		</Card>
	)
}
