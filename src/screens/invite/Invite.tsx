import { useQuery } from '@tanstack/react-query'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import Layout from '../../components/layout/Layout'
import { referralService } from '../../service/referral.service'

import CodePage from './CodePage'
import { cleanCode, isRefused, retry } from './code'

/** Ссылка, которую человек отправляет другу из приложения: fitme.uz/i/КОД */
function InvitePage() {
	const { t } = useTranslation()
	const code = cleanCode(useParams().code)
	const { data, error, isPending } = useQuery({
		queryKey: ['invitation', code],
		queryFn: () => referralService.visit(code),
		enabled: !!code,
		staleTime: Infinity,
		retry
	})
	if (code && isPending) return <Empty />

	const isWrong = !code || data?.name === null || isRefused(error)
	const days = data?.friendDays ? t('invite.days', { count: data.friendDays }) : ''
	return (
		<CodePage
			pageTitle={t('invite.pageTitle')}
			title={
				isWrong
					? t('invite.wrongTitle')
					: data?.name
						? t('invite.title', { name: data.name })
						: t('invite.titleNoName')
			}
			text={
				isWrong ? t('invite.wrongText') : days ? t('invite.text', { days }) : t('invite.textNoDays')
			}
			code={isWrong ? undefined : code}
			label={t('invite.code')}
			steps={[t('invite.step.install'), t('invite.step.code'), t('invite.step.gift')]}
		/>
	)
}

export const Empty = () => (
	<main
		aria-busy='true'
		className='min-h-screen bg-ink'
	/>
)

export default function Invite() {
	return (
		<Suspense fallback={<Empty />}>
			<Layout>
				<InvitePage />
			</Layout>
		</Suspense>
	)
}
