import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { type FormEvent, type ReactNode, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'

import Layout from '../../components/layout/Layout'
import { gymService } from '../../service/gym.service'
import { Empty } from '../invite/Invite'
import LanguagePicker from '../invite/LanguagePicker'
import { retry } from '../invite/code'

const KEY = 'fitme-gym'
/** Память браузера бывает закрыта: тогда ссылку придётся открывать каждый раз */
const storage = {
	read: () => {
		try {
			return localStorage.getItem(KEY) ?? ''
		} catch {
			return ''
		}
	},
	save: (key: string) => {
		try {
			localStorage.setItem(KEY, key)
		} catch {
			// Ключ останется в адресе страницы
		}
	}
}
const digits = (value: string | null) => (value ?? '').replace(/\D/g, '').slice(0, 6)
const statusOf = (error: unknown) => (isAxiosError(error) ? error.response?.status : undefined)

const Shell = ({
	title,
	text,
	children
}: {
	title: string
	text: string
	children?: ReactNode
}) => (
	<main className='grain relative isolate flex min-h-screen flex-col items-center overflow-hidden bg-ink px-5 pb-20 pt-24 text-white sm:pt-32'>
		<div className='w-full max-w-md'>
			<LanguagePicker />
			<h1 className='text-center font-premium text-[clamp(1.9rem,8vw,2.75rem)] leading-tight'>
				{title}
			</h1>
			<p className='mt-4 text-center text-base leading-relaxed text-muted'>{text}</p>
			{children}
		</div>
	</main>
)

/** Стойка зала: администратор отмечает гостей с пропуском из приложения */
function Desk({ gymKey }: { gymKey: string }) {
	const { t } = useTranslation()
	const [params, setParams] = useSearchParams()
	const [code, setCode] = useState(() => digits(params.get('code')))
	const gym = useQuery({
		queryKey: ['gym', gymKey],
		queryFn: () => gymService.get(gymKey),
		retry
	})
	const visit = useMutation({
		mutationFn: () => gymService.addVisit(gymKey, code),
		onSuccess: () => {
			// Обновление страницы не должно снова подставить прежний код
			setParams({}, { replace: true })
			gym.refetch()
		}
	})
	if (gym.isPending) return <Empty />
	if ([400, 404].includes(statusOf(gym.error) ?? 0))
		return (
			<Shell
				title={t('gym.oldTitle')}
				text={t('gym.oldText')}
			/>
		)
	if (visit.data)
		return (
			<Shell
				title={t('gym.ok')}
				text={t('gym.okText', { name: visit.data.name, interpolation: { escapeValue: false } })}
			>
				<button
					type='button'
					autoFocus
					onClick={() => {
						setCode('')
						visit.reset()
					}}
					className='mt-8 min-h-14 w-full rounded-2xl bg-accent px-4 font-premium text-[17px]'
				>
					{t('gym.next')}
				</button>
			</Shell>
		)

	const status = statusOf(visit.error)
	const problem = visit.error
		? t(status === 400 ? 'gym.wrong' : status === 429 ? 'gym.tooMany' : 'gym.offline')
		: gym.error
			? t('gym.offline')
			: ''
	const submit = (event: FormEvent) => {
		event.preventDefault()
		if (code.length === 6 && !visit.isPending) visit.mutate()
	}
	return (
		<Shell
			title={gym.data?.partner ?? t('gym.title')}
			text={t('gym.text')}
		>
			<form
				onSubmit={submit}
				className='mt-8'
			>
				<label
					htmlFor='gym-code'
					className='text-sm text-muted'
				>
					{t('gym.code')}
				</label>
				<input
					id='gym-code'
					inputMode='numeric'
					autoComplete='off'
					autoFocus
					value={code}
					aria-describedby='gym-problem'
					onChange={({ target }) => {
						setCode(digits(target.value))
						if (visit.error) visit.reset()
					}}
					className='mt-2 w-full rounded-2xl border border-ink-line bg-ink-card px-5 py-4 text-center font-premium text-4xl tracking-[0.3em] outline-none focus:border-white/40'
				/>
				<p
					id='gym-problem'
					role='alert'
					className='mt-3 text-[15px] leading-relaxed'
				>
					{problem}
				</p>
				<button
					type='submit'
					disabled={code.length < 6 || visit.isPending}
					className='mt-3 min-h-14 w-full rounded-2xl bg-accent px-4 font-premium text-[17px] disabled:opacity-50'
				>
					{t('gym.mark')}
				</button>
			</form>
			{!!gym.data && (
				<dl className='mt-8 grid grid-cols-2 gap-3 text-center'>
					{(
						[
							['gym.today', gym.data.today],
							['gym.month', gym.data.month]
						] as const
					).map(([name, value]) => (
						<div
							key={name}
							className='rounded-2xl border border-ink-line bg-ink-card p-4'
						>
							<dt className='text-sm text-muted'>{t(name)}</dt>
							<dd className='mt-1 font-premium text-2xl tabular-nums'>{value}</dd>
						</div>
					))}
				</dl>
			)}
		</Shell>
	)
}

/** fitme.uz/gym/КЛЮЧ открывают один раз. Потом камера открывает fitme.uz/gym?code=123456 */
function GymPage() {
	const { t } = useTranslation()
	const { key } = useParams()
	useEffect(() => {
		const previous = document.title
		document.title = t('gym.pageTitle')
		return () => {
			document.title = previous
		}
	}, [t])
	if (key) {
		storage.save(key)
		if (storage.read() === key)
			return (
				<Navigate
					to='/gym'
					replace
				/>
			)
	}
	const saved = key ?? storage.read()
	if (!saved)
		return (
			<Shell
				title={t('gym.closedTitle')}
				text={t('gym.closedText')}
			/>
		)
	return <Desk gymKey={saved} />
}

export default function Gym() {
	return (
		<Suspense fallback={<Empty />}>
			<Layout>
				<GymPage />
			</Layout>
		</Suspense>
	)
}
