import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import { get, patch, post } from '../api'
import { useAction, useDelayed, useList, usePage } from '../hooks'
import { useCanEdit } from '../session'
import { date, fromInput, nameOf, number, toInput } from '../texts'
import type { TProductKind, TPromoCode, TTariff, TTrainerRow } from '../types'
import { Badge, Button, Dialog, Field, Pager, SearchBox, Table, Tabs } from '../ui'

const FILTERS = { ACTIVE: 'Действуют', ENDED: 'Закончились' }
type TFilter = keyof typeof FILTERS

const GOODS: Record<TProductKind, string> = {
	SUBSCRIPTION: 'Premium',
	WORKOUT_PLAN: 'Программы тренировок',
	NUTRITION_PLAN: 'Планы питания',
	COACHING: 'Услуги тренеров',
	TRAINER_TARIFF: 'Тарифы тренеров',
	MARATHON: 'Участие в марафонах'
}

const targetOf = ({ product, plan, trainer }: TPromoCode) => {
	if (plan) return `Premium: ${nameOf(plan.name)}`
	const goods = product
		? GOODS[product]
		: trainer
			? 'Программы и планы'
			: 'Premium, программы и планы'
	return trainer ? `${goods}, тренер ${trainer.name}` : goods
}

export const Promo = () => {
	const canEdit = useCanEdit('promo')
	const { filter, searchTerm, page, change } = useList<TFilter>('ACTIVE')
	const [isOpen, setIsOpen] = useState(false)
	const { data, isLoading, isPlaceholderData, error } = usePage<TPromoCode>(
		'/promo-codes',
		{ status: filter, searchTerm },
		page
	)
	const turn = useAction(
		({ id, isActive }: TPromoCode) => patch(`/promo-codes/${id}`, { isActive: !isActive }),
		'Готово'
	)
	return (
		<>
			<div className='mb-4 grid gap-3'>
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<SearchBox
						value={searchTerm}
						placeholder='Код'
						onChange={search => change({ search })}
					/>
					{canEdit && (
						<Button
							look='main'
							onClick={() => setIsOpen(true)}
						>
							<Plus size={18} />
							Новый промокод
						</Button>
					)}
				</div>
				<Tabs
					label='Какие промокоды'
					value={filter}
					onChange={value => change({ filter: value })}
					items={Object.entries(FILTERS).map(([value, text]) => ({
						value: value as TFilter,
						text
					}))}
				/>
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={searchTerm ? 'Такого кода здесь нет.' : 'Здесь пока нет промокодов.'}
				columns={[
					{ title: 'Код', cell: ({ code }) => <b className='break-all'>{code}</b> },
					{ title: 'Скидка', isRight: true, cell: ({ percent }) => `${percent}%` },
					{ title: 'На что', cell: targetOf },
					{
						title: 'Использован',
						isRight: true,
						cell: ({ used, limit }) =>
							limit ? `${number(used)} из ${number(limit)}` : number(used)
					},
					{
						title: 'Действует до',
						cell: ({ expiresAt }) => (expiresAt ? date(expiresAt) : 'без срока')
					},
					{
						title: 'Статус',
						cell: ({ isActive, isEnded }) =>
							!isActive ? (
								<Badge tone='grey'>Выключен</Badge>
							) : isEnded ? (
								<Badge tone='yellow'>Закончился</Badge>
							) : (
								<Badge tone='green'>Действует</Badge>
							)
					},
					...(canEdit
						? [
								{
									title: 'Действия',
									isRight: true,
									cell: (promo: TPromoCode) =>
										promo.isActive && promo.isEnded ? null : (
											<Button
												isBusy={turn.isPending && turn.variables?.id === promo.id}
												aria-label={`${promo.isActive ? 'Выключить' : 'Включить'} ${promo.code}`}
												onClick={() => turn.mutate(promo)}
											>
												{promo.isActive ? 'Выключить' : 'Включить'}
											</Button>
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
			{isOpen && <PromoDialog onClose={() => setIsOpen(false)} />}
		</>
	)
}

/** На что действует код. «plan:…» — один тариф Premium */
type TGoods = 'ALL' | TProductKind | 'TRAINER' | `plan:${string}`

const PromoDialog = ({ onClose }: { onClose: () => void }) => {
	const [code, setCode] = useState('')
	const [percent, setPercent] = useState('')
	const [goods, setGoods] = useState<TGoods>('ALL')
	const [trainerId, setTrainerId] = useState('')
	const [limit, setLimit] = useState('')
	const [day, setDay] = useState('')
	const { data: tariffs = [] } = useQuery({
		queryKey: ['/tariffs'],
		queryFn: () => get<TTariff[]>('/tariffs')
	})
	const create = useAction(
		() =>
			post('/promo-codes', {
				code,
				percent: Number(percent),
				...(goods.startsWith('plan:')
					? { product: 'SUBSCRIPTION', planId: goods.slice(5) }
					: goods === 'TRAINER'
						? { trainerId }
						: goods !== 'ALL' && { product: goods }),
				limit: limit ? Number(limit) : undefined,
				// Последний день входит целиком
				expiresAt: day ? fromInput(`${day}T23:59`) : undefined
			}),
		'Промокод создан',
		onClose
	)
	const isReady =
		/^[A-Z0-9]{3,20}$/.test(code) &&
		Number(percent) >= 1 &&
		Number(percent) <= 90 &&
		(goods !== 'TRAINER' || !!trainerId)
	return (
		<Dialog
			title='Новый промокод'
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (isReady) create.mutate(undefined)
				}}
			>
				<Field
					label='Код'
					hint='От 3 до 20 латинских букв и цифр. Человек может вводить и маленькими буквами.'
				>
					{id => (
						<input
							id={id}
							value={code}
							maxLength={20}
							autoComplete='off'
							onChange={({ target }) =>
								setCode(target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
							}
							className='input'
						/>
					)}
				</Field>
				<Field
					label='Скидка, %'
					hint='От 1 до 90.'
				>
					{id => (
						<input
							id={id}
							inputMode='numeric'
							value={percent}
							onChange={({ target }) => setPercent(target.value.replace(/\D/g, '').slice(0, 2))}
							className='input'
						/>
					)}
				</Field>
				<Field label='На что действует'>
					{id => (
						<select
							id={id}
							value={goods}
							onChange={({ target }) => setGoods(target.value as TGoods)}
							className='input'
						>
							<option value='ALL'>Premium, программы и планы</option>
							<option value='SUBSCRIPTION'>Premium, любой тариф</option>
							{tariffs.map(({ id: planId, name }) => (
								<option
									key={planId}
									value={`plan:${planId}`}
								>
									Premium: {nameOf(name)}
								</option>
							))}
							<option value='WORKOUT_PLAN'>{GOODS.WORKOUT_PLAN}</option>
							<option value='NUTRITION_PLAN'>{GOODS.NUTRITION_PLAN}</option>
							<option value='TRAINER_TARIFF'>{GOODS.TRAINER_TARIFF}</option>
							<option value='MARATHON'>{GOODS.MARATHON}</option>
							<option value='TRAINER'>Программы и планы одного тренера</option>
						</select>
					)}
				</Field>
				{goods === 'TRAINER' && (
					<TrainerField
						value={trainerId}
						onChange={setTrainerId}
					/>
				)}
				<Field
					label='Сколько раз можно использовать'
					hint='Пустое поле: сколько угодно. Один человек платит с этим кодом один раз.'
				>
					{id => (
						<input
							id={id}
							inputMode='numeric'
							value={limit}
							onChange={({ target }) => setLimit(target.value.replace(/\D/g, '').slice(0, 6))}
							className='input'
						/>
					)}
				</Field>
				<Field
					label='Последний день'
					hint='Пустое поле: без срока.'
				>
					{id => (
						<input
							id={id}
							type='date'
							min={toInput(new Date()).slice(0, 10)}
							value={day}
							onChange={({ target }) => setDay(target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!isReady}
						isBusy={create.isPending}
					>
						Создать промокод
					</Button>
				</div>
			</form>
		</Dialog>
	)
}

export const TrainerField = ({
	value,
	hint = 'Скидку даёт сам тренер: она уменьшит его доход, а не доход FIT.ME.',
	chosen,
	onChange
}: {
	value: string
	hint?: string
	/** Уже выбранный тренер: его может не быть среди найденных */
	chosen?: { id: string; name: string } | null
	onChange: (id: string) => void
}) => {
	const [term, setTerm] = useState('')
	const searchTerm = useDelayed(term.trim())
	const { data } = usePage<TTrainerRow>('/trainers', { filter: 'ALL', searchTerm }, 1)
	return (
		<div className='grid gap-2'>
			<Field
				label='Тренер'
				hint={hint}
			>
				{id => (
					<input
						id={id}
						type='search'
						placeholder='Имя, телефон или почта'
						value={term}
						onChange={({ target }) => {
							setTerm(target.value)
							if (!chosen) onChange('')
						}}
						className='input'
					/>
				)}
			</Field>
			<select
				aria-label='Выберите тренера'
				value={value}
				onChange={({ target }) => onChange(target.value)}
				className='input'
			>
				<option value=''>
					{data?.items.length === 0 ? 'Никого не нашли' : 'Выберите тренера'}
				</option>
				{chosen && !data?.items.some(({ id }) => id === chosen.id) && (
					<option value={chosen.id}>{chosen.name}</option>
				)}
				{data?.items.map(({ id, name }) => (
					<option
						key={id}
						value={id}
					>
						{name}
					</option>
				))}
			</select>
		</div>
	)
}
