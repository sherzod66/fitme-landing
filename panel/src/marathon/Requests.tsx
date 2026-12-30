import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { post } from '../api'
import { useAction, useList, usePage } from '../hooks'
import { NumberField } from '../money/Tariffs'
import { useCanEdit, useStaff } from '../session'
import { date, dateTime, number } from '../texts'
import type { TMarathonRequest } from '../types'
import {
	Button,
	Card,
	Dialog,
	Facts,
	Notice,
	PageHead,
	Pager,
	Person,
	ReasonDialog,
	Skeleton,
	Tabs
} from '../ui'

import { LIST } from './shared'

type TFilter = TMarathonRequest['status']
type TOpen = { request: TMarathonRequest; isAccepted: boolean } | null

export const Requests = () => {
	const { filter, page, change } = useList<TFilter>('WAITING')
	const { position } = useStaff()
	const canEdit = useCanEdit('marathons') && position !== 'MODERATOR'
	const [open, setOpen] = useState<TOpen>(null)
	const navigate = useNavigate()
	const { data, error } = usePage<TMarathonRequest>('/marathons/requests', { status: filter }, page)
	const decide = useAction(
		(body: { isAccepted: boolean; share?: number; answer?: string }) =>
			post<{ marathonId: string | null }>(`/marathons/requests/${open?.request.id}/decision`, body),
		'Решение сохранено',
		({ marathonId }) => {
			setOpen(null)
			if (marathonId) navigate(`/marathons/${marathonId}/edit`)
		}
	)
	return (
		<>
			<PageHead
				title='Заявки блогеров'
				hint='Принятая заявка становится черновиком массового марафона. Дальше вы настраиваете пакеты и задания и открываете набор.'
				back={LIST}
			/>
			<div className='mb-4'>
				<Tabs
					label='Какие заявки'
					value={filter}
					onChange={value => change({ filter: value })}
					items={[
						{
							value: 'WAITING',
							text: 'Ждут ответа',
							count: filter === 'WAITING' ? data?.count : undefined
						},
						{ value: 'ACCEPTED', text: 'Принятые' },
						{ value: 'DECLINED', text: 'Отклонённые' }
					]}
				/>
			</div>
			{error ? (
				<Notice>{error.message}</Notice>
			) : !data ? (
				<Skeleton />
			) : data.items.length ? (
				<div className='grid gap-4 lg:grid-cols-2'>
					{data.items.map(request => (
						<Card
							key={request.id}
							title={request.name}
						>
							<p className='mb-4 whitespace-pre-line break-words'>{request.idea}</p>
							<Facts
								items={[
									[
										'Блогер',
										<Person
											key='person'
											name={request.user.name}
											avatar={request.user.avatar}
										/>
									],
									['Страница', request.page],
									['Подписчиков', number(request.followers)],
									['Старт', date(request.startsAt)],
									['Участие', request.isPaid ? 'платное' : 'бесплатное'],
									['Получена', dateTime(request.createdAt)],
									...(request.answer ? [['Ответ', request.answer] as [string, string]] : [])
								]}
							/>
							{canEdit && request.status === 'WAITING' && (
								<div className='mt-4 flex flex-wrap gap-2'>
									<Button
										look='main'
										onClick={() => setOpen({ request, isAccepted: true })}
									>
										Принять и настроить
									</Button>
									<Button
										look='danger'
										onClick={() => setOpen({ request, isAccepted: false })}
									>
										Отклонить
									</Button>
								</div>
							)}
						</Card>
					))}
				</div>
			) : (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					{filter === 'WAITING' ? 'Новых заявок нет.' : 'Здесь пока пусто.'}
				</p>
			)}
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
			{open?.isAccepted && (
				<Accept
					request={open.request}
					isBusy={decide.isPending}
					onClose={() => setOpen(null)}
					onSubmit={share => decide.mutate({ isAccepted: true, share })}
				/>
			)}
			{open && !open.isAccepted && (
				<ReasonDialog
					title='Отклонить заявку?'
					text='Блогер увидит причину в приложении и сможет отправить новую заявку.'
					button='Отклонить'
					isDanger
					isBusy={decide.isPending}
					onSubmit={answer => decide.mutate({ isAccepted: false, answer })}
					onClose={() => setOpen(null)}
				/>
			)}
		</>
	)
}

const Accept = ({
	request,
	isBusy,
	onSubmit,
	onClose
}: {
	request: TMarathonRequest
	isBusy: boolean
	onSubmit: (share: number) => void
	onClose: () => void
}) => {
	const [share, setShare] = useState('50')
	return (
		<Dialog
			title={`Принять заявку «${request.name}»?`}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (!isBusy) onSubmit(Number(share))
				}}
			>
				<NumberField
					label='Доля блогера, %'
					hint='С каждой оплаты участия. Остальное получает FIT.ME. Изменить долю можно, пока набор не открыт.'
					value={share}
					isRequired
					onChange={setShare}
				/>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!share || Number(share) > 100}
						isBusy={isBusy}
					>
						Принять и настроить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
