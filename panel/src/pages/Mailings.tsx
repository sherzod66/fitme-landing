import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, put, remove } from '../api'
import { ReadyTexts } from '../crm/ReadyTexts'
import { ConditionsFields, Reach, describe, peopleText } from '../crm/audience'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit } from '../session'
import { TRIGGERS, date, dateTime, number } from '../texts'
import type { TConditions, TMailing, TPeopleList, TRule } from '../types'
import { Badge, Button, ButtonLink, Dialog, Field, PageHead, Pager, Table, Tabs } from '../ui'

const TABS = {
	rules: 'Автоматические',
	letters: 'Ручные рассылки',
	lists: 'Списки получателей',
	templates: 'Шаблоны'
}
type TTab = keyof typeof TABS
const HINTS: Record<TTab, string> = {
	rules:
		'Правило само замечает событие, пишет человеку, а если не помогло, ставит задачу координатору.',
	letters: 'Одно сообщение для выбранных людей: сейчас или в назначенное время.',
	lists: 'Список обновляется сам: в нём всегда те, кто подходит под условия сегодня.',
	templates: 'Тексты уведомлений, которые можно вставить в рассылку или правило.'
}

export const Mailings = () => {
	const { tab = 'rules' } = useParams() as { tab?: TTab }
	const navigate = useNavigate()
	return (
		<>
			<PageHead
				title='Рассылки'
				hint={HINTS[tab]}
			/>
			<div className='mb-4'>
				<Tabs
					label='Разделы'
					value={tab}
					onChange={value => navigate(value === 'rules' ? '/mailings' : `/mailings/${value}`)}
					items={Object.entries(TABS).map(([value, text]) => ({ value: value as TTab, text }))}
				/>
			</div>
			{tab === 'letters' ? (
				<Letters />
			) : tab === 'lists' ? (
				<Lists />
			) : tab === 'templates' ? (
				<ReadyTexts kind='PUSH' />
			) : (
				<Rules />
			)}
		</>
	)
}

const Rules = () => {
	const canEdit = useCanEdit('mailings')
	const { data, error } = useQuery({
		queryKey: ['/rules'],
		queryFn: () => get<TRule[]>('/rules')
	})
	const turn = useAction(({ id, isOn }: TRule) => put(`/rules/${id}/on`, { isOn: !isOn }), 'Готово')
	return (
		<>
			{canEdit && (
				<div className='mb-4 flex justify-end'>
					<ButtonLink
						to='/mailings/rules/new'
						look='main'
					>
						<Plus size={18} />
						Новое правило
					</ButtonLink>
				</div>
			)}
			<Table
				rows={data}
				error={error}
				empty='Правил пока нет.'
				to={({ id }) => `/mailings/rules/${id}`}
				columns={[
					{
						title: 'Правило',
						cell: ({ name, trigger, days }) => (
							<>
								<span className='block'>{name}</span>
								<span className='block text-sm font-normal text-ink-soft'>
									{TRIGGERS[trigger]?.when(days)}
								</span>
							</>
						)
					},
					{
						title: 'Что делает',
						cell: ({ title, hasTask }) =>
							title
								? hasTask
									? 'Уведомление, потом задача'
									: 'Уведомление'
								: 'Задача координатору'
					},
					{
						title: 'За 30 дней',
						cell: ({ stats }) =>
							stats ? (
								<>
									{peopleText(stats.cases)}
									<span className='block text-sm text-ink-soft'>
										{stats.notified > 0 && `помогло ${number(stats.helped)}, `}задач{' '}
										{number(stats.tasks)}
									</span>
								</>
							) : (
								<span className='text-ink-soft'>не срабатывало</span>
							)
					},
					{
						title: 'Работает',
						cell: rule =>
							canEdit ? (
								<Switch
									label={`Правило «${rule.name}»`}
									isOn={rule.isOn}
									isBusy={turn.isPending && turn.variables.id === rule.id}
									onClick={() => turn.mutate(rule)}
								/>
							) : rule.isOn ? (
								<Badge tone='green'>включено</Badge>
							) : (
								<Badge tone='grey'>выключено</Badge>
							)
					}
				]}
			/>
		</>
	)
}

const Switch = ({
	label,
	isOn,
	isBusy,
	onClick
}: {
	label: string
	isOn: boolean
	isBusy: boolean
	onClick: () => void
}) => (
	<button
		type='button'
		role='switch'
		aria-label={label}
		aria-checked={isOn}
		disabled={isBusy}
		onClick={onClick}
		className='grid h-10 w-14 place-items-center disabled:opacity-50'
	>
		<span
			className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${
				isOn ? 'justify-end bg-[#1F9D55]' : 'justify-start bg-[#B9B9C0]'
			}`}
		>
			<span className='h-6 w-6 rounded-full bg-white' />
		</span>
	</button>
)

const STATUSES: Record<TMailing['status'], [string, 'green' | 'yellow' | 'blue' | 'grey']> = {
	DRAFT: ['черновик', 'grey'],
	SCHEDULED: ['запланирована', 'blue'],
	SENDING: ['отправляется', 'yellow'],
	SENT: ['отправлена', 'green'],
	CANCELED: ['отменена', 'grey']
}
export const MailingStatus = ({ status }: Pick<TMailing, 'status'>) => (
	<Badge tone={STATUSES[status][1]}>{STATUSES[status][0]}</Badge>
)

const Letters = () => {
	const canEdit = useCanEdit('mailings')
	const { page, change } = useList('')
	const { data, isLoading, isPlaceholderData, error } = usePage<TMailing>('/mailings', {}, page)
	return (
		<>
			{canEdit && (
				<div className='mb-4 flex justify-end'>
					<ButtonLink
						to='/mailings/letters/new'
						look='main'
					>
						<Plus size={18} />
						Новая рассылка
					</ButtonLink>
				</div>
			)}
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty='Рассылок пока не было.'
				to={({ id }) => `/mailings/letters/${id}`}
				columns={[
					{
						title: 'Рассылка',
						cell: ({ name, title }) => (
							<>
								<span className='block'>{name}</span>
								<span className='block text-sm font-normal text-ink-soft'>{title.ru}</span>
							</>
						)
					},
					{ title: 'Кому', cell: ({ conditions }) => describe(conditions) },
					{
						title: 'Статус',
						cell: ({ status, sendAt, sentAt }) => (
							<>
								<MailingStatus status={status} />
								{(sentAt ?? sendAt) && (
									<span className='block text-sm text-ink-soft'>{dateTime(sentAt ?? sendAt)}</span>
								)}
							</>
						)
					},
					{
						title: 'Открыли',
						isRight: true,
						cell: ({ status, people, opened }) =>
							status === 'SENT' ? `${number(opened)} из ${number(people)}` : '—'
					}
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}

type TOpen = { list: TPeopleList | null; isErase?: boolean } | null

const Lists = () => {
	const canEdit = useCanEdit('mailings')
	const [open, setOpen] = useState<TOpen>(null)
	const { data, error } = useQuery({
		queryKey: ['/people-lists'],
		queryFn: () => get<TPeopleList[]>('/people-lists')
	})
	const close = () => setOpen(null)
	const erase = useAction((id: string) => remove(`/people-lists/${id}`), 'Список удалён', close)
	return (
		<>
			{canEdit && (
				<div className='mb-4 flex justify-end'>
					<Button
						look='main'
						onClick={() => setOpen({ list: null })}
					>
						<Plus size={18} />
						Новый список
					</Button>
				</div>
			)}
			<Table
				rows={data}
				error={error}
				empty='Списков пока нет.'
				columns={[
					{
						title: 'Список',
						cell: list => (
							<>
								<b className='block'>{list.name}</b>
								<span className='block text-sm text-ink-soft'>
									изменён {date((list as TPeopleList & { updatedAt: string }).updatedAt)}
								</span>
							</>
						)
					},
					{ title: 'Кто входит', cell: ({ conditions }) => describe(conditions) },
					{ title: 'Сейчас', isRight: true, cell: ({ people }) => peopleText(people) },
					...(canEdit
						? [
								{
									title: 'Действия',
									isRight: true,
									cell: (list: TPeopleList) => (
										<span className='inline-flex flex-wrap justify-end gap-2'>
											<Button onClick={() => setOpen({ list })}>Изменить</Button>
											<Button
												look='danger'
												onClick={() => setOpen({ list, isErase: true })}
											>
												Удалить
											</Button>
										</span>
									)
								}
							]
						: [])
				]}
			/>
			{open?.isErase && open.list ? (
				<Dialog
					title={`Удалить список «${open.list.name}»?`}
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>
						С людьми ничего не случится. Рассылки, где список уже выбран, тоже не изменятся.
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={close}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => open.list && erase.mutate(open.list.id)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			) : (
				open && (
					<ListForm
						list={open.list}
						onClose={close}
					/>
				)
			)}
		</>
	)
}

const ListForm = ({ list, onClose }: { list: TPeopleList | null; onClose: () => void }) => {
	const [name, setName] = useState(list?.name ?? '')
	const [conditions, setConditions] = useState<TConditions>(list?.conditions ?? {})
	const save = useAction(
		() => {
			const body = { name, conditions }
			return list ? put(`/people-lists/${list.id}`, body) : post('/people-lists', body)
		},
		'Список сохранён',
		onClose
	)
	return (
		<Dialog
			title={list ? 'Изменить список' : 'Новый список'}
			isForm
			onClose={onClose}
		>
			<form
				className='grid gap-5'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<Field label='Название'>
					{id => (
						<input
							id={id}
							required
							minLength={2}
							maxLength={100}
							placeholder='Например: «Premium закончился, давно не заходили»'
							value={name}
							onChange={({ target }) => setName(target.value)}
							className='input'
						/>
					)}
				</Field>
				<ConditionsFields
					value={conditions}
					onChange={setConditions}
				/>
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<div>
						<p className='text-sm text-ink-soft'>Подходят сейчас</p>
						<Reach conditions={conditions} />
					</div>
					<Button
						type='submit'
						look='main'
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
