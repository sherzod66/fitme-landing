import { useQuery } from '@tanstack/react-query'
import { useCallback, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, put, remove } from '../api'
import { LeaveGuard } from '../builder/shared'
import { ConditionsFields, ListSelect, Reach, describe } from '../crm/audience'
import { PushFields, PushPreview, ScreenSelect, emptyPush, isFull } from '../crm/push'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { SCREENS, dateTime, fromInput, number, toInput } from '../texts'
import type { TConditions, TMailing } from '../types'
import { Button, Card, Dialog, Facts, Field, Notice, PageHead, Skeleton } from '../ui'

import { MailingStatus } from './Mailings'

const BACK = { to: '/mailings/letters', text: 'Ручные рассылки' }

export const MailingForm = () => {
	const { id = '' } = useParams()
	const canEdit = useCanEdit('mailings')
	const isNew = id === 'new'
	const { data, error } = useQuery({
		queryKey: ['/mailings', id],
		queryFn: () => get<TMailing>(`/mailings/${id}`),
		enabled: !isNew,
		// Пока рассылка уходит, числа меняются
		refetchInterval: query => (query.state.data?.status === 'SENDING' ? 5000 : false)
	})
	if (error)
		return (
			<>
				<PageHead
					title='Рассылка'
					back={BACK}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!isNew && !data) return <Skeleton />
	return canEdit && (!data || data.status === 'DRAFT') ? (
		<Form
			key={id}
			mailing={data ?? null}
		/>
	) : data ? (
		<Sent mailing={data} />
	) : (
		<Notice>Создавать рассылки может только администратор.</Notice>
	)
}

/** Отправленная или запланированная: менять уже нечего, видны текст и результат */
const Sent = ({ mailing }: { mailing: TMailing }) => {
	const canEdit = useCanEdit('mailings')
	const cancel = useAction(
		() => post(`/mailings/${mailing.id}/cancel`),
		'Отправка отменена, рассылка снова черновик'
	)
	const { status, people, pushed, opened, sendAt, sentAt } = mailing
	return (
		<>
			<PageHead
				title={mailing.name}
				hint={describe(mailing.conditions)}
				back={BACK}
				action={
					canEdit &&
					status === 'SCHEDULED' && (
						<Button
							isBusy={cancel.isPending}
							onClick={() => cancel.mutate(undefined)}
						>
							Отменить отправку
						</Button>
					)
				}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-2'>
				<Card title='Результат'>
					<Facts
						items={[
							['Статус', <MailingStatus status={status} />],
							[sentAt ? 'Отправлена' : 'Уйдёт', dateTime(sentAt ?? sendAt)],
							...((status === 'SENT' || status === 'SENDING'
								? [
										['Получили', number(people)],
										['Из них на телефон', number(pushed)],
										[
											'Открыли',
											people
												? `${number(opened)}, это ${Math.round((opened / people) * 100)}%`
												: number(opened)
										]
									]
								: []) as [string, string][]),
							['Кто отправил', mailing.staff?.name ?? '—']
						]}
					/>
				</Card>
				<Card title='Уведомление'>
					<PushPreview {...mailing} />
					<p className='mt-3 text-sm text-ink-soft'>
						По нажатию открывается: {SCREENS[mailing.screen]?.toLowerCase()}
						{mailing.isOffer && '. Это акция: приходит тем, кто согласился'}
					</p>
				</Card>
			</div>
		</>
	)
}

const Form = ({ mailing }: { mailing: TMailing | null }) => {
	const navigate = useNavigate()
	const isChanged = useRef(false)
	const isDirty = useCallback(() => isChanged.current, [])
	const [isSending, setIsSending] = useState(false)
	const [isErasing, setIsErasing] = useState(false)
	const [name, setName] = useState(mailing?.name ?? '')
	const [push, setPush] = useState(() =>
		mailing ? { title: mailing.title, body: mailing.body } : emptyPush()
	)
	const [screen, setScreen] = useState(mailing?.screen ?? 'HOME')
	const [isOffer, setIsOffer] = useState(mailing?.isOffer ?? false)
	const [conditions, setConditions] = useState<TConditions>(mailing?.conditions ?? {})
	const change =
		<T,>(set: (value: T) => void) =>
		(value: T) => {
			isChanged.current = true
			set(value)
		}
	const store = async () => {
		const body = { name, ...push, screen, isOffer, conditions }
		const saved = mailing
			? await put<TMailing>(`/mailings/${mailing.id}`, body)
			: await post<TMailing>('/mailings', body)
		isChanged.current = false
		return saved
	}
	const save = useAction(store, 'Черновик сохранён', ({ id }) => {
		if (!mailing) navigate(`/mailings/letters/${id}`, { replace: true })
	})
	const isReady = name.trim().length > 1 && isFull(push.title) && isFull(push.body)
	const erase = useAction(
		() => remove(`/mailings/${mailing?.id}`),
		'Черновик удалён',
		() => {
			isChanged.current = false
			navigate(BACK.to, { replace: true })
		}
	)
	return (
		<>
			<LeaveGuard isDirty={isDirty} />
			<PageHead
				title={mailing ? mailing.name : 'Новая рассылка'}
				hint='Уведомление придёт на телефон и останется в приложении, в разделе «Уведомления».'
				back={BACK}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<div className='grid min-w-0 gap-4'>
					<Card title='Что отправить'>
						<div className='grid gap-5'>
							<Field
								label='Название для своих'
								hint='Люди его не увидят.'
							>
								{id => (
									<input
										id={id}
										maxLength={100}
										value={name}
										onChange={({ target }) => change(setName)(target.value)}
										className='input'
									/>
								)}
							</Field>
							<PushFields
								value={push}
								onChange={change(setPush)}
							/>
							<ScreenSelect
								value={screen}
								onChange={change(setScreen)}
							/>
							<div>
								<Check
									value={isOffer}
									onChange={change(setIsOffer)}
								>
									Это акция, скидка или реклама
								</Check>
								<p className='text-sm text-ink-soft'>
									По правилам App Store акции приходят на телефон только тем, кто на них согласился.
								</p>
							</div>
						</div>
					</Card>
					<Card
						title='Кому'
						action={<ListSelect onPick={change(setConditions)} />}
					>
						<ConditionsFields
							value={conditions}
							onChange={change(setConditions)}
						/>
					</Card>
				</div>
				<div className='grid gap-4 lg:sticky lg:top-4'>
					<Card title='Так это увидят'>
						<PushPreview {...push} />
					</Card>
					<Card title='Получат'>
						<Reach
							conditions={conditions}
							isOffer={isOffer}
						/>
						<div className='mt-4 grid gap-2'>
							<Button
								look='main'
								disabled={!isReady}
								onClick={() => setIsSending(true)}
							>
								Отправить
							</Button>
							<Button
								disabled={!isReady}
								isBusy={save.isPending}
								onClick={() => save.mutate(undefined)}
							>
								Сохранить черновик
							</Button>
							{mailing && (
								<Button
									look='danger'
									onClick={() => setIsErasing(true)}
								>
									Удалить черновик
								</Button>
							)}
						</div>
						{!isReady && (
							<p className='mt-3 text-sm text-ink-soft'>
								Чтобы отправить, заполните название, заголовок и текст на трёх языках.
							</p>
						)}
					</Card>
				</div>
			</div>
			{isSending && (
				<SendDialog
					conditions={conditions}
					isOffer={isOffer}
					onSave={store}
					onClose={() => setIsSending(false)}
				/>
			)}
			{isErasing && (
				<Dialog
					title='Удалить черновик?'
					onClose={() => setIsErasing(false)}
				>
					<p className='mb-4 text-ink-soft'>Эту рассылку ещё никто не получил.</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setIsErasing(false)}>Оставить</Button>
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

/** Отправленное не вернуть, поэтому перед отправкой ещё раз видно, кому оно уйдёт */
const SendDialog = ({
	conditions,
	isOffer,
	onSave,
	onClose
}: {
	conditions: TConditions
	isOffer: boolean
	onSave: () => Promise<TMailing>
	onClose: () => void
}) => {
	const navigate = useNavigate()
	const [isLater, setIsLater] = useState(false)
	const [sendAt, setSendAt] = useState(() => toInput(new Date(Date.now() + 3600_000)))
	const send = useAction(
		async () => {
			const { id } = await onSave()
			// Черновик уже сохранён: если время не подойдёт, текст не пропадёт
			try {
				await post(`/mailings/${id}/send`, isLater ? { sendAt: fromInput(sendAt) } : {})
			} finally {
				navigate(`/mailings/letters/${id}`, { replace: true })
			}
		},
		isLater ? 'Рассылка запланирована' : 'Рассылка отправляется',
		onClose
	)
	return (
		<Dialog
			title='Отправить рассылку?'
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					send.mutate(undefined)
				}}
			>
				<p className='text-ink-soft'>
					{describe(conditions)}. Отправленное уведомление не вернуть.
				</p>
				<Reach
					conditions={conditions}
					isOffer={isOffer}
				/>
				<Check
					value={isLater}
					onChange={setIsLater}
				>
					Отправить позже
				</Check>
				{isLater && (
					<Field
						label='Когда'
						hint='По ташкентскому времени, в рабочие часы.'
					>
						{id => (
							<input
								id={id}
								type='datetime-local'
								required
								value={sendAt}
								onChange={({ target }) => setSendAt(target.value)}
								className='input'
							/>
						)}
					</Field>
				)}
				<div className='flex justify-end gap-2'>
					<Button onClick={onClose}>Вернуться</Button>
					<Button
						type='submit'
						look='main'
						isBusy={send.isPending}
					>
						{isLater ? 'Запланировать' : 'Отправить сейчас'}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
