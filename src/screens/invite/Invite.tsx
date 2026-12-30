import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import clsx from 'clsx'
import { Suspense, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import Layout from '../../components/layout/Layout'
import StoreButtons from '../../components/ui/StoreButtons'
import { LANGUAGES } from '../../constants/nav'
import { referralService } from '../../service/referral.service'

const STEPS = ['install', 'code', 'gift'] as const

/** Ссылка, которую человек отправляет другу из приложения: fitme.uz/i/КОД */
function InvitePage() {
	const { t, i18n } = useTranslation()
	const code = (useParams().code ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
	const { data, error, isPending } = useQuery({
		queryKey: ['invitation', code],
		queryFn: () => referralService.visit(code),
		enabled: !!code,
		staleTime: Infinity,
		// Код с ошибкой не станет верным со второй попытки
		retry: (count, reason) => count < 2 && !(isAxiosError(reason) && reason.response)
	})

	const title = t('invite.pageTitle')
	useEffect(() => {
		const previous = document.title
		document.title = title
		return () => {
			document.title = previous
		}
	}, [title])

	if (code && isPending)
		return (
			<main
				aria-busy='true'
				className='min-h-screen bg-ink'
			/>
		)

	const isWrong =
		!code || data?.name === null || (isAxiosError(error) && error.response?.status === 400)
	const days = data?.friendDays ? t('invite.days', { count: data.friendDays }) : ''
	const language = i18n.resolvedLanguage

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(code)
			toast.success(t('invite.copied'))
		} catch {
			toast.error(t('invite.notCopied'))
		}
	}

	return (
		<main className='grain relative isolate flex min-h-screen flex-col items-center overflow-hidden bg-ink px-5 pb-20 pt-24 text-white sm:pt-32'>
			<div className='w-full max-w-md'>
				<div
					role='group'
					aria-label={t('invite.language')}
					className='mb-10 flex justify-center gap-2'
				>
					{LANGUAGES.map(({ code: key, name }) => (
						<button
							key={key}
							type='button'
							aria-pressed={key === language}
							onClick={() => i18n.changeLanguage(key)}
							className={clsx(
								'min-h-11 rounded-full px-4 text-sm transition-colors',
								key === language ? 'bg-ink-line text-white' : 'text-muted hover:text-white'
							)}
						>
							{name}
						</button>
					))}
				</div>

				<h1 className='text-center font-premium text-[clamp(1.9rem,8vw,2.75rem)] leading-tight'>
					{isWrong
						? t('invite.wrongTitle')
						: data?.name
							? t('invite.title', { name: data.name })
							: t('invite.titleNoName')}
				</h1>
				<p className='mt-4 text-center text-base leading-relaxed text-muted'>
					{isWrong
						? t('invite.wrongText')
						: days
							? t('invite.text', { days })
							: t('invite.textNoDays')}
				</p>

				{!isWrong && (
					<>
						<div className='mt-8 rounded-2xl border border-ink-line bg-ink-card p-5 text-center'>
							<p className='text-sm text-muted'>{t('invite.code')}</p>
							<p className='mt-1 select-all font-premium text-3xl tracking-widest'>{code}</p>
							<button
								type='button'
								onClick={copy}
								className='mt-4 min-h-11 w-full rounded-xl border border-ink-line px-4 text-[15px] transition-colors hover:border-white/20'
							>
								{t('invite.copy')}
							</button>
						</div>

						<ol className='mt-8 space-y-4'>
							{STEPS.map((step, index) => (
								<li
									key={step}
									className='flex gap-4 text-[15px] leading-relaxed'
								>
									<span
										aria-hidden='true'
										className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm'
									>
										{index + 1}
									</span>
									{t(`invite.step.${step}`)}
								</li>
							))}
						</ol>
					</>
				)}

				<StoreButtons className='mt-10' />
			</div>
		</main>
	)
}

export default function Invite() {
	return (
		<Suspense fallback={<div className='min-h-screen bg-ink' />}>
			<Layout>
				<InvitePage />
			</Layout>
		</Suspense>
	)
}
