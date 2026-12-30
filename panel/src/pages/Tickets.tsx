import clsx from 'clsx'

import { Left } from '../crm/shared'
import { useList, usePage } from '../hooks'
import { useStaff } from '../session'
import { TOPICS, ago, dateTime } from '../texts'
import type { TTicketRow } from '../types'
import { Badge, PageHead, Pager, Person, SearchBox, Table, Tabs } from '../ui'

const FILTERS = { WAITING: 'Ждут ответа', MINE: 'Мои', OPEN: 'Открытые', DONE: 'Закрытые' }
type TFilter = keyof typeof FILTERS

export const Tickets = () => {
	const me = useStaff()
	const { filter, searchTerm, page, change } = useList<TFilter>('WAITING')
	const { data, isLoading, isPlaceholderData, error } = usePage<TTicketRow, TFilter>(
		'/tickets',
		{ filter, searchTerm },
		page
	)
	return (
		<>
			<PageHead
				title='Обращения'
				hint='Вопросы из раздела «Поддержка» в приложении. Сверху те, кому нужно ответить раньше.'
			/>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Имя или номер обращения'
					onChange={search => change({ search })}
				/>
				<Tabs
					label='Какие обращения'
					value={filter}
					onChange={value => change({ filter: value })}
					items={Object.entries(FILTERS).map(([value, text]) => ({
						value: value as TFilter,
						text,
						count: data?.counts[value as TFilter]
					}))}
				/>
			</div>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
				empty={
					searchTerm
						? 'Таких обращений нет.'
						: filter === 'WAITING'
							? 'Все получили ответ.'
							: 'Здесь пока пусто.'
				}
				to={({ id }) => `/tickets/${id}`}
				columns={[
					{
						title: 'Кто пишет',
						cell: ({ user, number, isPriority }) => (
							<Person
								name={user.name}
								avatar={user.avatar}
								hint={isPriority ? `№ ${number}, без очереди` : `№ ${number}`}
							/>
						)
					},
					{
						title: 'Вопрос',
						cell: ({ topic, last }) => (
							<>
								<span className='block text-sm text-ink-soft'>{TOPICS[topic]}</span>
								<span
									className={clsx(
										'line-clamp-2 max-w-md break-words',
										!last?.isStaff && 'font-semibold'
									)}
								>
									{last?.isStaff && 'Ответ: '}
									{last?.text}
								</span>
							</>
						)
					},
					filter === 'DONE'
						? {
								title: 'Оценка',
								cell: ({ rating, closedAt }) => (
									<>
										{rating ? `${rating} из 5` : 'без оценки'}
										<span className='block text-sm text-ink-soft'>{ago(closedAt)}</span>
									</>
								)
							}
						: {
								title: 'Ответить',
								cell: ({ dueAt, last }) =>
									dueAt ? (
										<Left until={dueAt} />
									) : (
										<>
											<Badge tone='green'>ответ дан</Badge>
											<span className='block text-sm text-ink-soft'>
												{dateTime(last?.createdAt)}
											</span>
										</>
									)
							},
					{
						title: 'Кто ведёт',
						cell: ({ staff }) => (staff ? staff.id === me.id ? <b>вы</b> : staff.name : 'никто')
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
