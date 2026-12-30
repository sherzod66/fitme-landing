import { useList, usePage } from '../hooks'
import { GOALS, SOURCES, ago, date, shortDate } from '../texts'
import type { TUserRow } from '../types'
import { Badge, PageHead, Pager, Person, SearchBox, Table, Tabs } from '../ui'

const FILTERS = {
	ALL: 'Все',
	PREMIUM: 'Premium',
	FREE: 'Без Premium',
	BLOCKED: 'Заблокированные',
	NO_PHONE: 'Без номера'
}
type TFilter = keyof typeof FILTERS

export const Users = () => {
	const { filter, searchTerm, page, change } = useList<TFilter>('ALL')
	const { data, isLoading, isPlaceholderData, error } = usePage<TUserRow, TFilter>(
		'/users',
		{ filter, searchTerm },
		page
	)
	return (
		<>
			<PageHead
				title='Пользователи'
				hint='Здесь спортсмены и администраторы приложения. Тренеры собраны в отдельном разделе.'
			/>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Имя, телефон или почта'
					onChange={search => change({ search })}
				/>
				<Tabs
					label='Какие пользователи'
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
					searchTerm ? 'Никого не нашли. Проверьте имя, номер или почту.' : 'Здесь пока никого.'
				}
				to={({ id }) => `/users/${id}`}
				columns={[
					{
						title: 'Имя',
						cell: ({ name, avatar, email }) => (
							<Person
								name={name}
								avatar={avatar}
								hint={email}
							/>
						)
					},
					{
						title: 'Телефон',
						cell: ({ phoneNumber }) => (
							<span className='whitespace-nowrap'>{phoneNumber ?? 'не указан'}</span>
						)
					},
					{
						title: 'Статус',
						cell: ({ blockedAt, premium }) =>
							blockedAt ? (
								<Badge tone='red'>Заблокирован</Badge>
							) : premium ? (
								<>
									<Badge tone='green'>Premium</Badge>
									<span className='block text-sm text-ink-soft'>
										до {date(premium.expiresAt)}, {SOURCES[premium.source]}
									</span>
								</>
							) : (
								<Badge tone='grey'>Без Premium</Badge>
							)
					},
					{ title: 'Цель', cell: ({ goal }) => (goal ? GOALS[goal] : '—') },
					{ title: 'Последний вход', cell: ({ lastSeenAt }) => ago(lastSeenAt) },
					{
						title: 'Регистрация',
						cell: ({ createdAt }) => (
							<span className='whitespace-nowrap'>{shortDate(createdAt)}</span>
						)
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
