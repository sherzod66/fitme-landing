import { useState } from 'react'

import { post } from '../api'
import { useAction, useCounters, useList, usePage } from '../hooks'
import { useCanEdit } from '../session'
import { INVITES, date, days } from '../texts'
import type { TInvite, TInviteStatus } from '../types'
import { Badge, Button, Dialog, Pager, Person, SearchBox, Table, Tabs } from '../ui'

const FILTERS = { REVIEW: 'Ждут проверки', ALL: 'Все' }
type TFilter = keyof typeof FILTERS
const TONES = {
	REGISTERED: 'grey',
	REVIEW: 'yellow',
	REWARDED: 'green',
	LIMIT: 'grey',
	REJECTED: 'red',
	REFUNDED: 'blue'
} as const satisfies Record<TInviteStatus, string>
const DOUBTS = {
	DEVICE: 'С этого телефона уже регистрировались по приглашению',
	CARD: 'Друг платил той же картой, что и пригласивший'
}

export const Invites = () => {
	const canEdit = useCanEdit('invites')
	const waiting = useCounters()?.invites
	const { filter, searchTerm, page, change } = useList<TFilter>(canEdit ? 'REVIEW' : 'ALL')
	const [open, setOpen] = useState<{ invite: TInvite; isApproved: boolean } | null>(null)
	const { data, isLoading, isPlaceholderData, error } = usePage<TInvite>(
		'/referrals',
		{ status: filter, searchTerm },
		page
	)
	const close = () => setOpen(null)
	const review = useAction(
		() => post(`/referrals/${open!.invite.id}/review`, { isApproved: open!.isApproved }),
		'Решение сохранено',
		close
	)
	return (
		<>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Имя друга или пригласившего'
					onChange={search => change({ search })}
				/>
				<Tabs
					label='Какие приглашения'
					value={filter}
					onChange={value => change({ filter: value })}
					items={Object.entries(FILTERS).map(([value, text]) => ({
						value: value as TFilter,
						text,
						count: value === 'REVIEW' && canEdit ? waiting : undefined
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
						? 'Никого не нашли. Проверьте имя.'
						: filter === 'REVIEW'
							? 'Подозрительных приглашений нет.'
							: 'По приглашениям пока никто не пришёл.'
				}
				columns={[
					{
						title: 'Пригласил',
						cell: ({ inviter }) => (
							<Person
								name={inviter.name}
								avatar={inviter.avatar}
							/>
						)
					},
					{ title: 'Друг', cell: ({ invitee }) => invitee.name },
					{ title: 'Пришёл', cell: ({ createdAt }) => date(createdAt) },
					{
						title: 'Первая оплата',
						cell: ({ paidAt }) => (paidAt ? date(paidAt) : 'ещё не было')
					},
					{
						title: 'Подарено дней',
						cell: ({ friendDays, inviterDays }) =>
							friendDays || inviterDays ? (
								<>
									другу {friendDays}
									{inviterDays > 0 && `, пригласившему ${inviterDays}`}
								</>
							) : (
								'—'
							)
					},
					{
						title: 'Статус',
						cell: ({ status, doubt, checkedBy }) => (
							<>
								<Badge tone={TONES[status]}>{INVITES[status]}</Badge>
								{doubt && (
									<span className='mt-1 block text-sm text-ink-soft'>
										{DOUBTS[doubt]}
										{checkedBy && `. Решение принял сотрудник ${checkedBy.name}`}
									</span>
								)}
							</>
						)
					},
					...(canEdit && filter === 'REVIEW'
						? [
								{
									title: 'Решение',
									isRight: true,
									cell: (invite: TInvite) => (
										<span className='inline-flex flex-wrap justify-end gap-2'>
											<Button onClick={() => setOpen({ invite, isApproved: true })}>
												Подтвердить
											</Button>
											<Button
												look='danger'
												onClick={() => setOpen({ invite, isApproved: false })}
											>
												Отклонить
											</Button>
										</span>
									)
								}
							]
						: [])
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
			{open && (
				<Dialog
					title={open.isApproved ? 'Подтвердить приглашение?' : 'Отклонить приглашение?'}
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>
						{open.isApproved
							? `Это разные люди, и награда честная. ${
									open.invite.friendDays
										? ''
										: `${open.invite.invitee.name} сразу получит дни Premium. `
								}${
									open.invite.paidAt
										? `${open.invite.inviter.name} получит свои дни, если месячное число наград ещё не исчерпано.`
										: `${open.invite.inviter.name} получит свои дни, когда друг оплатит.`
								}`
							: `Похоже, человек пригласил сам себя. Дней Premium за это приглашение не будет${
									open.invite.friendDays
										? `, но уже подаренные другу ${days(open.invite.friendDays)} останутся`
										: ''
								}.`}
					</p>
					<div className='flex justify-end'>
						<Button
							look={open.isApproved ? 'main' : 'danger'}
							isBusy={review.isPending}
							onClick={() => review.mutate(undefined)}
						>
							{open.isApproved ? 'Подтвердить' : 'Отклонить'}
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}
