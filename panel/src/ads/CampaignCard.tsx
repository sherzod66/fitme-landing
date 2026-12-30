import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, remove } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, date, dateTime, money, nameOf, number, plural } from '../texts'
import type { TAdCampaignFull, TLanguage } from '../types'
import {
	Badge,
	Button,
	ButtonLink,
	Card,
	Dialog,
	Facts,
	Notice,
	PageHead,
	Skeleton,
	Table
} from '../ui'

import { Preview } from './Preview'
import { PLACES, rateOf, stateOf, today } from './shared'

const CODES = Object.keys(LANGUAGES) as TLanguage[]

export const CampaignCard = () => {
	const { id } = useParams()
	const navigate = useNavigate()
	const canEdit = useCanEdit('ads')
	const [isRemoving, setIsRemoving] = useState(false)
	const { data, error } = useQuery({
		queryKey: ['/ad-campaigns', id],
		queryFn: () => get<TAdCampaignFull>(`/ad-campaigns/${id}`)
	})
	const change = useAction(
		(status: 'ACTIVE' | 'PAUSED') => post(`/ad-campaigns/${id}/status`, { status }),
		'Готово'
	)
	const erase = useAction(
		() => remove(`/ad-campaigns/${id}`),
		'Кампания удалена',
		() => navigate('/ads', { replace: true })
	)
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const { status, total, partner, place, promoCode, link, cost, paidOn, approver } = data
	const state = stateOf(data)
	const isOver = data.endsOn < today()
	const perClick = total.clicks ? Math.round(cost / total.clicks) : 0
	return (
		<>
			<PageHead
				title={nameOf(data.title)}
				hint={`${partner.name}. ${PLACES[place].name}`}
				back={{ to: '/ads', text: 'Все кампании' }}
				action={<Badge tone={state.tone}>{state.text}</Badge>}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]'>
				<div className='grid min-w-0 gap-4'>
					<div className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
						{(
							[
								[
									'Показы',
									number(total.shows),
									data.people
										? `увидели ${number(data.people)} ${plural(data.people, 'человек', 'человека', 'человек')}`
										: 'пока никто не увидел'
								],
								[
									'Нажатия',
									number(total.clicks),
									total.shows ? `${rateOf(total)} от показов` : 'пока никто не нажал'
								],
								[
									'Скопировали промокод',
									promoCode ? number(total.copies) : '—',
									promoCode ?? 'кода нет'
								],
								[
									'Партнёр платит',
									money(cost),
									perClick ? `${money(perClick)} за нажатие` : 'за всю кампанию'
								]
							] as const
						).map(([title, value, hint]) => (
							<Card key={title}>
								<p className='text-sm text-ink-soft'>{title}</p>
								<p className='mt-1 text-xl font-extrabold tabular-nums tracking-tight'>{value}</p>
								<p className='mt-1 break-words text-sm text-ink-soft'>{hint}</p>
							</Card>
						))}
					</div>
					<section>
						<h2 className='mb-3'>По дням</h2>
						<Table
							rows={data.days.map(item => ({ ...item, id: item.day }))}
							empty={
								status === 'REVIEW'
									? 'Числа появятся, когда кампания начнётся.'
									: 'Рекламу пока никто не видел.'
							}
							columns={[
								{ title: 'День', cell: ({ day }) => date(day) },
								{ title: 'Показы', isRight: true, cell: ({ shows }) => number(shows) },
								{ title: 'Нажатия', isRight: true, cell: ({ clicks }) => number(clicks) },
								{ title: 'Нажимают', isRight: true, cell: rateOf },
								...(promoCode
									? [
											{
												title: 'Скопировали код',
												isRight: true,
												cell: ({ copies }: { copies: number }) => number(copies)
											}
										]
									: [])
							]}
						/>
					</section>
				</div>
				<div className='grid min-w-0 gap-4'>
					{canEdit && (
						<Card title='Действия'>
							<div className='grid gap-2'>
								{status === 'REVIEW' && (
									<p className='text-ink-soft'>
										Проверьте картинку, тексты на трёх языках, ссылку и промокод. После утверждения
										реклама появится в приложении в день начала.
									</p>
								)}
								{status !== 'ACTIVE' && !isOver && (
									<Button
										look='main'
										isBusy={change.isPending}
										onClick={() => change.mutate('ACTIVE')}
									>
										{status === 'REVIEW' ? 'Утвердить' : 'Продолжить показ'}
									</Button>
								)}
								{status === 'ACTIVE' && !isOver && (
									<Button
										isBusy={change.isPending}
										onClick={() => change.mutate('PAUSED')}
									>
										Поставить на паузу
									</Button>
								)}
								<ButtonLink to={`/ads/${id}/edit`}>Изменить кампанию</ButtonLink>
								{!data.days.length && !paidOn && (
									<Button
										look='danger'
										onClick={() => setIsRemoving(true)}
									>
										Удалить
									</Button>
								)}
							</div>
						</Card>
					)}
					<Card title='Условия'>
						<Facts
							items={[
								['Дни показа', `${date(data.startsOn)} – ${date(data.endsOn)}`],
								[
									'Оплата',
									paidOn ? `пришла ${date(paidOn)}` : cost ? 'ещё не пришла' : 'бесплатно'
								],
								[
									'Утвердил',
									approver && data.approvedAt
										? `${approver.name}, ${dateTime(data.approvedAt)}`
										: status === 'REVIEW'
											? 'ещё никто'
											: 'сотрудник удалён'
								]
							]}
						/>
						<p className='mt-3 break-all text-[15px]'>
							{link ? (
								<a
									href={link}
									target='_blank'
									rel='noreferrer'
									className='underline decoration-line underline-offset-4'
								>
									{link}
								</a>
							) : (
								<span className='text-ink-soft'>Без ссылки: нажатие ничего не открывает</span>
							)}
						</p>
					</Card>
					<Card title='Как это видят люди'>
						<div className='grid gap-4'>
							{CODES.map(code => (
								<div key={code}>
									<p className='mb-1 text-sm text-ink-soft'>{LANGUAGES[code]}</p>
									<Preview
										language={code}
										campaign={{ ...data, partner: partner.name, promoCode: promoCode ?? '' }}
									/>
								</div>
							))}
						</div>
					</Card>
				</div>
			</div>
			{isRemoving && (
				<Dialog
					title='Удалить кампанию?'
					onClose={() => setIsRemoving(false)}
				>
					<p className='mb-4 text-ink-soft'>
						Её ещё никто не видел. Вернуть кампанию будет нельзя.
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setIsRemoving(false)}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => erase.mutate(undefined)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}
