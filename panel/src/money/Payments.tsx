import { useList, usePage } from '../hooks'
import { PAYMENTS, PRODUCTS, dateTime, money } from '../texts'
import type { TPaymentRow, TPaymentStatus, TProductKind } from '../types'
import { Badge, Button, Pager, Person, SearchBox, Table, Tabs } from '../ui'

const FILTERS = {
	ALL: 'Все',
	SUCCESS: 'Оплачены',
	FAILED: 'Не прошли',
	PENDING: 'Ждём банк',
	REFUNDED: 'Возвраты'
}
type TFilter = keyof typeof FILTERS

export const PaymentBadge = ({ status }: { status: TPaymentStatus }) => (
	<Badge
		tone={
			(
				{
					PENDING: 'yellow',
					SUCCESS: 'green',
					FAILED: 'red',
					CANCELED: 'grey',
					REFUNDED: 'blue'
				} as const
			)[status]
		}
	>
		{PAYMENTS[status]}
	</Badge>
)

/** «Premium, 3 месяца», «Ягодицы и ноги» */
export const ItemText = ({ row }: { row: TPaymentRow }) => (
	<>
		{row.product === 'SUBSCRIPTION' ? `Premium: ${row.title ?? 'тариф удалён'}` : row.title}
		{row.product !== 'SUBSCRIPTION' && (
			<span className='block text-sm text-ink-soft'>{PRODUCTS[row.product]}</span>
		)}
	</>
)

export const Payments = () => {
	const { filter, searchTerm, page, param, change } = useList<TFilter>('ALL')
	const userId = param('user')
	const { data, isLoading, isPlaceholderData, error } = usePage<TPaymentRow>(
		'/payments',
		{
			status: filter === 'ALL' ? undefined : filter,
			product: param('product'),
			userId,
			searchTerm
		},
		page
	)
	return (
		<>
			<div className='mb-4 grid gap-3'>
				<div className='grid gap-3 md:grid-cols-[minmax(0,384px)_240px]'>
					<SearchBox
						value={searchTerm}
						placeholder='Имя, телефон, почта или номер платежа'
						onChange={search => change({ search })}
					/>
					<select
						aria-label='За что'
						value={param('product')}
						onChange={({ target }) => change({ product: target.value })}
						className='input'
					>
						<option value=''>За что угодно</option>
						{(Object.keys(PRODUCTS) as TProductKind[]).map(product => (
							<option
								key={product}
								value={product}
							>
								{PRODUCTS[product]}
							</option>
						))}
					</select>
				</div>
				<Tabs
					label='Какие платежи'
					value={filter}
					onChange={value => change({ filter: value })}
					items={Object.entries(FILTERS).map(([value, text]) => ({
						value: value as TFilter,
						text
					}))}
				/>
				{userId && (
					<p className='flex flex-wrap items-center gap-3'>
						Показаны платежи одного человека.
						<Button onClick={() => change({ user: undefined })}>Показать всех</Button>
					</p>
				)}
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm || userId || param('product') || filter !== 'ALL'
						? 'Таких платежей нет. Измените поиск или фильтры.'
						: 'Платежей пока не было.'
				}
				to={({ id }) => `/money/payments/${id}`}
				columns={[
					{
						title: 'Человек',
						cell: ({ user }) => (
							<Person
								name={user?.name ?? 'Аккаунт удалён'}
								avatar={user?.avatar}
							/>
						)
					},
					{ title: 'За что', cell: row => <ItemText row={row} /> },
					{
						title: 'Сумма',
						isRight: true,
						cell: ({ amount, currency, refundedAmount, status }) => (
							<span className='whitespace-nowrap'>
								{money(amount, currency)}
								{status !== 'REFUNDED' && Number(refundedAmount) > 0 && (
									<span className='block text-sm text-ink-soft'>
										возвращено {money(refundedAmount, currency)}
									</span>
								)}
							</span>
						)
					},
					{ title: 'Статус', cell: ({ status }) => <PaymentBadge status={status} /> },
					{
						title: 'Когда',
						cell: ({ paidAt, createdAt }) => (
							<span className='whitespace-nowrap'>{dateTime(paidAt ?? createdAt)}</span>
						)
					},
					{ title: 'Номер', cell: ({ number }) => <span className='tabular-nums'>{number}</span> }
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
