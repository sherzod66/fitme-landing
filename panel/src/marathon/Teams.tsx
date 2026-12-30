import { useQuery } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { useState } from 'react'

import { get, post, put } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { number } from '../texts'
import type { TMarathonFull, TTeamPerson, TTeams } from '../types'
import { Badge, Button, Card, Dialog, Notice, Person, Skeleton } from '../ui'

import { points } from './shared'

export const Teams = ({ marathon }: { marathon: TMarathonFull }) => {
	const canEdit = useCanEdit('marathons')
	const [isShuffle, setIsShuffle] = useState(false)
	const path = `/marathons/${marathon.id}`
	const isLive = ['JOINING', 'SOON', 'RUNNING'].includes(marathon.phase)
	const { data, error } = useQuery({
		queryKey: [path, 'teams'],
		queryFn: () => get<TTeams>(`${path}/teams`)
	})
	const shuffle = useAction(
		() => post(`${path}/teams/shuffle`),
		'Участники поделены на команды',
		() => setIsShuffle(false)
	)
	const move = useAction(
		({ id, ...body }: { id: string; teamId: string; isCaptain?: boolean }) =>
			put(`${path}/members/${id}/team`, body),
		'Готово'
	)
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const nameOfTeam = ({ name, number: position }: TTeams['teams'][number]) =>
		name ?? `Команда ${position}`
	const row = (item: TTeamPerson) => (
		<li
			key={item.id}
			className='flex flex-wrap items-center justify-between gap-2 py-2'
		>
			<Person
				name={item.person.name}
				avatar={item.person.avatar}
				hint={points(item.points)}
			/>
			<span className='flex flex-wrap items-center gap-2'>
				{item.isCaptain && <Badge tone='blue'>капитан</Badge>}
				{canEdit && isLive && (
					<>
						{item.teamId && !item.isCaptain && (
							<Button
								aria-label={`${item.person.name}: сделать капитаном`}
								title='Сделать капитаном'
								disabled={move.isPending}
								onClick={() => move.mutate({ id: item.id, teamId: item.teamId!, isCaptain: true })}
							>
								<Star size={18} />
							</Button>
						)}
						<select
							aria-label={`${item.person.name}: команда`}
							value={item.teamId ?? ''}
							disabled={move.isPending}
							onChange={({ target }) => move.mutate({ id: item.id, teamId: target.value })}
							className='input w-auto'
						>
							{!item.teamId && <option value=''>без команды</option>}
							{data.teams.map(team => (
								<option
									key={team.id}
									value={team.id}
								>
									{nameOfTeam(team)}
								</option>
							))}
						</select>
					</>
				)}
			</span>
		</li>
	)
	return (
		<>
			<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
				<p className='max-w-2xl text-ink-soft'>
					По {marathon.teamSize} человек в команде. Система делит участников в день старта: в
					команде одна цель и поровну новичков и опытных.
				</p>
				{canEdit && isLive && marathon.day <= 1 && (
					<Button
						onClick={() => (data.teams.length ? setIsShuffle(true) : shuffle.mutate(undefined))}
					>
						{data.teams.length ? 'Поделить заново' : 'Поделить сейчас'}
					</Button>
				)}
			</div>
			{!data.teams.length && !data.free.length && (
				<p className='rounded-2xl bg-white px-4 py-12 text-center text-ink-soft'>
					Участников пока нет.
				</p>
			)}
			<div className='grid items-start gap-4 lg:grid-cols-2'>
				{data.free.length > 0 && (
					<Card title={`Без команды: ${number(data.free.length)}`}>
						<ul className='max-h-[60vh] divide-y divide-line overflow-y-auto'>
							{data.free.map(row)}
						</ul>
					</Card>
				)}
				{data.teams.map(team => (
					<Card
						key={team.id}
						title={nameOfTeam(team)}
						action={
							<span className='text-ink-soft'>
								{team.place} место, в среднем {points(team.points)}
							</span>
						}
					>
						<ul className='divide-y divide-line'>{team.people.map(row)}</ul>
					</Card>
				))}
			</div>
			{isShuffle && (
				<Dialog
					title='Поделить на команды заново?'
					onClose={() => setIsShuffle(false)}
				>
					<p className='mb-4 text-ink-soft'>
						Нынешние команды, их названия и переписка пропадут без возможности вернуть.
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={() => setIsShuffle(false)}>Отмена</Button>
						<Button
							look='danger'
							isBusy={shuffle.isPending}
							onClick={() => shuffle.mutate(undefined)}
						>
							Поделить заново
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}
