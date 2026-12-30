import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { get, put } from '../api'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { date, money, nameOf, number, plural } from '../texts'
import type { TTrainerPlan, TTrainerTariff } from '../types'
import { Button, Card, Facts, Field, Notice, ReasonDialog } from '../ui'

const MONTHS = [1, 3, 6, 12]
const monthsText = (count: number) => `${count} ${plural(count, 'месяц', 'месяца', 'месяцев')}`
const usedOf = (used: number, limit: number | null) =>
	limit === null ? `${number(used)}, без ограничений` : `${number(used)} из ${number(limit)}`

/** Тариф одного тренера: условия, оплаченные месяцы и смена вручную */
export const TrainerTariff = ({ trainerId }: { trainerId: string }) => {
	const { rights } = useStaff()
	const canEdit = useCanEdit('trainers')
	const [isOpen, setIsOpen] = useState(false)
	const { data, error } = useQuery({
		queryKey: ['/trainers', trainerId, 'tariff'],
		queryFn: () => get<TTrainerPlan>(`/trainers/${trainerId}/tariff`)
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return null
	return (
		<Card title='Подписка тренера'>
			<Facts
				items={[
					['Тариф', `«${nameOf(data.name)}»${data.isUnpaid ? ', не оплачен' : ''}`],
					...(data.endsAt ? ([['Действует до', date(data.endsAt)]] as [string, string][]) : []),
					...(data.renewal
						? ([
								[
									'Автопродление',
									!data.renewal.isOn
										? 'выключено'
										: data.renewal.tries
											? 'карта не прошла, пробуем снова'
											: 'включено'
								]
							] as [string, string][])
						: []),
					['Ученики', usedOf(data.students, data.studentsLimit)],
					['Программы и планы в каталоге', usedOf(data.plans, data.plansLimit)],
					['Комиссия FIT.ME', `${data.commission}%`]
				]}
			/>
			{data.periods.length > 0 && (
				<details className='mt-3 text-sm'>
					<summary className='cursor-pointer py-1 font-semibold'>История</summary>
					<ul className='mt-1 grid gap-2 text-ink-soft'>
						{data.periods.map(({ id, tariff, startsAt, endsAt, canceledAt, staff, payment }) => (
							<li key={id}>
								«{nameOf(tariff.name)}», {date(startsAt)} – {date(endsAt)}
								{staff && `, выдал сотрудник: ${staff.name}`}
								{payment && (
									<>
										{', '}
										{rights.payments === 'none' ? (
											money(payment.amount)
										) : (
											<Link
												to={`/money/payments/${payment.id}`}
												className='underline'
											>
												{money(payment.amount)}
											</Link>
										)}
									</>
								)}
								{canceledAt && `. Отменён ${date(canceledAt)}`}
							</li>
						))}
					</ul>
				</details>
			)}
			{canEdit && (
				<Button
					className='mt-4 w-full'
					onClick={() => setIsOpen(true)}
				>
					Сменить тариф
				</Button>
			)}
			{isOpen && (
				<ChangeDialog
					trainerId={trainerId}
					current={data}
					onClose={() => setIsOpen(false)}
				/>
			)}
		</Card>
	)
}

const ChangeDialog = ({
	trainerId,
	current,
	onClose
}: {
	trainerId: string
	current: TTrainerPlan
	onClose: () => void
}) => {
	const [tariffId, setTariffId] = useState('')
	const [months, setMonths] = useState(1)
	const { data: tariffs = [] } = useQuery({
		queryKey: ['/trainer-tariffs'],
		queryFn: () => get<TTrainerTariff[]>('/trainer-tariffs')
	})
	const isFree = tariffs.find(({ id }) => id === tariffId)?.price === 0
	const save = useAction(
		(reason: string) =>
			put(`/trainers/${trainerId}/tariff`, {
				tariffId,
				reason,
				...(!isFree && { months })
			}),
		'Тариф изменён',
		onClose
	)
	return (
		<ReasonDialog
			title='Сменить тариф тренера'
			text={
				current.endsAt
					? 'Новый тариф начнёт действовать сразу, а оплаченный до этого срок сгорит. Деньги за него возвращают отдельно, в карточке платежа.'
					: 'Новый тариф начнёт действовать сразу. С карты тренера ничего не спишется.'
			}
			button='Сменить'
			canSubmit={!!tariffId}
			isBusy={save.isPending}
			onSubmit={save.mutate}
			onClose={onClose}
		>
			<Field label='Тариф'>
				{id => (
					<select
						id={id}
						value={tariffId}
						onChange={({ target }) => setTariffId(target.value)}
						className='input'
					>
						<option
							value=''
							disabled
						>
							Выберите тариф
						</option>
						{tariffs.map(({ id: value, name, price }) => (
							<option
								key={value}
								value={value}
							>
								{nameOf(name)}, {price ? `${money(price)} в месяц` : 'бесплатно'}
							</option>
						))}
					</select>
				)}
			</Field>
			{tariffId && !isFree && (
				<Field label='На сколько'>
					{id => (
						<select
							id={id}
							value={months}
							onChange={({ target }) => setMonths(Number(target.value))}
							className='input'
						>
							{MONTHS.map(count => (
								<option
									key={count}
									value={count}
								>
									{monthsText(count)}
								</option>
							))}
						</select>
					)}
				</Field>
			)}
		</ReasonDialog>
	)
}
