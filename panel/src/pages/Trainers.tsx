import { useList, usePage } from '../hooks'
import { CHECKS, ago, nameOf, number, plural } from '../texts'
import type { TCheck, TTrainerRow } from '../types'
import { Badge, PageHead, Pager, Person, SearchBox, Table, Tabs } from '../ui'

const FILTERS = {
	ALL: 'Все',
	WAITING: 'Ждут проверки',
	NONE: 'Не проверены',
	APPROVED: 'Проверены',
	REJECTED: 'Отклонены',
	HIDDEN: 'Не в каталоге',
	BLOCKED: 'Заблокированы'
}
type TFilter = keyof typeof FILTERS

export const CheckBadge = ({ status }: { status: TCheck }) => (
	<Badge
		tone={
			({ NONE: 'grey', WAITING: 'yellow', APPROVED: 'green', REJECTED: 'red' } as const)[status]
		}
	>
		{CHECKS[status]}
	</Badge>
)

export const Trainers = () => {
	const { filter, searchTerm, page, change } = useList<TFilter>('ALL')
	const { data, isLoading, isPlaceholderData, error } = usePage<TTrainerRow, TFilter>(
		'/trainers',
		{ filter, searchTerm },
		page
	)
	return (
		<>
			<PageHead
				title='Тренеры'
				hint='Документы и анкету смотрит сотрудник. Отметку «Проверен» ставят здесь.'
			/>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Имя, телефон или почта'
					onChange={search => change({ search })}
				/>
				<Tabs
					label='Какие тренеры'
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
				to={({ id }) => `/trainers/${id}`}
				columns={[
					{
						title: 'Тренер',
						cell: ({ name, avatar, trainerInfo }) => (
							<Person
								name={name}
								avatar={avatar}
								hint={trainerInfo?.speciality}
							/>
						)
					},
					{
						title: 'Город',
						cell: ({ trainerInfo }) => (trainerInfo?.city ? nameOf(trainerInfo.city.name) : '—')
					},
					{
						title: 'Опыт',
						cell: ({ trainerInfo }) =>
							trainerInfo
								? `${trainerInfo.experience} ${plural(trainerInfo.experience, 'год', 'года', 'лет')}`
								: '—'
					},
					{
						title: 'Документы',
						cell: ({ trainerInfo }) =>
							!trainerInfo ? 'анкета не заполнена' : trainerInfo.documents || 'нет'
					},
					{
						title: 'Статус',
						cell: ({ blockedAt, isTrainerDraft, trainerInfo }) => (
							<span className='inline-flex flex-wrap gap-1 max-md:justify-end'>
								{blockedAt ? (
									<Badge tone='red'>Заблокирован</Badge>
								) : (
									<CheckBadge status={trainerInfo?.checkStatus ?? 'NONE'} />
								)}
								{isTrainerDraft && <Badge tone='grey'>Ещё не в каталоге</Badge>}
								{trainerInfo?.isHidden && <Badge tone='grey'>Не в каталоге</Badge>}
							</span>
						)
					},
					{ title: 'Учеников', cell: ({ students }) => number(students), isRight: true },
					{ title: 'Последний вход', cell: ({ lastSeenAt }) => ago(lastSeenAt) }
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
