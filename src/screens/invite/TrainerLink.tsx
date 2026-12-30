import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import Layout from '../../components/layout/Layout'
import {
	type TTrainerPage,
	type TTrainerService,
	trainerLinkService
} from '../../service/trainer-link.service'

import CodePage from './CodePage'
import { Empty } from './Invite'
import { isRefused, retry } from './code'

/** Картинки лежат на том же сервере, но не под /api */
const FILES = String(import.meta.env.VITE_PUBLIC_API_URL).replace(/\/api\/?$/, '/uploads')

const Trainer = ({ data }: { data: TTrainerPage }) => {
	const { t, i18n } = useTranslation()
	const language = (i18n.resolvedLanguage ?? 'ru') as 'ru' | 'uz' | 'en'
	const { avatar, city, isChecked, services } = data
	const fields = data.fields
		.map(field => t(`trainer.field.${field}`))
		.map((name, index) => (index ? name.toLowerCase() : name))
		.join(', ')
	const about = [city?.[language] || city?.ru, fields || data.speciality].filter(Boolean)
	const termsOf = ({ kind, isOnline, weeks, sessions, minutes }: TTrainerService) =>
		[
			t(isOnline ? 'trainer.online' : 'trainer.offline'),
			...(kind === 'TRAINING'
				? [
						[
							t('trainer.sessions', { count: sessions ?? 1 }),
							t('trainer.minutes', { count: minutes ?? 60 })
						].join(' ')
					]
				: [t('trainer.weeks', { count: weeks ?? 1 })])
		].join(', ')

	return (
		<div className='mt-6'>
			{!!avatar && (
				<img
					src={/^https?:/.test(avatar) ? avatar : FILES + avatar}
					alt=''
					className='mx-auto h-28 w-28 rounded-full object-cover'
				/>
			)}
			<div className='mt-4 space-y-1 text-center text-[15px] leading-relaxed text-muted'>
				{about.map(line => (
					<p key={line}>{line}</p>
				))}
				{isChecked && (
					<p className='flex items-center justify-center gap-1.5 text-white'>
						<ShieldCheck
							size={18}
							aria-hidden='true'
						/>
						{t('trainer.checked')}
					</p>
				)}
			</div>
			{services.length > 0 && (
				<section className='mt-8'>
					<h2 className='text-lg font-semibold'>{t('trainer.services')}</h2>
					<ul className='mt-3 divide-y divide-ink-line rounded-2xl border border-ink-line bg-ink-card px-5'>
						{services.map(service => (
							<li
								key={service.id}
								className='py-4'
							>
								<p className='break-words text-[15px] font-medium'>{service.name}</p>
								<p className='mt-0.5 text-sm text-muted'>{termsOf(service)}</p>
								<p className='mt-1 text-[15px] tabular-nums'>
									{t('trainer.price', {
										price: String(service.price).replace(/\B(?=(\d{3})+$)/g, '\u00a0')
									})}
								</p>
							</li>
						))}
					</ul>
				</section>
			)}
		</div>
	)
}

/** Личная ссылка тренера, которую он ставит в соцсетях: fitme.uz/c/ИМЯ */
function TrainerPage() {
	const { t } = useTranslation()
	const slug = (useParams().slug ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '')
	const { data, error, isPending } = useQuery({
		queryKey: ['trainer-link', slug],
		queryFn: () => trainerLinkService.get(slug),
		enabled: !!slug,
		staleTime: Infinity,
		retry
	})
	if (slug && isPending) return <Empty />

	const isWrong = !slug || isRefused(error)
	return (
		<CodePage
			pageTitle={data ? t('trainer.pageTitle', { name: data.name }) : t('trainer.pageTitleNoName')}
			title={isWrong ? t('trainer.wrongTitle') : (data?.name ?? t('trainer.pageTitleNoName'))}
			text={isWrong ? t('trainer.wrongText') : t('trainer.text')}
			code={isWrong ? undefined : slug}
			label={t('trainer.code')}
			copyTexts={{ copy: t('trainer.copy'), copied: t('trainer.copied') }}
			steps={[t('trainer.step.install'), t('trainer.step.open'), t('trainer.step.code')]}
		>
			{!!data && <Trainer data={data} />}
		</CodePage>
	)
}

export default function TrainerLink() {
	return (
		<Suspense fallback={<Empty />}>
			<Layout>
				<TrainerPage />
			</Layout>
		</Suspense>
	)
}
