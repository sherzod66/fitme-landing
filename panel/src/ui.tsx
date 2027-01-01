import clsx from 'clsx'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import {
	type ButtonHTMLAttributes,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState
} from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { fileUrl } from './api'
import { PAGE_SIZE, useDelayed } from './hooks'
import { number } from './texts'

/** Знак FIT.ME: плоские фигуры бренда. Средняя берёт цвет текста: чёрная на светлом, белая на тёмном */
export const Mark = ({ className = 'h-7 w-auto' }: { className?: string }) => (
	<svg
		viewBox='112 127 277.3 163'
		className={className}
		aria-hidden='true'
	>
		<path
			fill='#FF0000'
			d='M271.4,132L318.6,132L384.7,246.5L362.5,285L315.9,285L249.5,170Z'
		/>
		<path
			fill='currentColor'
			d='M183,132L229.6,132L295.7,246.5L273.5,285L227,285L160.8,170.5Z'
		/>
		<path
			fill='#85C7EC'
			d='M138.8,208L183.2,208L205.4,246.5L183.2,285L138.8,285L116.6,246.5Z'
		/>
	</svg>
)

export const Logo = ({ isDark = false }: { isDark?: boolean }) => (
	<span className='flex items-center gap-2'>
		<Mark />
		<span className='text-lg font-extrabold leading-none tracking-tight'>
			<span className={isDark ? 'text-[#FF3B3B]' : 'text-accent'}>FIT</span>
			<span className='text-[#85C7EC]'>.</span>ME
		</span>
	</span>
)

type TTone = 'green' | 'red' | 'yellow' | 'blue' | 'grey'
const TONES: Record<TTone, string> = {
	green: 'bg-[#DDF7E5] text-[#0B6B33]',
	red: 'bg-[#FDE3E3] text-[#A30B0B]',
	yellow: 'bg-[#FFF1C7] text-[#7A4B00]',
	blue: 'bg-[#E0F1FE] text-[#0B5C97]',
	grey: 'bg-[#EFEFF1] text-[#47474D]'
}
export const Badge = ({ tone, children }: { tone: TTone; children: ReactNode }) => (
	<span
		className={clsx(
			'inline-block rounded-md px-2 py-0.5 text-[13px] font-semibold leading-5',
			TONES[tone]
		)}
	>
		{children}
	</span>
)

type TLook = 'main' | 'plain' | 'danger'
const LOOKS: Record<TLook, string> = {
	main: 'bg-accent text-white hover:bg-accent-deep',
	plain: 'border border-line bg-white text-ink hover:bg-ground',
	danger: 'border border-[#F3C4C4] bg-white text-accent-deep hover:bg-[#FDF1F1]'
}
const BUTTON =
	'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors disabled:cursor-default disabled:opacity-50'

export const Button = ({
	look = 'plain',
	isBusy,
	className,
	...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { look?: TLook; isBusy?: boolean }) => (
	<button
		type='button'
		{...rest}
		disabled={rest.disabled || isBusy}
		aria-busy={isBusy}
		className={clsx(BUTTON, LOOKS[look], className)}
	/>
)
export const ButtonLink = ({
	to,
	look = 'plain',
	children
}: {
	to: string
	look?: TLook
	children: ReactNode
}) => (
	<Link
		to={to}
		className={clsx(BUTTON, LOOKS[look])}
	>
		{children}
	</Link>
)

/** Ссылка на файл, который браузер скачает */
export const ButtonFile = ({ href, children }: { href: string; children: ReactNode }) => (
	<a
		href={href}
		className={clsx(BUTTON, LOOKS.plain)}
	>
		{children}
	</a>
)

export const Card = ({
	title,
	action,
	children,
	className
}: {
	title?: ReactNode
	action?: ReactNode
	children: ReactNode
	className?: string
}) => (
	<section className={clsx('min-w-0 rounded-2xl bg-white p-4 md:p-5', className)}>
		{(title || action) && (
			<div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
				{title && <h2>{title}</h2>}
				{action}
			</div>
		)}
		{children}
	</section>
)

export const PageHead = ({
	title,
	hint,
	back,
	action
}: {
	title: ReactNode
	hint?: ReactNode
	back?: { to: string; text: string }
	action?: ReactNode
}) => (
	<header className='mb-5 flex flex-wrap items-end justify-between gap-3'>
		<div className='min-w-0'>
			{back && (
				<Link
					to={back.to}
					className='mb-1 inline-flex min-h-11 items-center gap-1 py-1 text-sm font-medium text-ink-soft hover:text-ink md:min-h-0'
				>
					<ChevronLeft size={16} />
					{back.text}
				</Link>
			)}
			<h1 className='break-words'>{title}</h1>
			{hint && <p className='mt-1 max-w-2xl text-ink-soft'>{hint}</p>}
		</div>
		{action}
	</header>
)

/** На телефоне вкладки не помещаются в строку: выбранная не должна прятаться за краем */
const showChosen = (tab: HTMLButtonElement | null) => {
	const row = tab?.parentElement
	if (!tab || !row) return
	const { left, right } = tab.getBoundingClientRect()
	const edge = row.getBoundingClientRect()
	if (left < edge.left || right > edge.right)
		row.scrollLeft += (left + right - edge.left - edge.right) / 2
}

export const Tabs = <T extends string>({
	items,
	value,
	onChange,
	label
}: {
	items: { value: T; text: string; count?: number }[]
	value: T
	onChange: (value: T) => void
	label: string
}) => (
	<div
		role='group'
		aria-label={label}
		className='-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0'
	>
		{items.map(item => (
			<button
				key={item.value}
				type='button'
				aria-pressed={item.value === value}
				ref={item.value === value ? showChosen : undefined}
				onClick={() => onChange(item.value)}
				className={clsx(
					'min-h-[40px] shrink-0 rounded-xl px-3.5 text-[15px] font-semibold transition-colors',
					item.value === value ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-line'
				)}
			>
				{item.text}
				{item.count !== undefined && (
					<span
						className={clsx(
							'ml-1.5 tabular-nums',
							item.value === value ? 'text-white/70' : 'text-ink-soft'
						)}
					>
						{number(item.count)}
					</span>
				)}
			</button>
		))}
	</div>
)

export const SearchBox = ({
	value,
	placeholder,
	onChange
}: {
	value: string
	placeholder: string
	onChange: (value: string) => void
}) => {
	const [text, setText] = useState(value)
	const delayed = useDelayed(text)
	const latest = useRef(onChange)
	latest.current = onChange
	useEffect(() => {
		if (delayed.trim() !== value) latest.current(delayed.trim())
		// Срабатывает только на новый текст: ответ списка поиск не перезапускает
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [delayed])
	return (
		<label className='relative block w-full md:max-w-sm'>
			<span className='sr-only'>{placeholder}</span>
			<Search
				size={18}
				className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft'
			/>
			<input
				type='search'
				value={text}
				onChange={event => setText(event.target.value)}
				placeholder={placeholder}
				className='input pl-10'
			/>
		</label>
	)
}

type TColumn<T> = { title: string; cell: (row: T) => ReactNode; isRight?: boolean }

/** На компьютере таблица, на телефоне те же строки карточками с подписями */
export const Table = <T extends { id: string }>({
	rows,
	columns,
	to,
	empty,
	isLoading,
	error,
	isStale
}: {
	rows?: T[]
	columns: TColumn<T>[]
	/** Куда ведёт строка */
	to?: (row: T) => string | null
	empty: string
	isLoading?: boolean
	error?: Error | null
	isStale?: boolean
}) => {
	const navigate = useNavigate()
	if (error) return <Notice>{error.message}</Notice>
	if (isLoading || !rows) return <Skeleton />
	if (!rows.length)
		return <p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>{empty}</p>
	return (
		<div className='overflow-hidden rounded-2xl md:overflow-x-auto md:bg-white'>
			<table
				className={clsx(
					'w-full border-collapse max-md:block md:text-[15px]',
					isStale && 'opacity-60'
				)}
			>
				<thead className='max-md:sr-only'>
					<tr>
						{columns.map(({ title, isRight }) => (
							<th
								key={title}
								scope='col'
								className={clsx(
									'px-4 py-3 text-[13px] font-semibold text-ink-soft',
									isRight ? 'text-right' : 'text-left'
								)}
							>
								{title}
							</th>
						))}
					</tr>
				</thead>
				<tbody className='max-md:grid max-md:gap-2'>
					{rows.map(row => {
						const link = to?.(row)
						return (
							<tr
								key={row.id}
								onClick={event => {
									// Кнопки, галочки и ссылки внутри строки работают сами
									if (link && !(event.target as Element).closest('a, button, input, label'))
										navigate(link)
								}}
								className={clsx(
									'border-t border-line max-md:block max-md:rounded-2xl max-md:border-0 max-md:bg-white max-md:p-4',
									link && 'cursor-pointer hover:bg-[#FAFAFA]'
								)}
							>
								{columns.map(({ title, cell, isRight }, index) => (
									<td
										key={title}
										className={clsx(
											'px-4 py-3 align-middle max-md:p-0',
											index === 0
												? 'max-md:mb-2 max-md:block'
												: 'max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:py-1 max-md:text-right',
											isRight && 'md:text-right'
										)}
									>
										{index > 0 && (
											<span className='shrink-0 text-left text-sm text-ink-soft md:hidden'>
												{title}
											</span>
										)}
										{index === 0 && link ? (
											<Link
												to={link}
												className='font-semibold'
											>
												{cell(row)}
											</Link>
										) : (
											<span className='min-w-0'>{cell(row)}</span>
										)}
									</td>
								))}
							</tr>
						)
					})}
				</tbody>
			</table>
		</div>
	)
}

export const Pager = ({
	page,
	count,
	onChange
}: {
	page: number
	count?: number
	onChange: (page: number) => void
}) => {
	const pages = Math.ceil((count ?? 0) / PAGE_SIZE)
	if (pages < 2) return null
	const go = (next: number) => {
		onChange(next)
		window.scrollTo({ top: 0 })
	}
	return (
		<nav
			aria-label='Страницы'
			className='mt-4 flex items-center justify-center gap-3'
		>
			<Button
				aria-label='Предыдущая страница'
				disabled={page <= 1}
				onClick={() => go(page - 1)}
			>
				<ChevronLeft size={18} />
			</Button>
			<span className='tabular-nums text-ink-soft'>
				{page} из {pages}
			</span>
			<Button
				aria-label='Следующая страница'
				disabled={page >= pages}
				onClick={() => go(page + 1)}
			>
				<ChevronRight size={18} />
			</Button>
		</nav>
	)
}

export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
	<dl>
		{items.map(([name, value]) => (
			<div
				key={name}
				className='flex items-baseline justify-between gap-4 border-t border-line py-2.5 first:border-0 first:pt-0 last:pb-0'
			>
				<dt className='text-ink-soft'>{name}</dt>
				<dd className='min-w-10 break-words text-right font-medium'>{value ?? '—'}</dd>
			</div>
		))}
	</dl>
)

export const Avatar = ({ name, url }: { name: string; url?: string | null }) => {
	const [isBroken, setIsBroken] = useState(false)
	const src = fileUrl(url)
	return src && !isBroken ? (
		<img
			src={src}
			alt=''
			loading='lazy'
			onError={() => setIsBroken(true)}
			className='h-9 w-9 shrink-0 rounded-full bg-ground object-cover'
		/>
	) : (
		<span
			aria-hidden
			className='grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ground text-sm font-bold text-ink-soft'
		>
			{name.trim().charAt(0).toUpperCase()}
		</span>
	)
}

export const Person = ({
	name,
	avatar,
	hint
}: {
	name: string
	avatar?: string | null
	hint?: string | null
}) => (
	<span className='flex min-w-0 items-center gap-3'>
		<Avatar
			name={name}
			url={avatar}
		/>
		<span className='min-w-0'>
			<span className='block break-words font-semibold'>{name}</span>
			{hint && (
				<span className='block [overflow-wrap:anywhere] text-sm font-normal text-ink-soft'>
					{hint}
				</span>
			)}
		</span>
	</span>
)

export const Notice = ({ children }: { children: ReactNode }) => (
	<p className='rounded-2xl bg-[#FFF6DC] px-4 py-3 text-[#5E3B00]'>{children}</p>
)

export const Skeleton = () => (
	<div
		role='status'
		aria-label='Загрузка'
		className='grid gap-2'
	>
		{[0, 1, 2, 3, 4].map(row => (
			<div
				key={row}
				className='h-14 animate-pulse rounded-2xl bg-white'
			/>
		))}
	</div>
)

export const Field = ({
	label,
	hint,
	children
}: {
	label: string
	hint?: ReactNode
	children: (id: string) => ReactNode
}) => {
	const id = useId()
	return (
		<div>
			<label
				htmlFor={id}
				className='mb-1.5 block text-sm font-semibold'
			>
				{label}
			</label>
			{children(id)}
			{hint && <p className='mt-1 text-sm text-ink-soft'>{hint}</p>}
		</div>
	)
}

export const Dialog = ({
	title,
	children,
	isForm,
	onClose
}: {
	title: string
	children: ReactNode
	/** Широкое окно с формой: случайный щелчок мимо или Esc не сотрёт набранное */
	isForm?: boolean
	onClose: () => void
}) => {
	const ref = useRef<HTMLDialogElement>(null)
	const titleId = useId()
	useEffect(() => {
		// showModal сам держит фокус внутри окна и закрывает его по Esc
		ref.current?.showModal()
	}, [])
	return (
		<dialog
			ref={ref}
			aria-labelledby={titleId}
			onClose={onClose}
			onCancel={event => isForm && event.preventDefault()}
			onClick={event => !isForm && event.target === ref.current && ref.current.close()}
			className={clsx(
				'm-auto rounded-2xl p-0 text-ink backdrop:bg-black/50',
				isForm ? 'w-[min(960px,calc(100vw-24px))]' : 'w-[min(520px,calc(100vw-24px))]'
			)}
		>
			<div className='p-5'>
				<div className='mb-3 flex items-start justify-between gap-3'>
					<h2 id={titleId}>{title}</h2>
					<button
						type='button'
						aria-label='Закрыть'
						onClick={() => ref.current?.close()}
						className='-m-2 p-2 text-ink-soft hover:text-ink'
					>
						<X size={20} />
					</button>
				</div>
				{children}
			</div>
		</dialog>
	)
}

/** Окно действия с причиной. Причина остаётся в журнале, поэтому она обязательна */
export const ReasonDialog = ({
	title,
	text,
	button,
	isDanger,
	isBusy,
	canSubmit = true,
	children,
	onSubmit,
	onClose
}: {
	title: string
	text?: ReactNode
	button: string
	isDanger?: boolean
	isBusy: boolean
	canSubmit?: boolean
	children?: ReactNode
	onSubmit: (reason: string) => void
	onClose: () => void
}) => {
	const [reason, setReason] = useState('')
	const isReady = reason.trim().length >= 3 && canSubmit
	return (
		<Dialog
			title={title}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (isReady && !isBusy) onSubmit(reason.trim())
				}}
			>
				{text && <p className='text-ink-soft'>{text}</p>}
				{children}
				<Field
					label='Причина'
					hint='Останется в журнале вместе с вашим именем.'
				>
					{id => (
						<textarea
							id={id}
							rows={3}
							maxLength={500}
							value={reason}
							onChange={event => setReason(event.target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look={isDanger ? 'danger' : 'main'}
						disabled={!isReady}
						isBusy={isBusy}
					>
						{button}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
