import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useCallback, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, put, remove } from '../api'
import { LeaveGuard, NumberInput } from '../builder/shared'
import { PushFields, PushPreview, ScreenSelect, emptyPush, isFull } from '../crm/push'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { TRIGGERS, number } from '../texts'
import type { TReadyText, TRule, TTeamSettings } from '../types'
import { Button, Card, Dialog, Facts, Field, Notice, PageHead, Skeleton } from '../ui'

const BACK = { to: '/mailings', text: 'Автоматические' }

export const RuleForm = () => {
	const { id = '' } = useParams()
	const isNew = id === 'new'
	const { data, error } = useQuery({
		queryKey: ['/rules', id],
		queryFn: () => get<TRule>(`/rules/${id}`),
		enabled: !isNew
	})
	if (error)
		return (
			<>
				<PageHead
					title='Правило'
					back={BACK}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!isNew && !data) return <Skeleton />
	return (
		<Form
			key={id}
			rule={data ?? null}
		/>
	)
}

/** Паузу и срок удобнее задавать часами, если они короткие, и днями, если длинные */
const HOURS = { 1: '1 час', 3: '3 часа', 6: '6 часов', 12: '12 часов', 24: '1 день' }
const LONG = { 48: '2 дня', 72: '3 дня', 120: '5 дней', 168: '7 дней', 336: '14 дней' }
const PERIODS: Record<number, string> = { ...HOURS, ...LONG }

const Period = ({
	label,
	value,
	onChange
}: {
	label: string
	value: number
	onChange: (hours: number) => void
}) => (
	<Field label={label}>
		{id => (
			<select
				id={id}
				value={value}
				onChange={({ target }) => onChange(Number(target.value))}
				className='input'
			>
				{Object.entries({ [value]: `${value} ч`, ...PERIODS }).map(([hours, text]) => (
					<option
						key={hours}
						value={hours}
					>
						{text}
					</option>
				))}
			</select>
		)}
	</Field>
)

const Step = ({
	index,
	title,
	children
}: {
	index: number
	title: string
	children: ReactNode
}) => (
	<Card
		title={
			<span className='flex items-center gap-2.5'>
				<span className='grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-sm text-white'>
					{index}
				</span>
				{title}
			</span>
		}
	>
		{children}
	</Card>
)

const Form = ({ rule }: { rule: TRule | null }) => {
	const navigate = useNavigate()
	const canEdit = useCanEdit('mailings')
	const isChanged = useRef(false)
	const isDirty = useCallback(() => isChanged.current, [])
	const [isErasing, setIsErasing] = useState(false)
	const [form, setForm] = useState(() => ({
		name: rule?.name ?? '',
		isOn: rule?.isOn ?? false,
		trigger: rule?.trigger ?? 'FOOD_STOPPED',
		days: String(rule?.days ?? 3),
		hasPush: rule ? !!rule.title : true,
		push: rule?.title && rule.body ? { title: rule.title, body: rule.body } : emptyPush(),
		screen: rule?.screen ?? 'HOME',
		isOffer: rule?.isOffer ?? false,
		waitHours: rule?.waitHours ?? 48,
		hasTask: rule?.hasTask ?? false,
		taskText: rule?.taskText ?? '',
		taskHours: rule?.taskHours ?? 24,
		isPhoneOnly: rule?.isPhoneOnly ?? true,
		dailyLimit: String(rule?.dailyLimit ?? 20),
		scriptId: rule?.scriptId ?? ''
	}))
	const set = (values: Partial<typeof form>) => {
		isChanged.current = true
		setForm(old => ({ ...old, ...values }))
	}
	const { data: scripts } = useQuery({
		queryKey: ['/ready-texts', 'TALK'],
		queryFn: () => get<TReadyText[]>('/ready-texts', { kind: 'TALK' })
	})
	const { data: settings } = useQuery({
		queryKey: ['/team-settings'],
		queryFn: () => get<TTeamSettings>('/team-settings')
	})
	const save = useAction(
		() => {
			const { hasPush, push, days, dailyLimit, scriptId, ...rest } = form
			const body = {
				...rest,
				days: Number(days),
				dailyLimit: Number(dailyLimit),
				title: hasPush ? push.title : null,
				body: hasPush ? push.body : null,
				scriptId: scriptId || null
			}
			return rule ? put<TRule>(`/rules/${rule.id}`, body) : post<TRule>('/rules', body)
		},
		'Правило сохранено',
		({ id }) => {
			isChanged.current = false
			if (!rule) navigate(`/mailings/rules/${id}`, { replace: true })
		}
	)
	const erase = useAction(
		() => remove(`/rules/${rule?.id}`),
		'Правило удалено',
		() => {
			isChanged.current = false
			navigate(BACK.to, { replace: true })
		}
	)
	const { hasPush, hasTask, push } = form
	const missing =
		form.name.trim().length < 2
			? 'Дайте правилу название.'
			: !hasPush && !hasTask
				? 'Добавьте уведомление или задачу.'
				: hasPush && !(isFull(push.title) && isFull(push.body))
					? 'Заполните заголовок и текст на трёх языках.'
					: !form.days || Number(form.days) > 365
						? 'Укажите, через сколько дней сработает правило: от 0 до 365.'
						: hasTask && !(Number(form.dailyLimit) >= 1 && Number(form.dailyLimit) <= 1000)
							? 'Укажите, сколько задач можно создать за день: от 1 до 1000.'
							: null
	return (
		<>
			<LeaveGuard isDirty={isDirty} />
			<PageHead
				title={rule ? rule.name : 'Новое правило'}
				hint={TRIGGERS[form.trigger]?.when(Number(form.days))}
				back={BACK}
			/>
			<fieldset
				disabled={!canEdit}
				className='grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'
			>
				<div className='grid min-w-0 gap-4'>
					<Step
						index={1}
						title='Когда'
					>
						<div className='grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]'>
							<Field label='Что произошло'>
								{id => (
									<select
										id={id}
										value={form.trigger}
										onChange={({ target }) => set({ trigger: target.value })}
										className='input'
									>
										{Object.entries(TRIGGERS).map(([code, { name }]) => (
											<option
												key={code}
												value={code}
											>
												{name}
											</option>
										))}
									</select>
								)}
							</Field>
							<Field label='Сколько дней'>
								{id => (
									<NumberInput
										id={id}
										value={form.days}
										maxLength={3}
										onChange={days => set({ days })}
									/>
								)}
							</Field>
						</div>
					</Step>
					<Step
						index={2}
						title='Что сделать'
					>
						<Check
							value={hasPush}
							onChange={value => set({ hasPush: value })}
						>
							Отправить человеку уведомление
						</Check>
						{hasPush ? (
							<div className='mt-4 grid gap-5'>
								<PushFields
									value={push}
									onChange={value => set({ push: value })}
								/>
								<ScreenSelect
									value={form.screen}
									onChange={screen => set({ screen })}
								/>
								<div>
									<Check
										value={form.isOffer}
										onChange={isOffer => set({ isOffer })}
									>
										Это акция, скидка или реклама
									</Check>
									<p className='text-sm text-ink-soft'>
										По правилам App Store акции приходят на телефон только тем, кто на них
										согласился.
									</p>
								</div>
							</div>
						) : (
							<p className='text-ink-soft'>
								Без уведомления правило сразу поставит задачу координатору.
							</p>
						)}
					</Step>
					{hasPush && (
						<Step
							index={3}
							title='Подождать'
						>
							<Period
								label='Через сколько проверить, помогло ли уведомление'
								value={form.waitHours}
								onChange={waitHours => set({ waitHours })}
							/>
						</Step>
					)}
					<Step
						index={hasPush ? 4 : 3}
						title={hasPush ? 'Если не помогло' : 'Задача'}
					>
						<Check
							value={hasTask}
							onChange={value => set({ hasTask: value })}
						>
							Поставить задачу координатору
						</Check>
						{hasTask && (
							<div className='mt-4 grid gap-4'>
								<Field label='Что нужно сделать'>
									{id => (
										<textarea
											id={id}
											rows={2}
											maxLength={500}
											placeholder='Например: «Позвонить и узнать, что мешает»'
											value={form.taskText}
											onChange={({ target }) => set({ taskText: target.value })}
											className='input'
										/>
									)}
								</Field>
								<Field label='Готовый разговор'>
									{id => (
										<select
											id={id}
											value={form.scriptId}
											onChange={({ target }) => set({ scriptId: target.value })}
											className='input'
										>
											<option value=''>Без подсказки</option>
											{scripts?.map(script => (
												<option
													key={script.id}
													value={script.id}
												>
													{script.name}
												</option>
											))}
										</select>
									)}
								</Field>
								<div className='grid gap-4 sm:grid-cols-2'>
									<Period
										label='Срок задачи'
										value={form.taskHours}
										onChange={taskHours => set({ taskHours })}
									/>
									<Field label='Не больше задач в день'>
										{id => (
											<NumberInput
												id={id}
												value={form.dailyLimit}
												maxLength={4}
												onChange={dailyLimit => set({ dailyLimit })}
											/>
										)}
									</Field>
								</div>
								<Check
									value={form.isPhoneOnly}
									onChange={isPhoneOnly => set({ isPhoneOnly })}
								>
									Только если у человека указан телефон
								</Check>
							</div>
						)}
					</Step>
				</div>
				<div className='grid gap-4 lg:sticky lg:top-4'>
					<Card title='Правило'>
						<Field
							label='Название'
							hint='Так будет называться и задача.'
						>
							{id => (
								<input
									id={id}
									maxLength={100}
									value={form.name}
									onChange={({ target }) => set({ name: target.value })}
									className='input'
								/>
							)}
						</Field>
						<div className='mt-2'>
							<Check
								value={form.isOn}
								onChange={isOn => set({ isOn })}
							>
								Правило работает
							</Check>
						</div>
						<ul className='mt-2 grid gap-1 text-sm text-ink-soft'>
							{settings && (
								<li>
									Срабатывает с {settings.workFrom}:00 до {settings.workTo}:00 по Ташкенту.
								</li>
							)}
							<li>Человек получает не больше одного автоматического уведомления в день.</li>
							<li>На один и тот же случай правило срабатывает один раз.</li>
						</ul>
						{canEdit && (
							<div className='mt-4 grid gap-2'>
								<Button
									look='main'
									disabled={!!missing}
									isBusy={save.isPending}
									onClick={() => save.mutate(undefined)}
								>
									Сохранить
								</Button>
								{missing && <p className='text-sm text-ink-soft'>{missing}</p>}
								{rule && (
									<Button
										look='danger'
										onClick={() => setIsErasing(true)}
									>
										Удалить правило
									</Button>
								)}
							</div>
						)}
					</Card>
					{hasPush && (
						<Card title='Так это увидят'>
							<PushPreview {...push} />
						</Card>
					)}
					{rule && (
						<Card title='Результат за 30 дней'>
							{rule.stats ? (
								<Facts
									items={[
										['Сработало', number(rule.stats.cases)],
										...((rule.title
											? [
													['Получили уведомление', number(rule.stats.notified)],
													['Уведомление помогло', number(rule.stats.helped)]
												]
											: []) as [string, string][]),
										['Купили Premium за неделю', number(rule.stats.paid)],
										['Задач координатору', number(rule.stats.tasks)]
									]}
								/>
							) : (
								<p className='text-ink-soft'>За это время правило ни разу не сработало.</p>
							)}
						</Card>
					)}
				</div>
			</fieldset>
			{isErasing && (
				<Dialog
					title={`Удалить правило «${rule?.name}»?`}
					onClose={() => setIsErasing(false)}
				>
					<p className='mb-4 text-ink-soft'>
						Вместе с ним пропадут его результаты. Если правило ещё понадобится, лучше его выключить.
						Уже созданные задачи останутся.
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setIsErasing(false)}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => erase.mutate(undefined)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}
