import { useQuery } from '@tanstack/react-query'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import Layout from '../../components/layout/Layout'
import { planLinkService } from '../../service/plan-link.service'

import CodePage from './CodePage'
import { Empty } from './Invite'
import { cleanCode, isRefused, retry } from './code'

/** Программа или план питания, которые тренер открывает только по ссылке: fitme.uz/p/КОД */
function PlanPage() {
	const { t, i18n } = useTranslation()
	const code = cleanCode(useParams().code)
	const { data, error, isPending } = useQuery({
		queryKey: ['plan-link', code],
		queryFn: () => planLinkService.get(code),
		enabled: !!code,
		staleTime: Infinity,
		retry
	})
	if (code && isPending) return <Empty />

	const isWrong = !code || isRefused(error)
	const kind = data?.kind ?? 'workout'
	const language = (i18n.resolvedLanguage ?? 'ru') as 'ru' | 'uz' | 'en'
	const name = data?.title[language]?.trim() || data?.title.ru || data?.title.uz
	return (
		<CodePage
			pageTitle={t('plan.pageTitle')}
			title={isWrong ? t('plan.wrongTitle') : name || t('plan.titleNoName')}
			text={
				isWrong
					? t('plan.wrongText')
					: data?.trainer
						? t(`plan.${kind}`, { trainer: data.trainer })
						: t(`plan.${kind}NoName`)
			}
			code={isWrong ? undefined : code}
			label={t('plan.code')}
			steps={[t('plan.step.install'), t('plan.step.open'), t('plan.step.code')]}
		/>
	)
}

export default function PlanLink() {
	return (
		<Suspense fallback={<Empty />}>
			<Layout>
				<PlanPage />
			</Layout>
		</Suspense>
	)
}
