import { useQuery } from '@tanstack/react-query'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import Layout from '../../components/layout/Layout'
import { type TMarathonPage, marathonLinkService } from '../../service/marathon-link.service'

import CodePage from './CodePage'
import { Empty } from './Invite'
import { cleanCode, isRefused, retry } from './code'

type TLanguage = 'ru' | 'uz' | 'en'
const API = String(import.meta.env.VITE_PUBLIC_API_URL).replace(/\/$/, '')
/** Узбекских названий месяцев в Chrome нет: вместо «5-yanvar» он пишет «M01 5» */
const UZBEK_MONTHS =
	'yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr'.split(' ')
const dateText = (value: string, language: TLanguage) => {
	const date = new Date(value)
	if (language === 'uz') return `${date.getUTCDate()}-${UZBEK_MONTHS[date.getUTCMonth()]}`
	return date.toLocaleDateString(language === 'en' ? 'en-US' : 'ru', {
		day: 'numeric',
		month: 'long',
		timeZone: 'UTC'
	})
}

const imageUrl = (image: string) =>
	/^https?:/.test(image)
		? image
		: image.startsWith('/media/')
			? API + image
			: API.replace(/\/api$/, '/uploads') + image

/** В приложении узбекские тексты записаны новым алфавитом, а на сайте прежним */
const OLD_LETTERS: Record<string, string> = {
	ş: 'sh',
	Ş: 'Sh',
	ç: 'ch',
	Ç: 'Ch',
	ö: "o'",
	Ö: "O'",
	ğ: "g'",
	Ğ: "G'"
}
const textOf = (texts: TMarathonPage['about'], language: TLanguage) => {
	const own = texts?.[language]?.trim()
	if (own && language === 'uz') return own.replace(/[şçöğ]/gi, letter => OLD_LETTERS[letter])
	return own || texts?.ru?.trim() || ''
}

const Marathon = ({ data, language }: { data: TMarathonPage; language: TLanguage }) => {
	const { t } = useTranslation()
	const { image, startsAt, joinUntil, days, price, hasPrices, left, phase, about, intensive } = data
	const sum = t('trainer.price', { price: String(price).replace(/\B(?=(\d{3})+$)/g, '\u00a0') })
	const isOpen = phase === 'JOINING'
	const facts = [
		[t('marathon.start'), dateText(startsAt, language)],
		[t('marathon.length'), t('marathon.days', { count: days })],
		...(isOpen
			? [
					[
						t('marathon.price'),
						!price && !hasPrices
							? t('marathon.free')
							: hasPrices
								? t('marathon.priceFrom', { price: price ? sum : t('marathon.zero') })
								: sum
					],
					[t('marathon.joinUntil'), dateText(joinUntil, language)],
					...(left !== null ? [[t('marathon.left'), String(left)]] : [])
				]
			: [])
	]
	return (
		<div className='mt-8'>
			{!!image && (
				<img
					src={imageUrl(image)}
					alt=''
					className='aspect-video w-full rounded-2xl object-cover'
				/>
			)}
			{!isOpen && (
				<p className='mt-6 rounded-2xl border border-ink-line bg-ink-card p-5 text-[15px] leading-relaxed'>
					{t('marathon.closed')}
				</p>
			)}
			<dl className='mt-6 divide-y divide-ink-line rounded-2xl border border-ink-line bg-ink-card px-5'>
				{facts.map(([name, value]) => (
					<div
						key={name}
						className='flex justify-between gap-4 py-3.5 text-[15px]'
					>
						<dt className='text-muted'>{name}</dt>
						<dd className='text-right font-medium tabular-nums'>{value}</dd>
					</div>
				))}
			</dl>
			{!!intensive && (
				<Link
					to={`/m/${intensive.code}`}
					className='mt-6 block rounded-2xl border border-ink-line bg-ink-card p-5 text-[15px] leading-relaxed'
				>
					<span className='font-semibold'>{t('marathon.tryTitle')}</span>
					<span className='mt-1 block text-muted'>
						{t('marathon.tryText', {
							days: t('marathon.days', { count: intensive.days }),
							date: dateText(intensive.startsAt, language)
						})}
					</span>
				</Link>
			)}
			{!!textOf(about, language) && (
				<p className='mt-6 whitespace-pre-line break-words text-[15px] leading-relaxed'>
					{textOf(about, language)}
				</p>
			)}
		</div>
	)
}

/** Приглашение на марафон, которое организатор и участники отправляют друзьям: fitme.uz/m/КОД */
function MarathonPage() {
	const { t, i18n } = useTranslation()
	const language = (i18n.resolvedLanguage ?? 'ru') as TLanguage
	const code = cleanCode(useParams().code)
	const { data, error, isPending } = useQuery({
		queryKey: ['marathon-link', code],
		queryFn: () => marathonLinkService.get(code),
		enabled: !!code,
		staleTime: Infinity,
		retry
	})
	if (code && isPending) return <Empty />

	const isWrong = !code || isRefused(error)
	const name = data && textOf(data.name, language)
	return (
		<CodePage
			pageTitle={name ? t('marathon.pageTitle', { name }) : t('marathon.titleNoName')}
			title={isWrong ? t('marathon.wrongTitle') : name || t('marathon.titleNoName')}
			text={
				isWrong
					? t('marathon.wrongText')
					: data?.owner && !data.isFitMe
						? t('marathon.text', { trainer: data.owner.name })
						: t('marathon.textNoName')
			}
			code={isWrong || (data && data.phase !== 'JOINING') ? undefined : code}
			label={t('marathon.code')}
			steps={[t('marathon.step.install'), t('marathon.step.open'), t('marathon.step.code')]}
		>
			{!!data && (
				<Marathon
					data={data}
					language={language}
				/>
			)}
		</CodePage>
	)
}

export default function MarathonLink() {
	return (
		<Suspense fallback={<Empty />}>
			<Layout>
				<MarathonPage />
			</Layout>
		</Suspense>
	)
}
