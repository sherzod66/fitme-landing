import { JournalTable } from '../JournalTable'
import { useList, usePage } from '../hooks'
import { SECTION_NAMES } from '../texts'
import type { TJournalRow, TSection } from '../types'
import { PageHead, Pager, SearchBox, Tabs } from '../ui'

/** Разделы, в которых уже есть действия */
const SECTIONS: TSection[] = [
	'users',
	'trainers',
	'programs',
	'payments',
	'tariffs',
	'challenges',
	'promo',
	'invites',
	'ads',
	'crm',
	'mailings',
	'settings',
	'staff'
]

export const Journal = () => {
	const { filter, searchTerm, page, change } = useList<TSection | 'ALL'>('ALL')
	const { data, isLoading, isPlaceholderData, error } = usePage<TJournalRow>(
		'/journal',
		{ section: filter === 'ALL' ? undefined : filter, searchTerm },
		page
	)
	return (
		<>
			<PageHead
				title='Журнал'
				hint='Кто, что и когда сделал и по какой причине. Записи нельзя изменить или удалить.'
			/>
			<div className='mb-4 grid gap-3'>
				<SearchBox
					value={searchTerm}
					placeholder='Сотрудник, объект или причина'
					onChange={search => change({ search })}
				/>
				<Tabs
					label='Раздел'
					value={filter}
					onChange={value => change({ filter: value === 'ALL' ? '' : value })}
					items={[
						{ value: 'ALL', text: 'Все' },
						...SECTIONS.map(value => ({ value, text: SECTION_NAMES[value] }))
					]}
				/>
			</div>
			<JournalTable
				rows={data?.items}
				isLoading={isLoading}
				isStale={isPlaceholderData}
				error={error}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}
