import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { get, post, put } from '../api'
import { LeaveGuard, NumberInput, SaveBar, newKey, removeAt, replaceAt } from '../builder/shared'
import { Check, PhotoField, type TFullText, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { TrainerField } from '../money/Promo'
import { NumberField } from '../money/Tariffs'
import { useCanEdit } from '../session'
import { nameOf, toInput } from '../texts'
import type { TGoal, TMarathonFull, TMarathonKind, TText } from '../types'
import { Button, Card, Field, Notice, PageHead, Skeleton } from '../ui'

import { Failed, GOALS, KINDS, LIST, useMarathon } from './shared'

const today = () => toInput(new Date()).slice(0, 10)
const later = (days: number) => toInput(new Date(Date.now() + days * 86_400_000)).slice(0, 10)
const dayOf = (value?: string | null) => value?.slice(0, 10) ?? ''

type TPackage = {
	key: string
	id?: string
	name: TFullText
	about: TFullText
	price: string
	places: string
	hasCoach: boolean
	isViewer: boolean
}
type TStream = {
	key: string
	id?: string
	goal: TGoal
	workoutPlanId: string
	nutritionPlanId: string
}

const newPackage = (values: Partial<TPackage> = {}): TPackage => ({
	key: newKey(),
	name: fullText(),
	about: fullText(),
	price: '0',
	places: '',
	hasCoach: false,
	isViewer: false,
	...values
})
const newStream = (goal: TGoal): TStream => ({
	key: newKey(),
	goal,
	workoutPlanId: '',
	nutritionPlanId: ''
})
const formOf = (item?: TMarathonFull) => ({
	kind: item?.kind ?? ('MASS' as TMarathonKind),
	ownerId: item?.ownerId ?? '',
	isFitMe: item?.isFitMe ?? true,
	name: fullText(item?.name),
	about: fullText(item?.about),
	image: item?.image?.startsWith('/media/') ? '' : (item?.image ?? ''),
	startsAt: dayOf(item?.startsAt) || later(14),
	days: String(item?.days ?? 30),
	joinUntil: dayOf(item?.joinUntil) || later(13),
	earlyPercent: item?.earlyPercent ? String(item.earlyPercent) : '',
	earlyUntil: dayOf(item?.earlyUntil),
	premiumPercent: item?.premiumPercent ? String(item.premiumPercent) : '',
	isByRequest: item?.isByRequest ?? false,
	isListed: item?.isListed ?? true,
	isBannerAsked: item?.isBannerAsked ?? false,
	isFeatured: item?.isFeatured ?? false,
	givesPremium: item?.givesPremium ?? false,
	rewardDays: item?.rewardDays ? String(item.rewardDays) : '',
	isAutoCheck: item?.isAutoCheck ?? true,
	allowedMisses: String(item?.allowedMisses ?? 3),
	showRating: item?.showRating ?? true,
	teamSize: item ? String(item.teamSize || '') : '10',
	isFeedOpen: item?.isFeedOpen ?? true,
	ownerShare: item ? String(item.ownerShare ?? '') : '50',
	packages: item?.packages.map(({ id, name, about, price, places, hasCoach, isViewer }) => ({
		key: id,
		id,
		name: fullText(name),
		about: fullText(about),
		price: String(price),
		places: String(places ?? ''),
		hasCoach,
		isViewer
	})) ?? [newPackage({ name: { ru: 'Участник', uz: 'Ishtirokchi', en: 'Participant' } })],
	streams: item?.streams.map(({ id, goal, workoutPlanId, nutritionPlanId }) => ({
		key: id,
		id,
		goal,
		workoutPlanId: workoutPlanId ?? '',
		nutritionPlanId: nutritionPlanId ?? ''
	})) ?? [newStream('ANY')]
})
type TForm = ReturnType<typeof formOf>

const hasText = ({ ru, uz, en }: TFullText) => !!(ru.trim() || uz.trim() || en.trim())
/** Чего не хватает, чтобы сохранить. Остальное проверяется перед открытием набора */
const problemOf = (form: TForm, isOpen: boolean) => {
	if (isOpen) return null
	const days = Number(form.days)
	if (!hasText(form.name)) return 'Напишите название.'
	if (!form.startsAt || !form.joinUntil) return 'Укажите даты.'
	if (days < 3 || days > 120) return 'Марафон длится от 3 до 120 дней.'
	if (form.joinUntil > form.startsAt) return 'Запись должна закончиться не позже дня старта.'
	if (Number(form.earlyPercent) > 70 || Number(form.premiumPercent) > 70)
		return 'Скидка не может быть больше 70%.'
	if (Number(form.earlyPercent) && !form.earlyUntil)
		return 'Укажите, до какого дня действует скидка за раннюю запись.'
	if (Number(form.allowedMisses) > 60) return 'Пропусков может быть не больше 60.'
	if (Number(form.teamSize) > 50) return 'В команде не больше 50 человек.'
	if (Number(form.rewardDays) > 365) return 'Подарок не больше 365 дней Premium.'
	if (form.ownerId && Number(form.ownerShare) > 100) return 'Доля не может быть больше 100%.'
	if (form.packages.some(({ name }) => !hasText(name))) return 'Назовите каждый пакет.'
	return null
}
/** key нужен только списку на экране: у новых строк ещё нет id */
const withoutKey = <T extends { key: unknown }>(item: T) => {
	const copy: Partial<T> = { ...item }
	delete copy.key
	return copy
}

const bodyOf = (form: TForm) => ({
	...form,
	ownerId: form.ownerId || null,
	image: form.image || null,
	days: Number(form.days),
	earlyPercent: Number(form.earlyPercent),
	earlyUntil: form.earlyUntil || null,
	premiumPercent: Number(form.premiumPercent),
	rewardDays: Number(form.rewardDays),
	allowedMisses: Number(form.allowedMisses),
	teamSize: Number(form.teamSize),
	ownerShare: form.ownerShare ? Number(form.ownerShare) : null,
	packages: form.packages.map(item => ({
		...withoutKey(item),
		price: Number(item.price),
		places: Number(item.places) || null
	})),
	streams: form.streams.map(item => ({
		...withoutKey(item),
		workoutPlanId: item.workoutPlanId || null,
		nutritionPlanId: item.nutritionPlanId || null
	}))
})

export const MarathonForm = () => {
	const { data, error, isLoading } = useMarathon()
	if (error) return <Failed text={error.message} />
	if (isLoading) return <Skeleton />
	return (
		<Form
			key={data?.id ?? 'new'}
			marathon={data}
		/>
	)
}

const Form = ({ marathon }: { marathon?: TMarathonFull }) => {
	const canEdit = useCanEdit('marathons')
	const navigate = useNavigate()
	const [form, setForm] = useState(() => formOf(marathon))
	const isDirty = useRef(false)
	const change = (values: Partial<TForm>) => {
		isDirty.current = true
		setForm(old => ({ ...old, ...values }))
	}
	const isOpen = !!marathon && !['DRAFT', 'WAITING'].includes(marathon.phase)
	const isOver = marathon?.phase === 'FINISHED' || marathon?.phase === 'CANCELED'
	const save = useAction(
		() =>
			marathon
				? put<{ id: string }>(`/marathons/${marathon.id}`, bodyOf(form))
				: post<{ id: string }>('/marathons', bodyOf(form)),
		'Марафон сохранён',
		({ id }) => {
			isDirty.current = false
			navigate(marathon ? `/marathons/${id}` : `/marathons/${id}/tasks`, { replace: !marathon })
		}
	)
	if (!canEdit || isOver)
		return (
			<Navigate
				to={marathon ? `/marathons/${marathon.id}` : '/marathons'}
				replace
			/>
		)
	const setPackage = (index: number, values: Partial<TPackage>) =>
		change({ packages: replaceAt(form.packages, index, item => ({ ...item, ...values })) })
	return (
		<>
			<LeaveGuard isDirty={() => isDirty.current} />
			<PageHead
				title={marathon ? nameOf(marathon.name) : 'Новый марафон'}
				hint={
					marathon
						? undefined
						: 'Сначала сохраните условия, затем составьте задания по дням. Марафон никто не увидит, пока вы не откроете набор.'
				}
				back={marathon ? { to: `/marathons/${marathon.id}`, text: 'К марафону' } : LIST}
			/>
			{isOpen && (
				<div className='mb-4'>
					<Notice>
						Набор уже открыт, поэтому даты, цены, потоки и команды менять нельзя: люди согласились
						на них. Описание, число мест и показ в приложении менять можно, а пропусков можно
						разрешить только больше.
					</Notice>
				</div>
			)}
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<Card title='О марафоне'>
					<div className='grid gap-5'>
						<fieldset
							disabled={isOpen}
							className='min-w-0'
						>
							<TextField
								label='Название'
								value={form.name}
								maxLength={80}
								onChange={name => change({ name })}
							/>
						</fieldset>
						<TextField
							label='Описание'
							hint='Что будет происходить, кому подойдёт и что человек получит. Если текста на каком-то языке нет, показывается русский.'
							value={form.about}
							rows={6}
							maxLength={3000}
							onChange={about => change({ about })}
						/>
						<PhotoField
							label='Обложка'
							path='/ads/file'
							value={form.image}
							onChange={image => change({ image })}
						/>
					</div>
				</Card>
				<fieldset
					disabled={isOpen}
					className='grid min-w-0 gap-4'
				>
					<Card title='Кто проводит'>
						<div className='grid items-start gap-4 md:grid-cols-2'>
							<Field
								label='Формат'
								hint='Про: небольшая группа с общим чатом. Массовый: места не ограничены, вместо общего чата лента и чаты команд.'
							>
								{id => (
									<select
										id={id}
										value={form.kind}
										onChange={({ target }) => change({ kind: target.value as TMarathonKind })}
										className='input'
									>
										{Object.entries(KINDS).map(([value, text]) => (
											<option
												key={value}
												value={value}
											>
												{text}
											</option>
										))}
									</select>
								)}
							</Field>
							<TrainerField
								value={form.ownerId}
								chosen={marathon?.owner}
								hint='Он ведёт ленту и проверяет отчёты в приложении. Если никого не выбрать, марафон проводит FIT.ME.'
								onChange={ownerId => change({ ownerId })}
							/>
							{form.ownerId && (
								<>
									<NumberField
										label='Доля организатора, %'
										hint='С каждой оплаты. Пустое поле: по комиссии его тарифа.'
										value={form.ownerShare}
										onChange={ownerShare => change({ ownerShare })}
									/>
									<Check
										value={form.isFitMe}
										onChange={isFitMe => change({ isFitMe })}
									>
										Показывать как совместный марафон с FIT.ME
									</Check>
								</>
							)}
						</div>
					</Card>
					<Card title='Даты и условия'>
						<div className='grid items-start gap-4 md:grid-cols-3'>
							<DayField
								label='Старт'
								value={form.startsAt}
								onChange={startsAt => change({ startsAt })}
							/>
							<NumberField
								label='Сколько дней'
								hint='От 3 до 120.'
								value={form.days}
								isRequired
								onChange={days => change({ days })}
							/>
							<DayField
								label='Записаться можно до'
								hint='Включительно, не позже дня старта.'
								value={form.joinUntil}
								onChange={joinUntil => change({ joinUntil })}
							/>
							<NumberField
								label='Скидка за раннюю запись, %'
								hint='Пустое поле: без скидки.'
								value={form.earlyPercent}
								onChange={earlyPercent => change({ earlyPercent })}
							/>
							<DayField
								label='Ранняя скидка до'
								hint='Включительно.'
								value={form.earlyUntil}
								onChange={earlyUntil => change({ earlyUntil })}
							/>
							<NumberField
								label='Скидка с Premium, %'
								hint='Считается от цены после ранней скидки.'
								value={form.premiumPercent}
								onChange={premiumPercent => change({ premiumPercent })}
							/>
						</div>
						<div className='mt-3'>
							<Check
								value={form.isByRequest}
								onChange={isByRequest => change({ isByRequest })}
							>
								Участие по заявке: организатор принимает каждого сам
							</Check>
						</div>
					</Card>
				</fieldset>
				<Card
					title='Пакеты участия'
					action={
						!isOpen &&
						form.packages.length < 4 && (
							<Button onClick={() => change({ packages: [...form.packages, newPackage()] })}>
								<Plus size={18} />
								Добавить пакет
							</Button>
						)
					}
				>
					<div className='grid gap-6'>
						{form.packages.map((item, index) => (
							<div
								key={item.key}
								className='grid gap-3 border-t border-line pt-5 first:border-0 first:pt-0'
							>
								<fieldset
									disabled={isOpen}
									className='grid min-w-0 gap-3'
								>
									<TextField
										label={`Пакет ${index + 1}: название`}
										value={item.name}
										maxLength={40}
										onChange={name => setPackage(index, { name })}
									/>
									<TextField
										label='Что входит'
										value={item.about}
										rows={2}
										maxLength={500}
										onChange={about => setPackage(index, { about })}
									/>
								</fieldset>
								<div className='grid items-start gap-3 sm:grid-cols-2 md:grid-cols-4'>
									<fieldset disabled={isOpen}>
										<Field
											label='Цена, сум'
											hint={item.isViewer ? 'Болельщики смотрят бесплатно.' : 'Ноль: бесплатно.'}
										>
											{id => (
												<NumberInput
													id={id}
													maxLength={9}
													value={item.isViewer ? '0' : item.price}
													onChange={price => setPackage(index, { price })}
												/>
											)}
										</Field>
									</fieldset>
									<Field
										label='Мест'
										hint='Пустое поле: без ограничений.'
									>
										{id => (
											<NumberInput
												id={id}
												maxLength={6}
												value={item.places}
												onChange={places => setPackage(index, { places })}
											/>
										)}
									</Field>
									<fieldset
										disabled={isOpen}
										className='md:col-span-2 md:pt-6'
									>
										<Check
											value={item.hasCoach && !item.isViewer}
											onChange={hasCoach =>
												setPackage(index, { hasCoach, ...(hasCoach && { isViewer: false }) })
											}
										>
											С тренером: отчёты проверяет организатор
										</Check>
										<Check
											value={item.isViewer}
											onChange={isViewer =>
												setPackage(index, { isViewer, ...(isViewer && { hasCoach: false }) })
											}
										>
											Болельщик: видит ленту, заданий не выполняет
										</Check>
									</fieldset>
								</div>
								{!isOpen && form.packages.length > 1 && (
									<div>
										<Button
											look='danger'
											onClick={() => change({ packages: removeAt(form.packages, index) })}
										>
											<Trash2 size={18} />
											Убрать пакет
										</Button>
									</div>
								)}
							</div>
						))}
					</div>
				</Card>
				<fieldset
					disabled={isOpen}
					className='min-w-0'
				>
					<Streams
						ownerId={form.ownerId}
						marathon={marathon}
						streams={form.streams}
						onChange={streams => change({ streams })}
					/>
				</fieldset>
				<Card title='Правила'>
					<div className='grid items-start gap-4 md:grid-cols-3'>
						<NumberField
							label='Сколько дней можно пропустить'
							hint='Пропуск: день, за который не сделано ни одного задания. Кто пропустил больше, значок финишёра не получит.'
							value={form.allowedMisses}
							isRequired
							onChange={allowedMisses => change({ allowedMisses })}
						/>
						<fieldset disabled={isOpen}>
							<NumberField
								label='Человек в команде'
								hint='Система разделит участников на старте. Пустое поле: без команд.'
								value={form.teamSize}
								onChange={teamSize => change({ teamSize })}
							/>
						</fieldset>
						<NumberField
							label='Подарок финишёрам, дней Premium'
							hint='Начислится сам в день финала. Пустое поле: только значок.'
							value={form.rewardDays}
							onChange={rewardDays => change({ rewardDays })}
						/>
					</div>
					<div className='mt-3 grid md:grid-cols-2 md:gap-x-6'>
						<Check
							value={form.isAutoCheck}
							onChange={isAutoCheck => change({ isAutoCheck })}
						>
							Отчёты засчитываются сами. Спорные и 5% случайных смотрит сотрудник
						</Check>
						<fieldset disabled={isOpen}>
							<Check
								value={form.givesPremium}
								onChange={givesPremium => change({ givesPremium })}
							>
								Участнику открыт Premium до конца марафона
							</Check>
						</fieldset>
						<Check
							value={form.showRating}
							onChange={showRating => change({ showRating })}
						>
							Участники видят рейтинг
						</Check>
						<Check
							value={form.isFeedOpen}
							onChange={isFeedOpen => change({ isFeedOpen })}
						>
							Участники могут писать в ленту
						</Check>
					</div>
				</Card>
				<Card title='Где показывать'>
					<div className='grid md:grid-cols-2 md:gap-x-6'>
						<Check
							value={form.isListed}
							onChange={isListed => change({ isListed })}
						>
							В каталоге марафонов. Если выключить, войти можно только по ссылке
						</Check>
						<Check
							value={form.isFeatured}
							onChange={isFeatured => change({ isFeatured })}
						>
							На главном экране приложения, пока идёт набор
							{form.isBannerAsked && !form.isFeatured ? ' (организатор просит об этом)' : ''}
						</Check>
					</div>
				</Card>
				<SaveBar
					problem={problemOf(form, isOpen)}
					isBusy={save.isPending}
				>
					{marathon ? 'Изменения увидят после сохранения.' : 'Дальше: задания по дням.'}
				</SaveBar>
			</form>
		</>
	)
}

const DayField = ({
	label,
	hint,
	value,
	onChange
}: {
	label: string
	hint?: string
	value: string
	onChange: (value: string) => void
}) => (
	<Field
		label={label}
		hint={hint}
	>
		{id => (
			<input
				id={id}
				type='date'
				min={today()}
				value={value}
				onChange={({ target }) => onChange(target.value)}
				className='input'
			/>
		)}
	</Field>
)

type TPlans = {
	workouts: { id: string; title: TText }[]
	nutrition: { id: string; name: TText }[]
}
const Streams = ({
	ownerId,
	marathon,
	streams,
	onChange
}: {
	ownerId: string
	marathon?: TMarathonFull
	streams: TStream[]
	onChange: (streams: TStream[]) => void
}) => {
	const { data } = useQuery({
		queryKey: ['/marathons/plans', ownerId],
		queryFn: () => get<TPlans>('/marathons/plans', { ownerId })
	})
	const isOne = streams.length === 1
	const set = (index: number, values: Partial<TStream>) =>
		onChange(replaceAt(streams, index, item => ({ ...item, ...values })))
	/** Выбранная программа могла уйти из каталога: в списке она всё равно нужна */
	const listOf = (index: number, kind: 'workout' | 'nutrition') => {
		const before = marathon?.streams[index]
		const saved =
			kind === 'workout'
				? before?.workoutPlan && { id: before.workoutPlan.id, name: before.workoutPlan.title }
				: before?.nutritionPlan
		const items =
			(kind === 'workout'
				? data?.workouts.map(({ id, title }) => ({ id, name: title }))
				: data?.nutrition) ?? []
		return saved && !items.some(({ id }) => id === saved.id) ? [saved, ...items] : items
	}
	return (
		<Card
			title='Программы и потоки'
			action={
				streams.length < 3 && (
					<Button
						onClick={() =>
							onChange(
								isOne
									? [{ ...streams[0], goal: 'LOSS' }, newStream('GAIN')]
									: [...streams, newStream('ANY')]
							)
						}
					>
						<Plus size={18} />
						Добавить поток
					</Button>
				)
			}
		>
			<p className='mb-4 text-ink-soft'>
				Потоки нужны, если у участников разные цели: человек выберет свой при записи. Программа и
				план питания открываются участнику в день старта, даже без Premium.
			</p>
			<div className='grid gap-5'>
				{streams.map((stream, index) => (
					<div
						key={stream.key}
						className='grid items-end gap-3 md:grid-cols-[200px_minmax(0,1fr)_minmax(0,1fr)_auto]'
					>
						{isOne ? (
							<p className='pb-2.5 font-semibold'>Одна программа для всех</p>
						) : (
							<Field label={`Поток ${index + 1}`}>
								{id => (
									<select
										id={id}
										value={stream.goal}
										onChange={({ target }) => set(index, { goal: target.value as TGoal })}
										className='input'
									>
										<option value='LOSS'>{GOALS.LOSS}</option>
										<option value='GAIN'>{GOALS.GAIN}</option>
										<option value='ANY'>поддержание формы</option>
									</select>
								)}
							</Field>
						)}
						<Field label='Программа тренировок'>
							{id => (
								<select
									id={id}
									value={stream.workoutPlanId}
									onChange={({ target }) => set(index, { workoutPlanId: target.value })}
									className='input'
								>
									<option value=''>без программы</option>
									{listOf(index, 'workout').map(item => (
										<option
											key={item.id}
											value={item.id}
										>
											{nameOf(item.name)}
										</option>
									))}
								</select>
							)}
						</Field>
						<Field label='План питания'>
							{id => (
								<select
									id={id}
									value={stream.nutritionPlanId}
									onChange={({ target }) => set(index, { nutritionPlanId: target.value })}
									className='input'
								>
									<option value=''>без плана</option>
									{listOf(index, 'nutrition').map(item => (
										<option
											key={item.id}
											value={item.id}
										>
											{nameOf(item.name)}
										</option>
									))}
								</select>
							)}
						</Field>
						{!isOne && (
							<Button
								look='danger'
								aria-label={`Убрать поток ${index + 1}`}
								onClick={() => onChange(removeAt(streams, index))}
							>
								<Trash2 size={18} />
							</Button>
						)}
					</div>
				))}
			</div>
		</Card>
	)
}
