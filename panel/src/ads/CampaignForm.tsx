import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'

import { get, post, put } from '../api'
import { LeaveGuard, SaveBar } from '../builder/shared'
import { PhotoField, TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, nameOf } from '../texts'
import type { TAdCampaignFull, TAdPartner, TAdPlaceName, TLanguage } from '../types'
import { Card, Field, Notice, PageHead, Skeleton } from '../ui'

import { Preview } from './Preview'
import { PLACES, PLACE_NAMES, today } from './shared'

const CODES = Object.keys(LANGUAGES) as TLanguage[]

const formOf = (item?: TAdCampaignFull) => {
	const image = fullText(item?.image)
	return {
		partnerId: item?.partnerId ?? '',
		place: item?.place ?? ('HOME' as TAdPlaceName),
		title: fullText(item?.title),
		text: fullText(item?.text),
		// Сервер хранит русскую картинку и там, где своей для языка нет
		image: {
			...image,
			uz: image.uz === image.ru ? '' : image.uz,
			en: image.en === image.ru ? '' : image.en
		},
		link: item?.link ?? '',
		promoCode: item?.promoCode ?? '',
		startsOn: item?.startsOn ?? today(),
		endsOn: item?.endsOn ?? '',
		cost: String(item?.cost ?? ''),
		paidOn: item?.paidOn ?? ''
	}
}
type TForm = ReturnType<typeof formOf>

const problemOf = (form: TForm) => {
	if (!form.partnerId) return 'Выберите партнёра.'
	if (CODES.some(code => !form.title[code].trim())) return 'Напишите заголовок на трёх языках.'
	const texts = CODES.filter(code => form.text[code].trim())
	if (texts.length && texts.length < CODES.length) return 'Напишите текст на всех трёх языках.'
	if (form.place === 'CAROUSEL' && !form.image.ru) return 'Для карусели нужна картинка.'
	if ((form.image.uz || form.image.en) && !form.image.ru)
		return 'Добавьте русскую картинку: она показывается там, где своей нет.'
	if (form.link.trim() && !/^https:\/\/[^\s/]+\.\S+$/.test(form.link.trim()))
		return 'Ссылка должна начинаться с https://.'
	if (!/^[\p{L}\d_-]{0,30}$/u.test(form.promoCode.trim()))
		return 'В промокоде подходят только буквы, цифры и дефис.'
	if (!form.startsOn || !form.endsOn) return 'Укажите первый и последний день показа.'
	if (form.startsOn > form.endsOn) return 'Последний день показа раньше первого.'
	if (Number(form.cost) > 2_000_000_000) return 'Проверьте стоимость: она слишком большая.'
	if (form.paidOn && !Number(form.cost)) return 'Укажите, сколько заплатил партнёр.'
	if (form.paidOn > today()) return 'День оплаты ещё не наступил.'
	return null
}

export const CampaignForm = () => {
	const { id } = useParams()
	const canEdit = useCanEdit('ads')
	const partners = useQuery({
		queryKey: ['/ad-partners'],
		queryFn: () => get<TAdPartner[]>('/ad-partners')
	})
	const campaign = useQuery({
		queryKey: ['/ad-campaigns', id],
		queryFn: () => get<TAdCampaignFull>(`/ad-campaigns/${id}`),
		enabled: !!id
	})
	if (!canEdit) return <Navigate to='/ads' />
	const error = partners.error ?? campaign.error
	if (error) return <Notice>{error.message}</Notice>
	if (!partners.data || (id && !campaign.data)) return <Skeleton />
	return (
		<Form
			key={id ?? 'new'}
			item={campaign.data}
			partners={partners.data}
		/>
	)
}

const Form = ({ item, partners }: { item?: TAdCampaignFull; partners: TAdPartner[] }) => {
	const navigate = useNavigate()
	const [form, setForm] = useState(() => formOf(item))
	const saved = useRef(form)
	const change = (values: Partial<TForm>) => setForm(previous => ({ ...previous, ...values }))
	const save = useAction(
		() => {
			const body = { ...form, cost: Number(form.cost), paidOn: form.paidOn || null }
			return item
				? put<{ id: string }>(`/ad-campaigns/${item.id}`, body)
				: post<{ id: string }>('/ad-campaigns', body)
		},
		item ? 'Кампания сохранена' : 'Кампания создана, теперь её нужно утвердить',
		({ id }) => {
			saved.current = form
			navigate(`/ads/${id}`, { replace: true })
		}
	)
	const problem = problemOf(form)
	const partner = partners.find(({ id }) => id === form.partnerId)
	return (
		<>
			<LeaveGuard isDirty={() => saved.current !== form} />
			<PageHead
				title={item ? nameOf(item.title) : 'Новая кампания'}
				hint={
					item?.status === 'ACTIVE'
						? 'Кампания утверждена: изменения сразу увидят в приложении.'
						: 'После сохранения кампанию нужно утвердить, и только тогда она появится в приложении.'
				}
				back={{ to: item ? `/ads/${item.id}` : '/ads', text: item ? 'К кампании' : 'Все кампании' }}
			/>
			<form
				onSubmit={event => {
					event.preventDefault()
					if (!problem) save.mutate(undefined)
				}}
			>
				<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
					<div className='grid min-w-0 gap-4'>
						<Card title='Партнёр и место'>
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
									label='Где показывать'
									hint={PLACES[form.place].hint}
								>
									{id => (
										<select
											id={id}
											value={form.place}
											onChange={({ target }) => change({ place: target.value as TAdPlaceName })}
											className='input'
										>
											{PLACE_NAMES.map(place => (
												<option
													key={place}
													value={place}
												>
													{PLACES[place].name}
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
									label='Заголовок'
									hint={
										form.place === 'CAROUSEL'
											? 'В карусели видна только картинка. Заголовок прочитает вслух телефон незрячего человека.'
											: 'Например: «Протеин со скидкой 15%».'
									}
									value={form.title}
									isFull
									maxLength={80}
									onChange={title => change({ title })}
								/>
								{form.place !== 'CAROUSEL' && (
									<TextField
										label='Текст'
										hint='Одно-два предложения. Можно оставить пустым.'
										value={form.text}
										rows={3}
										maxLength={200}
										onChange={text => change({ text })}
									/>
								)}
								<div>
									<p className='mb-3 text-ink-soft'>
										Лучше всего подходит картинка 1308 × 640. Если для языка своей картинки нет,
										показывается русская.
									</p>
									<div className='grid gap-4 md:grid-cols-3'>
										{CODES.map(code => (
											<PhotoField
												key={code}
												label={`Картинка: ${LANGUAGES[code]}`}
												path='/ads/file'
												value={form.image[code]}
												onChange={value => change({ image: { ...form.image, [code]: value } })}
											/>
										))}
									</div>
								</div>
								<div className='grid gap-4 md:grid-cols-2'>
									<Field
										label='Ссылка'
										hint='Откроется по нажатию. Можно оставить пустой.'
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
									{form.place !== 'CAROUSEL' && (
										<Field
											label='Промокод партнёра'
											hint='Человек скопирует его одним нажатием. Скидку даёт партнёр у себя.'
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
						<Card title='Дни и деньги'>
							<div className='grid gap-4 md:grid-cols-2'>
								{(
									[
										['startsOn', 'Первый день показа', ''],
										['endsOn', 'Последний день показа', 'Входит целиком.']
									] as const
								).map(([key, label, hint]) => (
									<Field
										key={key}
										label={label}
										hint={hint}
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
								<Field
									label='Сколько платит партнёр, сум'
									hint='За всю кампанию. 0, если показываем бесплатно.'
								>
									{id => (
										<input
											id={id}
											inputMode='numeric'
											value={form.cost}
											onChange={({ target }) =>
												change({ cost: target.value.replace(/\D/g, '').slice(0, 10) })
											}
											className='input'
										/>
									)}
								</Field>
								<Field
									label='Когда пришли деньги'
									hint='Пока поле пустое, деньги не попадают в итоги месяца.'
								>
									{id => (
										<input
											id={id}
											type='date'
											max={today()}
											value={form.paidOn}
											onChange={({ target }) => change({ paidOn: target.value })}
											className='input'
										/>
									)}
								</Field>
							</div>
						</Card>
					</div>
					<Card title='Так это выглядит'>
						<Preview
							language='ru'
							campaign={{ ...form, partner: partner?.name ?? 'Партнёр' }}
						/>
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
