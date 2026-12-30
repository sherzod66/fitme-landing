import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Phone } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { get } from '../api'
import { useStaff } from '../session'
import { CONTACTS, LANGUAGES, TASK_RESULTS, date, dateTime, fill, nameOf, span } from '../texts'
import type {
	TClient,
	TColleague,
	TPastTask,
	TPremiumState,
	TSection,
	TTalkStep,
	TTaskStep
} from '../types'
import { Badge, Button } from '../ui'

export const LINK =
	'font-semibold underline decoration-line underline-offset-4 hover:decoration-ink'

/** Текущее время, которое само обновляется раз в полминуты */
const useNow = () => {
	const [now, setNow] = useState(Date.now)
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 30_000)
		return () => clearInterval(timer)
	}, [])
	return now
}

/** Сколько осталось до срока. Меньше часа и вышедший срок видны сразу */
export const Left = ({ until }: { until: string }) => {
	const left = Date.parse(until) - useNow()
	return (
		<span
			title={dateTime(until)}
			className='whitespace-nowrap'
		>
			{left < 0 ? (
				<Badge tone='red'>срок вышел {span(left)} назад</Badge>
			) : (
				<Badge tone={left < 3600_000 ? 'yellow' : 'grey'}>осталось {span(left)}</Badge>
			)}
		</span>
	)
}

/** На телефоне номер сразу набирается */
export const CallLink = ({ phone }: { phone: string | null }) =>
	phone ? (
		<a
			href={`tel:${phone}`}
			className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap', LINK)}
		>
			<Phone size={15} />
			{phone}
		</a>
	) : (
		<span className='text-ink-soft'>не указан</span>
	)

export const ClientLink = ({ client }: { client: TClient }) => {
	const { rights } = useStaff()
	const section = client.role === 'TRAINER' ? 'trainers' : 'users'
	return rights[section] === 'none' ? (
		<b>{client.name}</b>
	) : (
		<Link
			to={`/${section}/${client.id}`}
			className={LINK}
		>
			{client.name}
		</Link>
	)
}

export const premiumText = (premium: TPremiumState | null) => {
	if (!premium) return 'не было'
	const plan = premium.plan ? `, «${nameOf(premium.plan.name)}»` : ''
	return premium.status === 'ACTIVE' && Date.parse(premium.expiresAt) > Date.now()
		? `до ${date(premium.expiresAt)}${plan}`
		: `закончился ${date(premium.expiresAt)}${plan}`
}

/** Что подставить в готовые тексты */
export const slotsOf = (name: string, staff: string, premium: TPremiumState | null) => ({
	имя: name.trim().split(/\s+/)[0],
	сотрудник: staff.trim().split(/\s+/)[0],
	тариф: premium?.plan ? nameOf(premium.plan.name) : null,
	дата: premium && date(premium.expiresAt)
})
export type TSlots = ReturnType<typeof slotsOf>

/** Сценарий разговора по шагам на языке человека */
export const Talk = ({
	steps,
	slots,
	language = 'ru'
}: {
	steps: TTalkStep[]
	slots?: TSlots
	language?: string
}) => {
	const [chosen, setChosen] = useState<'ru' | 'uz'>(language === 'uz' ? 'uz' : 'ru')
	return (
		<>
			<div
				role='group'
				aria-label='Язык разговора'
				className='mb-4 flex gap-1.5'
			>
				{(['ru', 'uz'] as const).map(code => (
					<button
						key={code}
						type='button'
						aria-pressed={chosen === code}
						onClick={() => setChosen(code)}
						className={clsx(
							'min-h-[36px] rounded-lg px-3 text-sm font-semibold',
							chosen === code ? 'bg-ink text-white' : 'bg-ground hover:bg-line'
						)}
					>
						{LANGUAGES[code]}
					</button>
				))}
			</div>
			<ol className='grid gap-4'>
				{steps.map((step, index) => (
					<li key={index}>
						<p className='font-semibold'>
							{index + 1}. {step.title}
						</p>
						{step[chosen] && (
							<p
								lang={chosen}
								className='mt-1 whitespace-pre-line rounded-xl bg-ground px-3 py-2'
							>
								{slots ? fill(step[chosen], slots) : step[chosen]}
							</p>
						)}
						{step.hint && <p className='mt-1 text-sm text-ink-soft'>{step.hint}</p>}
					</li>
				))}
			</ol>
		</>
	)
}

export const StepList = ({ steps }: { steps: TTaskStep[] }) => (
	<ul className='grid gap-3'>
		{steps.map(step => (
			<li key={step.id}>
				<p className='text-sm text-ink-soft'>
					{[dateTime(step.createdAt), step.staffName].filter(Boolean).join(', ')}
				</p>
				{step.contact && <p className='font-semibold'>{CONTACTS[step.contact]}</p>}
				{step.text && <p className='whitespace-pre-line break-words'>{step.text}</p>}
			</li>
		))}
	</ul>
)

/** Прежние разговоры с человеком: чтобы не спрашивать одно и то же */
export const History = ({ tasks }: { tasks: TPastTask[] }) => (
	<ul className='grid gap-3'>
		{tasks.map(task => (
			<li
				key={task.id}
				className='border-t border-line pt-3 first:border-0 first:pt-0'
			>
				<Link
					to={`/tasks/${task.id}`}
					className={LINK}
				>
					{task.title ?? 'Задача'}
				</Link>
				<p className='text-sm text-ink-soft'>
					{task.status === 'OPEN'
						? `ещё открыта, создана ${date(task.createdAt)}`
						: [task.result && TASK_RESULTS[task.result], date(task.doneAt), task.doneBy?.name]
								.filter(Boolean)
								.join(', ')}
				</p>
				{task.steps
					.filter(({ contact, text }) => contact && text)
					.map(step => (
						<p
							key={step.id}
							className='mt-1 whitespace-pre-line break-words'
						>
							{step.text}
						</p>
					))}
			</li>
		))}
	</ul>
)

/** Кому передать работу */
export const StaffSelect = ({
	section,
	value,
	label,
	onChange
}: {
	section: TSection
	value: string
	label: string
	onChange: (id: string) => void
}) => {
	const { data } = useQuery({
		queryKey: ['/colleagues', section],
		queryFn: () => get<TColleague[]>(`/colleagues/${section}`)
	})
	return (
		<select
			aria-label={label}
			value={value}
			onChange={event => onChange(event.target.value)}
			className='input'
		>
			<option
				value=''
				disabled={!!value}
			>
				Никто
			</option>
			{data?.map(({ id, name }) => (
				<option
					key={id}
					value={id}
				>
					{name}
				</option>
			))}
		</select>
	)
}

export const Chips = <T extends string>({
	label,
	items,
	value,
	onChange
}: {
	label: string
	items: Record<T, ReactNode>
	value: T | null
	onChange: (value: T) => void
}) => (
	<div
		role='group'
		aria-label={label}
		className='flex flex-wrap gap-1.5'
	>
		{(Object.entries(items) as [T, ReactNode][]).map(([key, text]) => (
			<Button
				key={key}
				aria-pressed={value === key}
				className={clsx(value === key && '!border-ink !bg-ink !text-white')}
				onClick={() => onChange(key)}
			>
				{text}
			</Button>
		))}
	</div>
)
