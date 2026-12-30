import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { JournalTable } from '../JournalTable'
import { get, post } from '../api'
import { Contacts } from '../crm/Contacts'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import {
	GOALS,
	LANGUAGES,
	LEVEL_NAMES,
	ROLES,
	SOURCES,
	ago,
	date,
	days,
	money,
	nameOf,
	number,
	plural
} from '../texts'
import type { TJournalRow, TUserCard } from '../types'
import {
	Badge,
	Button,
	Card,
	Facts,
	Field,
	Notice,
	PageHead,
	Pager,
	ReasonDialog,
	Skeleton,
	Table,
	Tabs
} from '../ui'

import { AccountActions } from './AccountActions'

const TABS = { profile: 'Профиль', premium: 'Подписка', trainer: 'Тренер', journal: 'Журнал' }
type TTab = keyof typeof TABS
const SIGN_IN: Record<string, string> = { EMAIL: 'почта', GOOGLE: 'Google', APPLE: 'Apple' }

export const UserCard = () => {
	const { id = '' } = useParams()
	const { filter: tab, change } = useList<TTab>('profile')
	const { data: user, error } = useQuery({
		queryKey: ['/users', id],
		queryFn: () => get<TUserCard>(`/users/${id}`)
	})
	const back = { to: '/users', text: 'Пользователи' }
	if (error)
		return (
			<>
				<PageHead
					title='Пользователь'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!user) return <Skeleton />
	return (
		<>
			<PageHead
				title={user.name}
				hint={`${ROLES[user.role]}, в FIT.ME с ${date(user.createdAt)}`}
				back={back}
			/>
			<div className='mb-4'>
				<Tabs
					label='Разделы карточки'
					value={tab}
					onChange={value => change({ filter: value })}
					items={Object.entries(TABS).map(([value, text]) => ({ value: value as TTab, text }))}
				/>
			</div>
			{tab === 'journal' ? (
				<UserJournal id={id} />
			) : (
				<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
					<div className='grid min-w-0 gap-4'>
						{tab === 'profile' && <Profile user={user} />}
						{tab === 'premium' && <Premium user={user} />}
						{tab === 'trainer' && (
							<Card title='Тренер'>
								{user.trainers.length ? (
									<ul>
										{user.trainers.map(trainer => (
											<li
												key={trainer.id}
												className='flex flex-wrap justify-between gap-2 border-t border-line py-3 first:border-0 first:pt-0'
											>
												<Link
													to={`/trainers/${trainer.id}`}
													className='font-semibold underline decoration-line underline-offset-4'
												>
													{trainer.name}
												</Link>
												<span className='text-ink-soft'>с {date(trainer.since)}</span>
											</li>
										))}
									</ul>
								) : (
									<p className='text-ink-soft'>Человек занимается без тренера.</p>
								)}
							</Card>
						)}
					</div>
					<div className='grid min-w-0 gap-4'>
						<Contacts user={user} />
						<AccountActions {...user} />
					</div>
				</div>
			)}
		</>
	)
}

const Profile = ({ user }: { user: TUserCard }) => {
	const { questionnaire: answers, onboarding, totals } = user
	return (
		<>
			<Card title='Профиль'>
				<Facts
					items={[
						['Почта', <span className='break-all'>{user.email}</span>],
						['Телефон', user.phoneNumber ?? 'не указан'],
						['Пол', user.gender === 'FEMALE' ? 'женский' : 'мужской'],
						['Язык приложения', LANGUAGES[user.language] ?? user.language],
						['Последний вход', ago(user.lastSeenAt)],
						['Способы входа', user.signInWays.map(way => SIGN_IN[way] ?? way).join(', ')],
						['Открытых сеансов', number(totals.devices)]
					]}
				/>
			</Card>
			<Card title='Цель и активность'>
				<Facts
					items={[
						['Цель', answers ? GOALS[answers.goal] : 'анкета не заполнена'],
						...(answers
							? ([
									['Уровень', LEVEL_NAMES[answers.level]],
									['Возраст', `${answers.age} ${plural(answers.age, 'год', 'года', 'лет')}`],
									...(answers.targetWeight
										? [['Желаемый вес', `${number(answers.targetWeight)} кг`]]
										: [])
								] as [string, string][])
							: []),
						[
							'Знакомство с FIT.ME',
							onboarding ? `${onboarding.done} из ${onboarding.total} шагов` : 'не начато'
						],
						...(onboarding?.next
							? ([['Остановился на шаге', nameOf(onboarding.next)]] as [string, string][])
							: []),
						['Закончено тренировок', number(totals.workouts)],
						['Дней с записями о питании', number(totals.foodDays)],
						['Замеров', number(totals.measurements)]
					]}
				/>
			</Card>
		</>
	)
}

type TOpen = 'grant' | 'close' | 'renewal'

const Premium = ({ user }: { user: TUserCard }) => {
	const canEdit = useCanEdit('users')
	const { rights } = useStaff()
	const [open, setOpen] = useState<TOpen | null>(null)
	const [period, setPeriod] = useState('7')
	const close = () => setOpen(null)
	const { subscription } = user
	const isApple = subscription?.source === 'APPLE'
	const path = `/users/${user.id}/premium`
	const grant = useAction(
		(reason: string) => post<{ expiresAt: string }>(path, { days: Number(period), reason }),
		'Premium выдан',
		close
	)
	const end = useAction(
		(reason: string) => post(`${path}/close`, { reason }),
		'Premium закрыт',
		close
	)
	const stop = useAction(
		(reason: string) => post(`${path}/stop-renewal`, { reason }),
		'Автопродление отключено',
		close
	)
	const isPeriodRight = /^\d+$/.test(period) && +period >= 1 && +period <= 366

	return (
		<>
			<Card title='Подписка'>
				{subscription ? (
					<Facts
						items={[
							['Статус', <Badge tone='green'>Premium</Badge>],
							['Откуда', SOURCES[subscription.source]],
							...(subscription.plan
								? ([['Тариф', nameOf(subscription.plan.name)]] as [string, string][])
								: []),
							['Действует до', date(subscription.expiresAt)],
							['Автопродление', subscription.autoRenew ? 'включено' : 'выключено'],
							...(subscription.retryCount
								? ([['Неудачных списаний подряд', number(subscription.retryCount)]] as [
										string,
										string
									][])
								: [])
						]}
					/>
				) : (
					<p className='text-ink-soft'>Сейчас Premium не действует.</p>
				)}
				{canEdit && (
					<div className='mt-4 flex flex-wrap gap-2'>
						<Button
							look='main'
							onClick={() => setOpen('grant')}
						>
							{subscription ? 'Продлить Premium' : 'Выдать Premium'}
						</Button>
						{subscription?.autoRenew && !isApple && (
							<Button onClick={() => setOpen('renewal')}>Отключить автопродление</Button>
						)}
						{subscription && !isApple && (
							<Button
								look='danger'
								onClick={() => setOpen('close')}
							>
								Закрыть Premium
							</Button>
						)}
					</div>
				)}
				{isApple && (
					<p className='mt-3 text-sm text-ink-soft'>
						Эту подписку продлевает и отменяет Apple. Человек управляет ею в настройках iPhone.
					</p>
				)}
			</Card>
			<Card
				title='Оплаты и подарки'
				action={
					rights.payments !== 'none' && (
						<Link
							to={`/money?user=${user.id}`}
							className='font-medium underline decoration-line underline-offset-4 hover:decoration-ink'
						>
							Все платежи
						</Link>
					)
				}
			>
				<Table
					rows={user.premiumHistory}
					empty='Premium ещё не открывали.'
					columns={[
						{ title: 'Дата', cell: row => date(row.date) },
						{
							title: 'Откуда',
							cell: row => (
								<>
									{SOURCES[row.source]}
									{row.grantedBy && (
										<span className='block text-sm text-ink-soft'>{row.grantedBy.name}</span>
									)}
								</>
							)
						},
						{
							title: 'Срок',
							cell: row =>
								row.until ? (
									<>
										до {date(row.until)}
										{row.closedAt && (
											<span className='block text-sm text-accent-deep'>
												закрыт {date(row.closedAt)}
											</span>
										)}
									</>
								) : (
									'—'
								)
						},
						{
							title: 'Сумма',
							isRight: true,
							cell: row => (Number(row.amount) ? money(row.amount, row.currency) : 'бесплатно')
						}
					]}
				/>
			</Card>
			{open === 'grant' && (
				<ReasonDialog
					title={subscription ? 'Продлить Premium' : 'Выдать Premium'}
					text={
						subscription
							? `Дни добавятся к нынешнему сроку: он заканчивается ${date(subscription.expiresAt)}.`
							: 'Premium откроется сразу и закончится сам. Карта не понадобится.'
					}
					button={
						isPeriodRight
							? `${subscription ? 'Продлить' : 'Выдать'} на ${days(Number(period))}`
							: 'Выдать'
					}
					isBusy={grant.isPending}
					canSubmit={isPeriodRight}
					onSubmit={grant.mutate}
					onClose={close}
				>
					<Field
						label='На сколько дней'
						hint='От 1 до 366.'
					>
						{id => (
							<input
								id={id}
								inputMode='numeric'
								value={period}
								onChange={event => setPeriod(event.target.value.replace(/\D/g, '').slice(0, 3))}
								className='input'
							/>
						)}
					</Field>
				</ReasonDialog>
			)}
			{open === 'close' && (
				<ReasonDialog
					title='Закрыть Premium?'
					text='Платные функции закроются сразу, оплаченные дни пропадут, деньги сами не вернутся. Записи человека сохранятся.'
					button='Закрыть Premium'
					isDanger
					isBusy={end.isPending}
					onSubmit={end.mutate}
					onClose={close}
				/>
			)}
			{open === 'renewal' && (
				<ReasonDialog
					title='Отключить автопродление?'
					text={`Premium будет работать до ${date(subscription?.expiresAt)}, после этого карта не спишется.`}
					button='Отключить'
					isBusy={stop.isPending}
					onSubmit={stop.mutate}
					onClose={close}
				/>
			)}
		</>
	)
}

const UserJournal = ({ id }: { id: string }) => {
	const { page, change } = useList('journal')
	const { data, ...state } = usePage<TJournalRow>(`/users/${id}/journal`, {}, page)
	return (
		<>
			<JournalTable
				rows={data?.items}
				withTarget={false}
				isLoading={state.isLoading}
				error={state.error}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}
