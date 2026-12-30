import clsx from 'clsx'
import {
	Apple,
	BarChart3,
	CreditCard,
	Dumbbell,
	FileText,
	Flag,
	KeyRound,
	Languages,
	ListChecks,
	LogOut,
	type LucideIcon,
	Medal,
	Megaphone,
	Menu,
	MessageCircle,
	ScrollText,
	Send,
	ShieldCheck,
	Star,
	TrendingUp,
	Trophy,
	Users
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import { post } from './api'
import { useCounters } from './hooks'
import { useStaff } from './session'
import { POSITIONS } from './texts'
import type { TCounters, TSection } from './types'
import { Logo } from './ui'

type TItem = {
	to: string
	/** Для каких адресов пункт подсвечен */
	base: string
	text: string
	icon: LucideIcon
	/** Пункт виден, если открыт хотя бы один из этих разделов */
	section?: TSection | TSection[]
	/** Сколько ждёт решения */
	count?: (counters: TCounters) => number
}
const ITEMS: TItem[] = [
	{ to: '/', base: '/', text: 'Сводка', icon: BarChart3 },
	{
		to: '/tasks',
		base: '/tasks',
		text: 'Задачи',
		icon: ListChecks,
		count: ({ tasks }) => tasks.open
	},
	{
		to: '/tickets',
		base: '/tickets',
		text: 'Обращения',
		icon: MessageCircle,
		section: 'crm',
		count: ({ tickets }) => tickets.waiting
	},
	{ to: '/users', base: '/users', text: 'Пользователи', icon: Users, section: 'users' },
	{ to: '/trainers', base: '/trainers', text: 'Тренеры', icon: ShieldCheck, section: 'trainers' },
	{ to: '/plans/workout', base: '/plans', text: 'Программы', icon: Dumbbell, section: 'programs' },
	{
		to: '/marathons',
		base: '/marathons',
		text: 'Марафоны',
		icon: Trophy,
		section: 'marathons',
		count: ({ marathons }) => marathons
	},
	{
		to: '/challenges',
		base: '/challenges',
		text: 'Челлендж',
		icon: Medal,
		section: 'challenges',
		count: ({ challenges }) => challenges
	},
	{ to: '/bases/exercises', base: '/bases', text: 'Базы', icon: Apple, section: 'programs' },
	{
		to: '/moderation',
		base: '/moderation',
		text: 'Модерация',
		icon: Star,
		section: 'trainers',
		count: ({ checks }) => checks.reviews + checks.results
	},
	{
		to: '/complaints',
		base: '/complaints',
		text: 'Жалобы',
		icon: Flag,
		section: 'trainers',
		count: ({ checks }) => checks.complaints
	},
	{
		to: '/analytics',
		base: '/analytics',
		text: 'Показатели',
		icon: TrendingUp,
		section: 'payments'
	},
	{
		to: '/money',
		base: '/money',
		text: 'Оплата',
		icon: CreditCard,
		section: ['payments', 'promo', 'invites'],
		count: ({ invites }) => invites
	},
	{
		to: '/mailings',
		base: '/mailings',
		text: 'Рассылки',
		icon: Send,
		section: 'mailings'
	},
	{
		to: '/team',
		base: '/team',
		text: 'Работа с клиентами',
		icon: ScrollText,
		section: 'crm'
	},
	{
		to: '/ads',
		base: '/ads',
		text: 'Реклама',
		icon: Megaphone,
		section: 'ads',
		count: ({ ads }) => ads
	},
	{
		to: '/texts',
		base: '/texts',
		text: 'Тексты приложения',
		icon: Languages,
		section: 'settings'
	},
	{ to: '/staff', base: '/staff', text: 'Сотрудники и права', icon: KeyRound, section: 'staff' },
	{ to: '/journal', base: '/journal', text: 'Журнал', icon: FileText, section: 'journal' }
]
/** Сколько разделов помещается внизу экрана телефона. Остальные в «Ещё» */
const ON_PHONE = 4

const Count = ({ value }: { value?: number }) =>
	value ? (
		<span className='ml-auto min-w-[22px] rounded-full bg-accent px-1.5 text-center text-xs font-bold leading-[20px] text-white'>
			{value > 99 ? '99+' : value}
		</span>
	) : null

export const Layout = ({ children }: { children: ReactNode }) => {
	const staff = useStaff()
	const { pathname } = useLocation()
	const counters = useCounters()
	const [isMore, setIsMore] = useState(false)
	useEffect(() => setIsMore(false), [pathname])

	const items = ITEMS.filter(
		({ section }) => !section || [section].flat().some(name => staff.rights[name] !== 'none')
	)
	const isOpen = ({ base }: TItem) => (base === '/' ? pathname === '/' : pathname.startsWith(base))
	const signOut = async () => {
		await post('/auth/sign-out').catch(() => null)
		// Полная перезагрузка: в памяти вкладки не остаётся чужих данных
		window.location.assign('/')
	}
	const more = items.slice(ON_PHONE)

	return (
		<div className='md:pl-60'>
			<aside className='fixed inset-y-0 left-0 z-10 hidden w-60 flex-col gap-3 overflow-y-auto bg-ink p-3 text-white md:flex'>
				<div className='px-2 pb-2 pt-2'>
					<Logo isDark />
				</div>
				<nav
					aria-label='Разделы'
					className='grid gap-1'
				>
					{items.map(item => (
						<NavLink
							key={item.to}
							to={item.to}
							className={clsx(
								'flex min-h-[38px] items-center gap-3 rounded-xl px-3 font-medium',
								isOpen(item) ? 'bg-white text-ink' : 'text-white/85 hover:bg-white/10'
							)}
						>
							<item.icon size={18} />
							{item.text}
							<Count value={counters && item.count?.(counters)} />
						</NavLink>
					))}
				</nav>
				<div className='mt-auto rounded-xl bg-white/10 p-3 text-sm'>
					<p className='break-words font-semibold'>{staff.name}</p>
					<p className='text-white/70'>{POSITIONS[staff.position]}</p>
					<button
						type='button'
						onClick={signOut}
						className='mt-2 flex items-center gap-2 py-1 font-medium text-white/85 hover:text-white'
					>
						<LogOut size={16} />
						Выйти
					</button>
				</div>
			</aside>

			<header className='flex items-center justify-between bg-white px-4 py-3 md:hidden'>
				<Logo />
				<span className='text-sm text-ink-soft'>{POSITIONS[staff.position]}</span>
			</header>

			<main className='mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-16 md:pt-8'>{children}</main>

			{isMore && (
				<div
					className='fixed inset-0 z-20 bg-black/40 md:hidden'
					onClick={() => setIsMore(false)}
				>
					<div
						className='absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 pb-[calc(84px+env(safe-area-inset-bottom))]'
						onClick={event => event.stopPropagation()}
					>
						<p className='px-3 pb-2'>
							<span className='block font-semibold'>{staff.name}</span>
							<span className='text-sm text-ink-soft'>{staff.email}</span>
						</p>
						{more.map(item => (
							<NavLink
								key={item.to}
								to={item.to}
								className={clsx(
									'flex min-h-[48px] items-center gap-3 rounded-xl px-3 font-medium',
									isOpen(item) && 'bg-ground'
								)}
							>
								<item.icon size={20} />
								{item.text}
								<Count value={counters && item.count?.(counters)} />
							</NavLink>
						))}
						<button
							type='button'
							onClick={signOut}
							className='flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 font-medium'
						>
							<LogOut size={20} />
							Выйти
						</button>
					</div>
				</div>
			)}
			<nav
				aria-label='Разделы'
				className='fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden'
			>
				{items.slice(0, ON_PHONE).map(item => (
					<NavLink
						key={item.to}
						to={item.to}
						onClick={() => setIsMore(false)}
						className={clsx(
							'flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium',
							isOpen(item) && !isMore ? 'text-accent' : 'text-ink-soft'
						)}
					>
						<span className='relative'>
							<item.icon size={20} />
							<span className='absolute -top-1.5 left-3'>
								<Count value={counters && item.count?.(counters)} />
							</span>
						</span>
						{item.text === 'Пользователи' ? 'Люди' : item.text}
					</NavLink>
				))}
				<button
					type='button'
					aria-expanded={isMore}
					onClick={() => setIsMore(!isMore)}
					className={clsx(
						'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-xs font-medium',
						isMore || more.some(isOpen) ? 'text-accent' : 'text-ink-soft'
					)}
				>
					<Menu size={20} />
					Ещё
				</button>
			</nav>
		</div>
	)
}
