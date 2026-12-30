import { Link } from 'react-router-dom'

import { useStaff } from './session'
import { POSITIONS, actionText, dateTime, detailsText, targetText } from './texts'
import type { TJournalRow, TPosition, TSection } from './types'
import { Table } from './ui'

/** Куда ведёт объект записи. Удалённое открыть нельзя */
const linkOf = ({ targetType, targetId, targetRole, action }: TJournalRow) => {
	if (!targetId || action === 'material.remove') return null
	const links: Record<string, [string, TSection] | undefined> = {
		USER: targetRole
			? targetRole === 'TRAINER'
				? [`/trainers/${targetId}`, 'trainers']
				: [`/users/${targetId}`, 'users']
			: undefined,
		STAFF: [`/staff/${targetId}`, 'staff'],
		WORKOUT_PLAN: [`/plans/workout/${targetId}`, 'programs'],
		NUTRITION_PLAN: [`/plans/nutrition/${targetId}`, 'programs'],
		PAYMENT: [`/money/payments/${targetId}`, 'payments']
	}
	return links[targetType ?? ''] ?? null
}

type TRow = TJournalRow & { position?: TPosition | null }

export const JournalTable = ({
	rows,
	withTarget = true,
	...state
}: {
	rows?: TRow[]
	withTarget?: boolean
	isLoading?: boolean
	isStale?: boolean
	error?: Error | null
}) => {
	const { rights } = useStaff()
	return (
		<Table
			{...state}
			rows={rows}
			empty='Записей пока нет.'
			columns={[
				{
					title: 'Действие',
					cell: row => {
						const details = detailsText(row)
						return (
							<>
								<span className='font-semibold'>{actionText(row)}</span>
								{details && <span className='block text-sm text-ink-soft'>{details}</span>}
							</>
						)
					}
				},
				...(withTarget
					? [
							{
								title: 'Объект',
								cell: (row: TRow) => {
									const link = linkOf(row)
									return link && rights[link[1]] !== 'none' ? (
										<Link
											to={link[0]}
											className='underline decoration-line underline-offset-4 hover:decoration-ink'
										>
											{targetText(row)}
										</Link>
									) : (
										targetText(row)
									)
								}
							}
						]
					: []),
				{ title: 'Причина', cell: row => row.reason ?? '—' },
				{
					title: 'Сотрудник',
					cell: row =>
						row.staffName ? (
							<>
								{row.staffName}
								{row.position && (
									<span className='block text-sm text-ink-soft'>{POSITIONS[row.position]}</span>
								)}
							</>
						) : (
							'система'
						)
				},
				{
					title: 'Когда',
					cell: row => <span className='whitespace-nowrap'>{dateTime(row.createdAt)}</span>
				}
			]}
		/>
	)
}
