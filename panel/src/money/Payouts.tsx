import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { get, post } from '../api'
import { PAGE_SIZE, useAction, useList } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { date, dateTime, money, number } from '../texts'
import type { TBalances, TPayoutDetails, TPayoutMethod, TTrainerMoney } from '../types'
import {
	Badge,
	Button,
	Card,
	Dialog,
	Facts,
	Field,
	Notice,
	PageHead,
	Pager,
	Person,
	SearchBox,
	Skeleton,
	Table
} from '../ui'

import { ItemText } from './Payments'

const METHODS: Record<TPayoutMethod, string> = {
	UZCARD: 'Карта Uzcard',
	HUMO: 'Карта Humo',
	ACCOUNT: 'Счёт ИП или самозанятого'
}
/** 8600 1234 5678 2231: так номер легче сверить */
const spaced = (number: string) => number.replace(/(\d{4})(?=\d)/g, '$1 ')

export const Payouts = () => {
	const { searchTerm, page, change } = useList('')
	const { data, isLoading, isPlaceholderData, error } = useQuery({
		queryKey: ['/payouts', searchTerm, page],
		queryFn: () =>
			get<TBalances>('/payouts', { searchTerm, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
		placeholderData: keepPreviousData
	})
	return (
		<>
			{data && !searchTerm && (
				<p className='mb-4'>
					<span className='block text-2xl font-extrabold tabular-nums'>{money(data.total)}</span>
					<span className='text-ink-soft'>
						нужно выплатить тренерам {data.payoutDay}-го числа. Комиссия FIT.ME {data.commission}%
						уже вычтена.
					</span>
				</p>
			)}
			<div className='mb-4'>
				<SearchBox
					value={searchTerm}
					placeholder='Имя тренера'
					onChange={search => change({ search })}
				/>
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm
						? 'Тренера с таким именем среди продавцов нет.'
						: 'Тренеры ещё ничего не продали через приложение.'
				}
				to={({ id }) => `/money/payouts/${id}`}
				columns={[
					{
						title: 'Тренер',
						cell: ({ name, avatar }) => (
							<Person
								name={name}
								avatar={avatar}
							/>
						)
					},
					{
						title: 'К выплате',
						isRight: true,
						cell: ({ balance }) =>
							balance > 0 ? (
								<b className='whitespace-nowrap'>{money(balance)}</b>
							) : balance < 0 ? (
								<Badge tone='yellow'>долг {money(-balance)}</Badge>
							) : (
								'выплачено всё'
							)
					},
					{ title: 'Продаж', isRight: true, cell: ({ sales }) => number(sales) },
					{ title: 'Заработано всего', isRight: true, cell: ({ earned }) => money(earned) },
					{
						title: 'Последняя выплата',
						cell: ({ lastPaidAt }) => (lastPaidAt ? date(lastPaidAt) : 'ещё не было')
					}
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}

export const PayoutCard = () => {
	const { id = '' } = useParams()
	const { rights } = useStaff()
	const canEdit = useCanEdit('payments')
	const [isOpen, setIsOpen] = useState(false)
	const { data, error } = useQuery({
		queryKey: ['/payouts', id],
		queryFn: () => get<TTrainerMoney>(`/payouts/${id}`)
	})
	return (
		<>
			<PageHead
				title={data?.trainer.name ?? 'Выплаты тренеру'}
				back={{ to: '/money/payouts', text: 'Выплаты тренерам' }}
			/>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : (
				<div className='grid gap-4'>
					<Card
						title={data.balance < 0 ? 'Тренер должен FIT.ME' : 'К выплате'}
						action={
							rights.trainers !== 'none' && (
								<Link
									to={`/trainers/${id}`}
									className='font-medium underline decoration-line underline-offset-4 hover:decoration-ink'
								>
									Карточка тренера
								</Link>
							)
						}
					>
						<p className='text-2xl font-extrabold tabular-nums'>{money(Math.abs(data.balance))}</p>
						<p className='mb-3 mt-1 max-w-2xl text-ink-soft'>
							{data.balance < 0
								? 'Деньги за проданное вернули покупателям уже после выплаты. Долг вычтется из следующих продаж.'
								: 'Комиссия и возвраты уже вычтены. Сначала переведите деньги тренеру, потом отметьте выплату здесь.'}
						</p>
						{canEdit && data.balance > 0 && (
							<Button
								look='main'
								onClick={() => setIsOpen(true)}
							>
								Отметить выплату
							</Button>
						)}
					</Card>
					<Details
						id={id}
						details={data.details}
						canOpen={canEdit}
					/>
					<h2>Выплаты</h2>
					<Table
						rows={data.payouts}
						empty='Выплат ещё не было.'
						columns={[
							{ title: 'Когда', cell: ({ createdAt }) => dateTime(createdAt) },
							{ title: 'Сумма', isRight: true, cell: ({ amount }) => money(amount) },
							{
								title: 'Куда',
								cell: ({ method, last4 }) =>
									method ? `${METHODS[method]} ·${last4}` : 'реквизитов не было'
							},
							{ title: 'Как переведено', cell: ({ comment }) => comment ?? '—' },
							{ title: 'Кто отметил', cell: ({ staff }) => staff?.name ?? '—' }
						]}
					/>
					<h2>Последние продажи</h2>
					<Table
						rows={data.sales}
						empty='Продаж ещё не было.'
						to={sale => `/money/payments/${sale.id}`}
						columns={[
							{ title: 'Что купили', cell: sale => <ItemText row={sale} /> },
							{ title: 'Покупатель', cell: ({ user }) => user?.name ?? 'аккаунт удалён' },
							{
								title: 'Заплатил',
								isRight: true,
								cell: ({ amount, currency }) => money(amount, currency)
							},
							{
								title: 'Тренеру',
								isRight: true,
								cell: ({ trainerAmount, trainerRefund }) =>
									money(Number(trainerAmount) - Number(trainerRefund))
							},
							{
								title: 'Выплата',
								cell: ({ payoutId, status }) =>
									status === 'REFUNDED' ? (
										<Badge tone='blue'>Возврат</Badge>
									) : payoutId ? (
										<Badge tone='green'>Выплачено</Badge>
									) : (
										<Badge tone='yellow'>Ждёт</Badge>
									)
							},
							{ title: 'Когда', cell: ({ paidAt }) => dateTime(paidAt) }
						]}
					/>
					{isOpen && (
						<PayoutDialog
							money={data}
							onClose={() => setIsOpen(false)}
						/>
					)}
				</div>
			)}
		</>
	)
}

/** Куда переводить. Полный номер открывает сотрудник, который делает выплату */
const Details = ({
	id,
	details,
	canOpen
}: {
	id: string
	details: TTrainerMoney['details']
	canOpen: boolean
}) => {
	const [full, setFull] = useState<TPayoutDetails>()
	const open = useAction(() => get<TPayoutDetails>(`/payouts/${id}/details`), undefined, setFull)
	return (
		<Card title='Реквизиты'>
			{!details ? (
				<p className='max-w-2xl text-ink-soft'>
					Тренер ещё не указал карту или счёт. За пять дней до выплаты приложение напомнит ему об
					этом. Поторопить можно в чате поддержки.
				</p>
			) : !details.holder ? (
				<p className='max-w-2xl text-ink-soft'>
					Реквизиты не открываются: на сервере сменился ключ шифрования. Попросите тренера ввести их
					заново.
				</p>
			) : (
				<>
					<Facts
						items={
							full
								? [
										['Куда', METHODS[full.method]],
										['Номер', <span className='tabular-nums'>{spaced(full.number)}</span>],
										...(full.mfo ? ([['МФО банка', full.mfo]] as [string, string][]) : []),
										['Получатель', full.holder],
										['ПИНФЛ', <span className='tabular-nums'>{full.pinfl}</span>],
										['Изменены', dateTime(full.updatedAt)]
									]
								: [
										['Куда', `${METHODS[details.method]} ·${details.last4}`],
										['Получатель', details.holder],
										['Изменены', dateTime(details.updatedAt)]
									]
						}
					/>
					{canOpen && !full && (
						<div className='mt-3'>
							<Button
								isBusy={open.isPending}
								onClick={() => open.mutate(undefined)}
							>
								Показать номер полностью
							</Button>
							<p className='mt-2 text-sm text-ink-soft'>Просмотр останется в журнале.</p>
						</div>
					)}
				</>
			)}
		</Card>
	)
}

const PayoutDialog = ({
	money: { trainer, balance, details },
	onClose
}: {
	money: TTrainerMoney
	onClose: () => void
}) => {
	const [comment, setComment] = useState('')
	// Сумма, которую сотрудник видел, открыв окно: новая продажа её незаметно не изменит
	const [amount] = useState(balance)
	const pay = useAction(
		() => post('/payouts', { trainerId: trainer.id, amount, comment: comment.trim() || undefined }),
		'Выплата записана',
		onClose
	)
	return (
		<Dialog
			title='Деньги уже переведены?'
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					pay.mutate(undefined)
				}}
			>
				<p className='text-ink-soft'>
					Панель сама деньги не переводит. Отметьте выплату после перевода: тренеру станет видно,
					что она сделана.
				</p>
				<Facts
					items={[
						['Тренер', trainer.name],
						['Сумма', money(amount)],
						[
							'Куда',
							details
								? `${METHODS[details.method]} ·${details.last4}`
								: 'тренер не указал реквизиты'
						]
					]}
				/>
				<Field
					label='Как переведено'
					hint='Например, номер платёжного поручения. Видят только сотрудники.'
				>
					{id => (
						<input
							id={id}
							maxLength={500}
							value={comment}
							onChange={({ target }) => setComment(target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						isBusy={pay.isPending}
					>
						Да, переведены
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
