import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, remove } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, date, dateTime, money, nameOf, number } from '../texts'
import type { TLanguage, TPartnerBonusFull } from '../types'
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

import { stateOf, today, whoGets } from './shared'

const CODES = Object.keys(LANGUAGES) as TLanguage[]
const monthName = (key: string) =>
	new Date(`${key}-01T00:00:00Z`).toLocaleDateString('ru', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	})

export const BonusCard = () => {
	const { id } = useParams()
	const navigate = useNavigate()
	const canEdit = useCanEdit('ads')
	const [question, setQuestion] = useState<'remove' | 'key' | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/partner-bonuses', id],
		queryFn: () => get<TPartnerBonusFull>(`/partner-bonuses/${id}`)
	})
	const change = useAction(
		(status: 'ACTIVE' | 'PAUSED') => post(`/partner-bonuses/${id}/status`, { status }),
		'Готово'
	)
	const changeKey = useAction(
		() => post(`/partner-bonuses/${id}/key`),
		'Ссылка заменена, отправьте залу новую',
		() => setQuestion(null)
	)
	const erase = useAction(
		() => remove(`/partner-bonuses/${id}`),
		'Бонус удалён',
		() => navigate('/ads?filter=BONUSES', { replace: true })
	)
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const { status, way, kind, partner, approver, promoCode, link, gymKey, takers, visits } = data
	const isPass = way === 'PASS'
	const isOver = data.endsOn < today()
	const isUsed = takers + visits > 0
	const state = stateOf(data, true)
	const gymLink = `https://fitme.uz/gym/${gymKey}`
	return (
		<>
			<PageHead
				title={nameOf(data.title)}
				hint={`${kind === 'GYM' ? 'Зал' : 'Магазин'} «${partner.name}»`}
				back={{ to: '/ads?filter=BONUSES', text: 'Все бонусы' }}
				action={<Badge tone={state.tone}>{state.text}</Badge>}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]'>
				<div className='grid min-w-0 gap-4'>
					{isPass ? (
						<section>
							<h2 className='mb-3'>Посещения по месяцам</h2>
							<Table
								rows={data.months.map(item => ({ ...item, id: item.month }))}
								empty='По пропускам пока никто не приходил.'
								columns={[
									{ title: 'Месяц', cell: ({ month }) => monthName(month) },
									{ title: 'Входов', isRight: true, cell: item => number(item.visits) },
									{ title: 'Залу к оплате', isRight: true, cell: ({ cost }) => money(cost) }
								]}
							/>
						</section>
					) : (
						<Card>
							<p className='text-sm text-ink-soft'>Получили промокод</p>
							<p className='mt-1 text-xl font-extrabold tabular-nums'>{number(takers)}</p>
							<p className='mt-1 text-sm text-ink-soft'>
								Сколько человек открыли код. Сколько из них купили, знает только партнёр.
							</p>
						</Card>
					)}
					{isPass && gymKey && (
						<Card title='Ссылка для зала'>
							<p className='text-ink-soft'>
								Отправьте её администратору зала. Он открывает ссылку на своём телефоне один раз,
								потом наводит камеру на код гостя или вводит шесть цифр.
							</p>
							<p className='my-3 select-all break-all rounded-lg bg-ground p-3 font-mono text-sm'>
								{gymLink}
							</p>
							<div className='flex flex-wrap gap-2'>
								<Button
									onClick={() =>
										navigator.clipboard.writeText(gymLink).then(
											() => toast.success('Ссылка скопирована'),
											() => toast.error('Не удалось скопировать. Выделите ссылку вручную.')
										)
									}
								>
									Скопировать ссылку
								</Button>
								<Button onClick={() => setQuestion('key')}>Заменить ссылку</Button>
							</div>
						</Card>
					)}
					<Card title='Как это написано в приложении'>
						<div className='grid gap-5'>
							{CODES.map(code => (
								<div key={code}>
									<p className='text-sm text-ink-soft'>{LANGUAGES[code]}</p>
									<p className='font-semibold'>{data.title[code]}</p>
									<p className='whitespace-pre-line break-words'>{data.text[code]}</p>
									{data.address[code] && <p className='text-ink-soft'>{data.address[code]}</p>}
								</div>
							))}
						</div>
					</Card>
				</div>
				<div className='grid min-w-0 gap-4'>
					{canEdit && (
						<Card title='Действия'>
							<div className='grid gap-2'>
								{status === 'REVIEW' && (
									<p className='text-ink-soft'>
										Проверьте тексты на трёх языках,{' '}
										{isPass ? 'адрес и цену посещения' : 'промокод'} и ссылку. После утверждения
										бонус появится в приложении в первый день.
									</p>
								)}
								{status !== 'ACTIVE' && !isOver && (
									<Button
										look='main'
										isBusy={change.isPending}
										onClick={() => change.mutate('ACTIVE')}
									>
										{status === 'REVIEW' ? 'Утвердить' : 'Открыть снова'}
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
								<ButtonLink to={`/ads/bonuses/${id}/edit`}>Изменить бонус</ButtonLink>
								{!isUsed && (
									<Button
										look='danger'
										onClick={() => setQuestion('remove')}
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
								['Кому открыт', whoGets(data)],
								['Дни', `${date(data.startsOn)} – ${date(data.endsOn)}`],
								isPass
									? ['За посещение платим', data.visitPrice ? money(data.visitPrice) : 'ничего']
									: ['Промокод', promoCode ?? '—'],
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
						{link && (
							<a
								href={link}
								target='_blank'
								rel='noreferrer'
								className='mt-3 block break-all underline decoration-line underline-offset-4'
							>
								{link}
							</a>
						)}
					</Card>
				</div>
			</div>
			{question && (
				<Dialog
					title={question === 'key' ? 'Заменить ссылку зала?' : 'Удалить бонус?'}
					onClose={() => setQuestion(null)}
				>
					<p className='mb-4 text-ink-soft'>
						{question === 'key'
							? 'Прежняя ссылка сразу перестанет работать. Залу нужно будет открыть новую.'
							: 'Им ещё никто не воспользовался. Вернуть бонус будет нельзя.'}
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setQuestion(null)}>Оставить</Button>
						{question === 'key' ? (
							<Button
								look='main'
								isBusy={changeKey.isPending}
								onClick={() => changeKey.mutate(undefined)}
							>
								Заменить
							</Button>
						) : (
							<Button
								look='danger'
								isBusy={erase.isPending}
								onClick={() => erase.mutate(undefined)}
							>
								Удалить
							</Button>
						)}
					</div>
				</Dialog>
			)}
		</>
	)
}
