import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { get, post } from '../api'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { SOURCES, dateTime, money } from '../texts'
import type { TPaymentCard } from '../types'
import { Button, Card, Facts, Field, Notice, PageHead, ReasonDialog, Skeleton, Tabs } from '../ui'

import { ItemText, PaymentBadge } from './Payments'

const SERVICES = { PAYME: 'Payme', OCTO: 'Octo (Visa и Mastercard)', APPLE: 'Apple' }

export const PaymentCard = () => {
	const { id = '' } = useParams()
	const { data: payment, error } = useQuery({
		queryKey: ['/payments', id],
		queryFn: () => get<TPaymentCard>(`/payments/${id}`)
	})
	const back = { to: '/money', text: 'Платежи' }
	return (
		<>
			<PageHead
				title={payment ? `Платёж № ${payment.number}` : 'Платёж'}
				back={back}
			/>
			{error ? (
				<Notice>{error.message}</Notice>
			) : payment ? (
				<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
					<div className='grid min-w-0 gap-4'>
						<Main payment={payment} />
						{payment.trainer && <TrainerPart payment={payment} />}
					</div>
					<Actions payment={payment} />
				</div>
			) : (
				<Skeleton />
			)}
		</>
	)
}

const Main = ({ payment }: { payment: TPaymentCard }) => {
	const { rights } = useStaff()
	const { user, currency, promoCode } = payment
	const discount = Number(payment.discount)
	const facts: ([string, ReactNode] | false | null)[] = [
		['Статус', <PaymentBadge status={payment.status} />],
		[
			'Кто платил',
			user && rights.users !== 'none' ? (
				<Link
					to={`/users/${user.id}`}
					className='underline decoration-line underline-offset-4 hover:decoration-ink'
				>
					{user.name}
				</Link>
			) : (
				(user?.name ?? 'аккаунт удалён')
			)
		],
		['За что', <ItemText row={payment} />],
		['Сумма', money(payment.amount, currency)],
		discount > 0 && [
			'Скидка',
			`${money(discount, currency)}${promoCode ? `, код ${promoCode.code}` : ''}`
		],
		['Как платили', SERVICES[payment.provider] ?? SOURCES.OTHER],
		payment.cardMasked ? ['Карта', `•••• ${payment.cardMasked.slice(-4)}`] : null,
		['Начат', dateTime(payment.createdAt)],
		payment.paidAt ? ['Оплачен', dateTime(payment.paidAt)] : null,
		payment.accessUntil ? ['Premium до', dateTime(payment.accessUntil)] : null,
		payment.receiptId
			? ['Номер в платёжном сервисе', <span className='break-all'>{payment.receiptId}</span>]
			: null
	]
	return (
		<>
			<Card>
				<Facts items={facts.filter(fact => !!fact)} />
			</Card>
			{payment.failureReason && payment.status !== 'SUCCESS' && (
				<Notice>Ответ банка: {payment.failureReason}</Notice>
			)}
			{Number(payment.refundedAmount) > 0 && (
				<Card title='Возврат'>
					<Facts
						items={[
							['Возвращено', money(payment.refundedAmount, currency)],
							['Когда', dateTime(payment.refundedAt)],
							['Причина', payment.refundReason ?? 'не указана'],
							['Кто вернул', payment.refundedBy?.name ?? 'платёжный сервис']
						]}
					/>
				</Card>
			)}
		</>
	)
}

const TrainerPart = ({ payment }: { payment: TPaymentCard }) => {
	const { trainer, trainerAmount, trainerRefund, commissionPercent } = payment
	return (
		<Card title='Доля тренера'>
			<Facts
				items={[
					[
						'Тренер',
						<Link
							to={`/money/payouts/${trainer!.id}`}
							className='underline decoration-line underline-offset-4 hover:decoration-ink'
						>
							{trainer!.name}
						</Link>
					],
					['Комиссия FIT.ME', `${commissionPercent ?? 0}%`],
					['Тренеру', money(Number(trainerAmount) - Number(trainerRefund))]
				]}
			/>
		</Card>
	)
}

const Actions = ({ payment }: { payment: TPaymentCard }) => {
	const canEdit = useCanEdit('payments')
	const [isRefund, setIsRefund] = useState(false)
	const check = useAction(() => post(`/payments/${payment.id}/check`), 'Банк ответил')
	const { status, provider } = payment
	if (!canEdit)
		return (
			<Card title='Действия'>
				<p className='text-ink-soft'>Деньги возвращают супер-админ и сотрудник финансов.</p>
			</Card>
		)
	if (provider === 'APPLE')
		return (
			<Card title='Действия'>
				<p className='text-ink-soft'>
					Это покупка через Apple. Деньги за неё возвращает только Apple: человек подаёт просьбу на
					странице reportaproblem.apple.com. Когда Apple вернёт деньги, статус здесь изменится сам.
				</p>
			</Card>
		)
	return (
		<Card title='Действия'>
			{status === 'SUCCESS' ? (
				<div className='grid gap-3'>
					<Button
						look='danger'
						onClick={() => setIsRefund(true)}
					>
						Вернуть деньги
					</Button>
					<p className='text-sm text-ink-soft'>Возврат и его причина останутся в журнале.</p>
				</div>
			) : status === 'REFUNDED' ? (
				<p className='text-ink-soft'>Деньги уже возвращены полностью.</p>
			) : (
				<div className='grid gap-3'>
					<Button
						isBusy={check.isPending}
						onClick={() => check.mutate(undefined)}
					>
						Спросить банк
					</Button>
					<p className='text-sm text-ink-soft'>
						Если человек говорит, что деньги списались, проверьте платёж ещё раз. Когда банк
						подтвердит оплату, покупка откроется сама.
					</p>
				</div>
			)}
			{isRefund && (
				<Refund
					payment={payment}
					onClose={() => setIsRefund(false)}
				/>
			)}
		</Card>
	)
}

const Refund = ({ payment, onClose }: { payment: TPaymentCard; onClose: () => void }) => {
	const refunded = Number(payment.refundedAmount)
	const left = Number(payment.amount) - refunded
	const [kind, setKind] = useState<'whole' | 'part'>('whole')
	const [text, setText] = useState('')
	const [isTransferred, setIsTransferred] = useState(false)
	const [isPremiumClosed, setIsPremiumClosed] = useState(true)
	const amount = kind === 'whole' ? left : Number(text)
	// Payme умеет отменить только весь чек
	const isByHand = payment.provider === 'PAYME' && (kind === 'part' || refunded > 0)
	const isPremium =
		payment.product === 'SUBSCRIPTION' &&
		!!payment.accessUntil &&
		new Date(payment.accessUntil) > new Date()
	const refund = useAction(
		(reason: string) =>
			post(`/payments/${payment.id}/refund`, {
				reason,
				amount,
				isManual: isByHand || isTransferred,
				isPremiumClosed: isPremium && isPremiumClosed
			}),
		'Возврат записан',
		onClose
	)
	return (
		<ReasonDialog
			title='Вернуть деньги?'
			text={`${payment.user?.name ?? 'Аккаунт удалён'}, оплачено ${money(payment.amount)}${
				refunded ? `, из них уже возвращено ${money(refunded)}` : ''
			}.`}
			button={amount > 0 && amount <= left ? `Вернуть ${money(amount)}` : 'Вернуть'}
			isDanger
			isBusy={refund.isPending}
			canSubmit={amount > 0 && (kind === 'whole' || amount < left) && (!isByHand || isTransferred)}
			onSubmit={refund.mutate}
			onClose={onClose}
		>
			<Tabs
				label='Сколько вернуть'
				value={kind}
				onChange={setKind}
				items={[
					{ value: 'whole', text: refunded ? 'Весь остаток' : 'Всю сумму' },
					{ value: 'part', text: 'Часть' }
				]}
			/>
			{kind === 'part' && (
				<Field
					label='Сколько вернуть, сум'
					hint={`Меньше ${money(left)}.`}
				>
					{id => (
						<input
							id={id}
							inputMode='numeric'
							value={text}
							onChange={({ target }) => setText(target.value.replace(/\D/g, '').slice(0, 10))}
							className='input'
						/>
					)}
				</Field>
			)}
			{isByHand && (
				<p className='rounded-xl bg-[#FFF6DC] px-3 py-2 text-[#5E3B00]'>
					Payme возвращает только всю сумму сразу. Переведите эту часть человеку на карту сами, а
					затем отметьте это здесь.
				</p>
			)}
			<div>
				<Check
					value={isTransferred}
					onChange={setIsTransferred}
				>
					Деньги уже переведены на карту вручную
				</Check>
				{isPremium && (
					<Check
						value={isPremiumClosed}
						onChange={setIsPremiumClosed}
					>
						Убрать оплаченные дни Premium
					</Check>
				)}
			</div>
		</ReasonDialog>
	)
}
