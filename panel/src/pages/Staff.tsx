import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import { get, patch, post } from '../api'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { useStaff } from '../session'
import { LEVELS, POSITIONS, POSITION_HINTS, SECTION_NAMES, ago } from '../texts'
import type { TLevel, TPosition, TSection, TStaffRow } from '../types'
import {
	Badge,
	Button,
	Card,
	Dialog,
	Field,
	Notice,
	PageHead,
	Person,
	Skeleton,
	Table
} from '../ui'

export const Staff = () => {
	const [isAdding, setIsAdding] = useState(false)
	const { data, isLoading, error } = useQuery({
		queryKey: ['/staff'],
		queryFn: () => get<{ items: TStaffRow[]; positions: TPosition[] }>('/staff')
	})
	return (
		<>
			<PageHead
				title='Сотрудники и права'
				hint='Каждый сотрудник входит по своей почте. Роль решает, что ему видно и что можно менять.'
				action={
					data && (
						<Button
							look='main'
							onClick={() => setIsAdding(true)}
						>
							<Plus size={18} />
							Добавить сотрудника
						</Button>
					)
				}
			/>
			<div className='grid gap-4'>
				<Table
					rows={data?.items}
					isLoading={isLoading}
					error={error}
					empty='Сотрудников пока нет.'
					to={({ id }) => `/staff/${id}`}
					columns={[
						{
							title: 'Сотрудник',
							cell: ({ name, email }) => (
								<Person
									name={name}
									hint={email}
								/>
							)
						},
						{
							title: 'Роль',
							cell: ({ position, canAddStaff }) => (
								<>
									{POSITIONS[position]}
									{canAddStaff && (
										<span className='block text-sm text-ink-soft'>добавляет сотрудников</span>
									)}
								</>
							)
						},
						{
							title: 'Доступ',
							cell: ({ isActive }) =>
								isActive ? <Badge tone='green'>Открыт</Badge> : <Badge tone='grey'>Отключён</Badge>
						},
						{
							title: 'Последний вход',
							cell: ({ lastSignInAt }) => (lastSignInAt ? ago(lastSignInAt) : 'ещё не входил')
						}
					]}
				/>
				<Rights />
			</div>
			{isAdding && data && (
				<StaffForm
					positions={data.positions}
					onClose={() => setIsAdding(false)}
				/>
			)}
		</>
	)
}

const Rights = () => {
	const { data, error } = useQuery({
		queryKey: ['/staff/rights'],
		queryFn: () =>
			get<{ sections: TSection[]; rights: Record<TPosition, Record<TSection, TLevel>> }>(
				'/staff/rights'
			),
		staleTime: Infinity
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const positions = Object.keys(POSITIONS) as TPosition[]
	return (
		<Card title='Что кому доступно'>
			<div
				role='region'
				aria-label='Таблица прав'
				tabIndex={0}
				className='-mx-4 overflow-x-auto px-4 md:-mx-5 md:px-5'
			>
				<table className='w-full min-w-[720px] border-collapse text-[15px]'>
					<thead>
						<tr>
							<th
								scope='col'
								className='py-2 pr-4 text-left text-[13px] font-semibold text-ink-soft'
							>
								Раздел
							</th>
							{positions.map(position => (
								<th
									key={position}
									scope='col'
									className='px-2 py-2 text-left text-[13px] font-semibold text-ink-soft'
								>
									{POSITIONS[position]}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{data.sections.map(section => (
							<tr
								key={section}
								className='border-t border-line'
							>
								<th
									scope='row'
									className='py-2.5 pr-4 text-left font-medium'
								>
									{SECTION_NAMES[section]}
								</th>
								{positions.map(position => {
									const level = data.rights[position][section]
									return (
										<td
											key={position}
											className={clsx(
												'px-2 py-2.5',
												level === 'full' && 'font-semibold text-[#0B6B33]',
												level === 'none' && 'text-ink-soft'
											)}
										>
											{LEVELS[level]}
										</td>
									)
								})}
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<p className='mt-3 text-sm text-ink-soft'>
				Супер-админ может разрешить админу добавлять сотрудников. Такой админ приглашает
				модераторов, координаторов и финансистов.
			</p>
		</Card>
	)
}

/** Новый сотрудник или правка карточки. Почту сменить нельзя: по ней человек входит */
export const StaffForm = ({
	staff,
	positions,
	onClose
}: {
	staff?: TStaffRow
	positions: TPosition[]
	onClose: () => void
}) => {
	const isSuperAdmin = useStaff().position === 'SUPER_ADMIN'
	const [form, setForm] = useState({
		name: staff?.name ?? '',
		email: staff?.email ?? '',
		phoneNumber: staff?.phoneNumber ?? '',
		position: staff?.position ?? positions[positions.length > 3 ? 2 : 0],
		canAddStaff: staff?.canAddStaff ?? false
	})
	const set = (values: Partial<typeof form>) => setForm(previous => ({ ...previous, ...values }))
	const save = useAction(
		() => {
			const { email, canAddStaff, ...rest } = form
			const body = {
				...rest,
				name: form.name.trim(),
				phoneNumber: form.phoneNumber.replace(/[^\d+]/g, '') || null,
				...(isSuperAdmin && { canAddStaff: form.position === 'ADMIN' && canAddStaff })
			}
			return staff
				? patch(`/staff/${staff.id}`, body)
				: post('/staff', { ...body, email: email.trim() })
		},
		staff ? 'Сохранено' : 'Сотрудник добавлен, приглашение отправлено на почту',
		onClose
	)
	return (
		<Dialog
			title={staff ? 'Изменить карточку' : 'Новый сотрудник'}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<Field label='Имя и фамилия'>
					{id => (
						<input
							id={id}
							required
							minLength={2}
							maxLength={100}
							autoComplete='off'
							value={form.name}
							onChange={({ target }) => set({ name: target.value })}
							className='input'
						/>
					)}
				</Field>
				{!staff && (
					<Field
						label='Почта'
						hint='На неё приходят коды для входа. Общую почту на несколько человек не указывайте.'
					>
						{id => (
							<input
								id={id}
								type='email'
								required
								autoComplete='off'
								value={form.email}
								onChange={({ target }) => set({ email: target.value })}
								className='input'
							/>
						)}
					</Field>
				)}
				<Field
					label='Телефон'
					hint='Необязательно.'
				>
					{id => (
						<input
							id={id}
							type='tel'
							autoComplete='off'
							placeholder='+998 90 123 45 67'
							value={form.phoneNumber}
							onChange={({ target }) => set({ phoneNumber: target.value })}
							className='input'
						/>
					)}
				</Field>
				<Field
					label='Роль'
					hint={`${POSITION_HINTS[form.position]}.`}
				>
					{id => (
						<select
							id={id}
							disabled={!!staff?.appUserId}
							value={form.position}
							onChange={({ target }) => set({ position: target.value as TPosition })}
							className='input'
						>
							{positions.map(position => (
								<option
									key={position}
									value={position}
								>
									{POSITIONS[position]}
								</option>
							))}
						</select>
					)}
				</Field>
				{isSuperAdmin && form.position === 'ADMIN' && (
					<Check
						value={form.canAddStaff}
						onChange={canAddStaff => set({ canAddStaff })}
					>
						Может добавлять сотрудников
					</Check>
				)}
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						isBusy={save.isPending}
					>
						{staff ? 'Сохранить' : 'Добавить'}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
