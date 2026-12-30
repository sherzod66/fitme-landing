import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'

import { get, post, put } from '../api'
import { LeaveGuard, SaveBar } from '../builder/shared'
import { TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, nameOf } from '../texts'
import type { TAdPartner, TLanguage, TPartnerBonusFull } from '../types'
import { Card, Field, Notice, PageHead, Skeleton } from '../ui'

import { TIER_NAMES, today } from './shared'

const CODES = Object.keys(LANGUAGES) as TLanguage[]

const formOf = (item?: TPartnerBonusFull) => ({
	partnerId: item?.partnerId ?? '',
	kind: item?.kind ?? ('SHOP' as TPartnerBonusFull['kind']),
	way: item?.way ?? ('CODE' as TPartnerBonusFull['way']),
	reason: item?.reason ?? ('TIER' as TPartnerBonusFull['reason']),
	tier: item?.tier ?? ('PLUS' as TPartnerBonusFull['tier']),
	title: fullText(item?.title),
	text: fullText(item?.text),
	address: fullText(item?.address),
	link: item?.link ?? '',
	promoCode: item?.promoCode ?? '',
	visitPrice: String(item?.visitPrice || ''),
	startsOn: item?.startsOn ?? today(),
	endsOn: item?.endsOn ?? ''
})
type TForm = ReturnType<typeof formOf>

const problemOf = (form: TForm) => {
	const isPass = form.way === 'PASS'
	if (!form.partnerId) return 'Выберите партнёра.'
	if (CODES.some(code => !form.title[code].trim())) return 'Напишите название на трёх языках.'
	if (CODES.some(code => !form.text[code].trim())) return 'Напишите условия на трёх языках.'
	const addresses = CODES.filter(code => form.address[code].trim())
	if (isPass && !addresses.length) return 'Укажите адрес зала: человек должен знать, куда идти.'
	if (addresses.length && addresses.length < CODES.length)
		return 'Напишите адрес на всех трёх языках.'
	if (!isPass && !form.promoCode.trim()) return 'Укажите промокод.'
	if (!isPass && !/^[\p{L}\d_-]{1,30}$/u.test(form.promoCode.trim()))
		return 'В промокоде подходят только буквы, цифры и дефис.'
	if (form.link.trim() && !/^https:\/\/[^\s/]+\.\S+$/.test(form.link.trim()))
		return 'Ссылка должна начинаться с https://.'
	if (Number(form.visitPrice) > 10_000_000) return 'Проверьте цену посещения: она слишком большая.'
	if (!form.startsOn || !form.endsOn) return 'Укажите первый и последний день.'
	if (form.startsOn > form.endsOn) return 'Последний день раньше первого.'
	return null
}

export const BonusForm = () => {
	const { id } = useParams()
	const canEdit = useCanEdit('ads')
	const partners = useQuery({
		queryKey: ['/ad-partners'],
		queryFn: () => get<TAdPartner[]>('/ad-partners')
	})
	const bonus = useQuery({
		queryKey: ['/partner-bonuses', id],
		queryFn: () => get<TPartnerBonusFull>(`/partner-bonuses/${id}`),
		enabled: !!id
	})
	if (!canEdit) return <Navigate to='/ads?filter=BONUSES' />
	const error = partners.error ?? bonus.error
	if (error) return <Notice>{error.message}</Notice>
	if (!partners.data || (id && !bonus.data)) return <Skeleton />
	return (
		<Form
			key={id ?? 'new'}
			item={bonus.data}
			partners={partners.data}
		/>
	)
}

const Form = ({ item, partners }: { item?: TPartnerBonusFull; partners: TAdPartner[] }) => {
	const navigate = useNavigate()
	const [form, setForm] = useState(() => formOf(item))
	const saved = useRef(form)
	const change = (values: Partial<TForm>) => setForm(previous => ({ ...previous, ...values }))
	const isPass = form.way === 'PASS'
	const save = useAction(
		() => {
			const body = { ...form, visitPrice: Number(form.visitPrice) }
			return item
				? put<{ id: string }>(`/partner-bonuses/${item.id}`, body)
				: post<{ id: string }>('/partner-bonuses', body)
		},
		item ? 'Бонус сохранён' : 'Бонус создан, теперь его нужно утвердить',
		({ id }) => {
			saved.current = form
			navigate(`/ads/bonuses/${id}`, { replace: true })
		}
	)
	const problem = problemOf(form)
	return (
		<>
			<LeaveGuard isDirty={() => saved.current !== form} />
			<PageHead
				title={item ? nameOf(item.title) : 'Новый бонус'}
				hint={
					item?.status === 'ACTIVE'
						? 'Бонус утверждён: изменения сразу увидят в приложении.'
						: 'После сохранения бонус нужно утвердить, и только тогда он появится в приложении.'
				}
				back={{
					to: item ? `/ads/bonuses/${item.id}` : '/ads?filter=BONUSES',
					text: item ? 'К бонусу' : 'Все бонусы'
				}}
			/>
			<form
				onSubmit={event => {
					event.preventDefault()
					if (!problem) save.mutate(undefined)
				}}
			>
				<div className='grid gap-4'>
					<Card title='Партнёр и способ'>
						<div className='grid gap-4 md:grid-cols-2'>
							<Field
								label='Партнёр'
								hint={
									<>
										Нет в списке?{' '}
										<Link
											to='/ads?filter=PARTNERS'
											className='underline underline-offset-4'
										>
											Добавьте партнёра
										</Link>
										.
									</>
								}
							>
								{id => (
									<select
										id={id}
										value={form.partnerId}
										onChange={({ target }) => change({ partnerId: target.value })}
										className='input'
									>
										<option value=''>Выберите партнёра</option>
										{partners.map(({ id: value, name }) => (
											<option
												key={value}
												value={value}
											>
												{name}
											</option>
										))}
									</select>
								)}
							</Field>
							<Field
								label='Что даёт партнёр'
								hint={
									isPass
										? 'Человек показывает код с телефона, администратор зала отмечает вход.'
										: 'Человек вводит промокод на сайте или называет его на кассе.'
								}
							>
								{id => (
									<select
										id={id}
										value={`${form.kind}.${form.way}`}
										onChange={({ target }) => {
											const [kind, way] = target.value.split('.')
											change({ kind: kind as TForm['kind'], way: way as TForm['way'] })
										}}
										className='input'
									>
										<option value='SHOP.CODE'>Магазин: промокод на скидку</option>
										<option value='GYM.CODE'>Зал: промокод на скидку</option>
										<option value='GYM.PASS'>Зал: бесплатные посещения</option>
									</select>
								)}
							</Field>
						</div>
					</Card>
					<Card title='Кому открыт'>
						<div className='grid gap-4 md:grid-cols-2'>
							<Field
								label='За что'
								hint={
									form.reason === 'TIER'
										? 'Открыт, пока действует тариф.'
										: 'Открыт 30 дней после выполненного челленджа.'
								}
							>
								{id => (
									<select
										id={id}
										value={form.reason}
										onChange={({ target }) => change({ reason: target.value as TForm['reason'] })}
										className='input'
									>
										<option value='TIER'>Входит в тариф</option>
										<option value='CHALLENGE'>За выполненный челлендж</option>
									</select>
								)}
							</Field>
							<Field
								label='С какого тарифа'
								hint={
									isPass
										? 'Сколько посещений в месяц даёт тариф, задано в разделе «Оплата», на вкладке «Тарифы».'
										: 'В тарифах выше бонус тоже есть.'
								}
							>
								{id => (
									<select
										id={id}
										value={form.tier}
										onChange={({ target }) => change({ tier: target.value as TForm['tier'] })}
										className='input'
									>
										{Object.entries(TIER_NAMES).map(([value, name]) => (
											<option
												key={value}
												value={value}
											>
												{name}
											</option>
										))}
									</select>
								)}
							</Field>
						</div>
					</Card>
					<Card title='Что увидит человек'>
						<div className='grid gap-5'>
							<TextField
								label='Название'
								hint='Например: «Скидка 25% на протеин».'
								value={form.title}
								isFull
								maxLength={80}
								onChange={title => change({ title })}
							/>
							<TextField
								label='Условия'
								hint='На что действует, сколько раз, с чем не складывается.'
								value={form.text}
								rows={3}
								maxLength={500}
								onChange={text => change({ text })}
							/>
							<TextField
								label='Адрес и часы работы'
								hint={
									form.kind === 'GYM'
										? 'Например: «Чиланзар, 9, до 23:00».'
										: 'Для интернет-магазина оставьте пустым.'
								}
								value={form.address}
								maxLength={200}
								onChange={address => change({ address })}
							/>
							<div className='grid gap-4 md:grid-cols-2'>
								<Field
									label='Ссылка'
									hint='Сайт или точка на карте. Можно оставить пустой.'
								>
									{id => (
										<input
											id={id}
											type='url'
											maxLength={1000}
											placeholder='https://'
											value={form.link}
											onChange={({ target }) => change({ link: target.value })}
											className='input'
										/>
									)}
								</Field>
								{isPass ? (
									<Field
										label='Сколько FIT.ME платит за посещение, сум'
										hint='По этой цене карточка бонуса считает, сколько вы должны залу. 0, если зал пускает бесплатно.'
									>
										{id => (
											<input
												id={id}
												inputMode='numeric'
												value={form.visitPrice}
												onChange={({ target }) =>
													change({ visitPrice: target.value.replace(/\D/g, '').slice(0, 8) })
												}
												className='input'
											/>
										)}
									</Field>
								) : (
									<Field
										label='Промокод'
										hint='Один на всех. Человек увидит его, когда нажмёт «Получить промокод».'
									>
										{id => (
											<input
												id={id}
												maxLength={30}
												autoComplete='off'
												value={form.promoCode}
												onChange={({ target }) => change({ promoCode: target.value })}
												className='input'
											/>
										)}
									</Field>
								)}
							</div>
						</div>
					</Card>
					<Card title='Дни'>
						<div className='grid gap-4 md:grid-cols-2'>
							{(
								[
									['startsOn', 'Первый день'],
									['endsOn', 'Последний день']
								] as const
							).map(([key, label]) => (
								<Field
									key={key}
									label={label}
									hint={key === 'endsOn' ? 'Входит целиком.' : undefined}
								>
									{id => (
										<input
											id={id}
											type='date'
											min={key === 'endsOn' ? form.startsOn : undefined}
											value={form[key]}
											onChange={({ target }) => change({ [key]: target.value })}
											className='input'
										/>
									)}
								</Field>
							))}
						</div>
					</Card>
				</div>
				<SaveBar
					problem={problem}
					isBusy={save.isPending}
				>
					Всё заполнено.
				</SaveBar>
			</form>
		</>
	)
}
