import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { get, post, put, remove } from '../api'
import { Order, newKey, removeAt, replaceAt, swap } from '../builder/shared'
import { TextField, fullText } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { LANGUAGES, number, plural } from '../texts'
import type { TReadyText, TTalkStep } from '../types'
import { Button, Card, Dialog, Field, Notice, Skeleton } from '../ui'

import { PushFields, PushPreview, emptyPush, isFull } from './push'
import { Talk } from './shared'

type TKind = TReadyText['kind']
const WORDS: Record<TKind, { add: string; name: string; empty: string }> = {
	TALK: {
		add: 'Новый разговор',
		name: 'Например: «Не прошла оплата»',
		empty: 'Готовых разговоров пока нет.'
	},
	REPLY: {
		add: 'Новый ответ',
		name: 'Например: «Как отменить подписку»',
		empty: 'Готовых ответов пока нет.'
	},
	PUSH: {
		add: 'Новый шаблон',
		name: 'Например: «Праздничная скидка»',
		empty: 'Шаблонов пока нет. Сохраните здесь тексты, которые пригодятся ещё раз.'
	}
}
const SLOTS =
	'Можно вставить {имя}, {сотрудник}, {тариф} и {дата}: панель сама подставит данные человека.'

export const ReadyTexts = ({ kind }: { kind: TKind }) => {
	const canEdit = useCanEdit('mailings')
	const canSuggest = useCanEdit('crm') && !canEdit
	const [open, setOpen] = useState<{
		text: TReadyText | null
		do: 'edit' | 'erase' | 'suggest'
	} | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/ready-texts', kind],
		queryFn: () => get<TReadyText[]>('/ready-texts', { kind })
	})
	const close = () => setOpen(null)
	const erase = useAction((id: string) => remove(`/ready-texts/${id}`), 'Текст удалён', close)
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	return (
		<>
			{canEdit && (
				<div className='mb-4 flex justify-end'>
					<Button
						look='main'
						onClick={() => setOpen({ text: null, do: 'edit' })}
					>
						<Plus size={18} />
						{WORDS[kind].add}
					</Button>
				</div>
			)}
			{data.length ? (
				<ul className='grid items-start gap-4 lg:grid-cols-2'>
					{data.map(text => (
						<li key={text.id}>
							<Card title={text.name}>
								{!!text.used && (
									<p className='-mt-2 mb-3 text-sm text-ink-soft'>
										Использован {number(text.used)} {plural(text.used, 'раз', 'раза', 'раз')}
									</p>
								)}
								{text.kind === 'TALK' ? (
									<Talk steps={text.content.steps} />
								) : text.kind === 'PUSH' ? (
									<PushPreview {...text.content} />
								) : (
									<Languages text={text.content} />
								)}
								{(canEdit || canSuggest) && (
									<div className='mt-4 flex flex-wrap gap-2'>
										{canEdit ? (
											<>
												<Button onClick={() => setOpen({ text, do: 'edit' })}>Изменить</Button>
												<Button
													look='danger'
													onClick={() => setOpen({ text, do: 'erase' })}
												>
													Удалить
												</Button>
											</>
										) : (
											<Button onClick={() => setOpen({ text, do: 'suggest' })}>
												Предложить правку
											</Button>
										)}
									</div>
								)}
							</Card>
						</li>
					))}
				</ul>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					{WORDS[kind].empty}
				</p>
			)}
			{open?.do === 'edit' && (
				<Form
					kind={kind}
					text={open.text}
					onClose={close}
				/>
			)}
			{open?.do === 'suggest' && open.text && (
				<Suggest
					text={open.text}
					onClose={close}
				/>
			)}
			{open?.do === 'erase' && (
				<Dialog
					title={`Удалить «${open.text?.name}»?`}
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>
						{kind === 'TALK'
							? 'Правила, где стоит этот разговор, продолжат работать, но без подсказки сотруднику.'
							: 'Вернуть текст будет нельзя. Уже отправленные сообщения не изменятся.'}
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={close}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => open.text && erase.mutate(open.text.id)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}

const Languages = ({ text }: { text: Record<string, string> }) => (
	<dl className='grid gap-3'>
		{Object.entries(LANGUAGES).map(([code, name]) => (
			<div key={code}>
				<dt className='text-sm text-ink-soft'>{name}</dt>
				<dd
					lang={code}
					className='whitespace-pre-line break-words'
				>
					{text[code] || '—'}
				</dd>
			</div>
		))}
	</dl>
)

const Suggest = ({ text, onClose }: { text: TReadyText; onClose: () => void }) => {
	const [value, setValue] = useState('')
	const send = useAction(
		() => post(`/ready-texts/${text.id}/suggest`, { text: value }),
		'Правка отправлена администратору',
		onClose
	)
	return (
		<Dialog
			title={`Правка: «${text.name}»`}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					send.mutate(undefined)
				}}
			>
				<Field
					label='Что изменить и почему'
					hint='Администратор получит задачу с вашим предложением.'
				>
					{id => (
						<textarea
							id={id}
							rows={5}
							required
							minLength={3}
							maxLength={1000}
							value={value}
							onChange={({ target }) => setValue(target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						isBusy={send.isPending}
					>
						Отправить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}

type TStep = Required<TTalkStep> & { key: string }
const newStep = (step?: TTalkStep): TStep => ({
	key: newKey(),
	title: step?.title ?? '',
	hint: step?.hint ?? '',
	ru: step?.ru ?? '',
	uz: step?.uz ?? ''
})

const Form = ({
	kind,
	text,
	onClose
}: {
	kind: TKind
	text: TReadyText | null
	onClose: () => void
}) => {
	const [name, setName] = useState(text?.name ?? '')
	const [steps, setSteps] = useState(() =>
		text?.kind === 'TALK' ? text.content.steps.map(newStep) : [newStep()]
	)
	const [reply, setReply] = useState(() =>
		fullText(text?.kind === 'REPLY' ? text.content : undefined)
	)
	const [push, setPush] = useState(() => (text?.kind === 'PUSH' ? text.content : emptyPush()))
	const save = useAction(
		() => {
			const body = {
				kind,
				name,
				...(kind === 'TALK'
					? { steps: steps.map(({ title, hint, ru, uz }) => ({ title, hint, ru, uz })) }
					: kind === 'REPLY'
						? { reply }
						: push)
			}
			return text ? put(`/ready-texts/${text.id}`, body) : post('/ready-texts', body)
		},
		'Текст сохранён',
		onClose
	)
	const isReady =
		name.trim().length > 1 &&
		(kind === 'TALK'
			? steps.every(({ title }) => title.trim())
			: kind === 'REPLY'
				? isFull(reply)
				: isFull(push.title) && isFull(push.body))
	return (
		<Dialog
			title={text ? 'Изменить текст' : WORDS[kind].add}
			isForm
			onClose={onClose}
		>
			<form
				className='grid gap-5'
				onSubmit={event => {
					event.preventDefault()
					if (isReady) save.mutate(undefined)
				}}
			>
				<Field label='Название'>
					{id => (
						<input
							id={id}
							required
							minLength={2}
							maxLength={100}
							placeholder={WORDS[kind].name}
							value={name}
							onChange={({ target }) => setName(target.value)}
							className='input'
						/>
					)}
				</Field>
				{kind !== 'PUSH' && <p className='text-ink-soft'>{SLOTS}</p>}
				{kind === 'TALK' && (
					<>
						<ol className='grid gap-4'>
							{steps.map((step, index) => {
								const set = (values: Partial<TStep>) =>
									setSteps(list => replaceAt(list, index, item => ({ ...item, ...values })))
								const label = `Шаг ${index + 1}`
								return (
									<li
										key={step.key}
										className='grid gap-3 rounded-2xl bg-ground p-3'
									>
										<div className='flex items-center gap-2'>
											<input
												aria-label={`${label}: что делаем`}
												placeholder={`${label}: например, «Поздороваться»`}
												required
												maxLength={150}
												value={step.title}
												onChange={({ target }) => set({ title: target.value })}
												className='input font-semibold'
											/>
											<Order
												name={label}
												index={index}
												count={steps.length}
												onMove={to => setSteps(list => swap(list, index, to))}
											/>
											<button
												type='button'
												aria-label={`Удалить: ${label}`}
												disabled={steps.length < 2}
												onClick={() => setSteps(list => removeAt(list, index))}
												className='grid h-10 w-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:text-accent-deep disabled:opacity-25'
											>
												<Trash2 size={18} />
											</button>
										</div>
										<div className='grid gap-2 md:grid-cols-2'>
											{(['ru', 'uz'] as const).map(code => (
												<label key={code}>
													<span className='mb-1 block text-[13px] text-ink-soft'>
														Что сказать, {LANGUAGES[code]}
													</span>
													<textarea
														lang={code}
														rows={3}
														maxLength={2000}
														value={step[code]}
														onChange={({ target }) => set({ [code]: target.value })}
														className='input'
													/>
												</label>
											))}
										</div>
										<label>
											<span className='mb-1 block text-[13px] text-ink-soft'>
												Подсказка сотруднику, необязательно
											</span>
											<input
												maxLength={1000}
												value={step.hint}
												onChange={({ target }) => set({ hint: target.value })}
												className='input'
											/>
										</label>
									</li>
								)
							})}
						</ol>
						{steps.length < 20 && (
							<Button
								className='justify-self-start'
								onClick={() => setSteps(list => [...list, newStep()])}
							>
								<Plus size={18} />
								Добавить шаг
							</Button>
						)}
					</>
				)}
				{kind === 'REPLY' && (
					<TextField
						label='Ответ'
						isFull
						rows={7}
						maxLength={2000}
						value={reply}
						onChange={setReply}
					/>
				)}
				{kind === 'PUSH' && (
					<PushFields
						withTemplates={false}
						value={push}
						onChange={setPush}
					/>
				)}
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!isReady}
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
