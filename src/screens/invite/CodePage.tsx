import clsx from 'clsx'
import { type ReactNode, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useTranslation } from 'react-i18next'

import StoreButtons from '../../components/ui/StoreButtons'
import { LANGUAGES } from '../../constants/nav'

interface IProps {
	/** Заголовок вкладки браузера */
	pageTitle: string
	title: string
	text: string
	/** Пусто, если ссылка не работает: показывать нечего */
	code?: string
	label: string
	steps: string[]
	/** Тексты кнопки, если копируют не код */
	copyTexts?: { copy: string; copied: string }
	/** Что показать между текстом и кодом */
	children?: ReactNode
}

/** Страница ссылки из приложения: код и что с ним делать */
function CodePage({ pageTitle, title, text, code, label, steps, copyTexts, children }: IProps) {
	const { t, i18n } = useTranslation()
	useEffect(() => {
		const previous = document.title
		document.title = pageTitle
		return () => {
			document.title = previous
		}
	}, [pageTitle])
	const language = i18n.resolvedLanguage

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(code ?? '')
			toast.success(copyTexts?.copied ?? t('invite.copied'))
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
					{title}
				</h1>
				<p className='mt-4 text-center text-base leading-relaxed text-muted'>{text}</p>

				{children}

				{!!code && (
					<>
						<div className='mt-8 rounded-2xl border border-ink-line bg-ink-card p-5 text-center'>
							<p className='text-sm text-muted'>{label}</p>
							<p
								className={clsx(
									'mt-1 select-all break-words font-premium',
									// Код из восьми знаков читают по буквам, а имя тренера целиком
									code.length > 8 ? 'text-2xl' : 'text-3xl tracking-widest'
								)}
							>
								{code}
							</p>
							<button
								type='button'
								onClick={copy}
								className='mt-4 min-h-11 w-full rounded-xl border border-ink-line px-4 text-[15px] transition-colors hover:border-white/20'
							>
								{copyTexts?.copy ?? t('invite.copy')}
							</button>
						</div>

						<ol className='mt-8 space-y-4'>
							{steps.map((step, index) => (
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
									{step}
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

export default CodePage
