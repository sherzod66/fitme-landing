import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { get, post, put, remove } from '../api'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { money, number } from '../texts'
import type { TAdPartner } from '../types'
import { Button, Dialog, Field, Table } from '../ui'

const FIELDS = [
	{ key: 'name', label: 'Название', hint: 'Его увидят в приложении рядом с рекламой.', max: 100 },
	{ key: 'contact', label: 'С кем общаемся', hint: 'Имя и должность.', max: 100 },
	{ key: 'phone', label: 'Телефон', hint: '', max: 50 },
	{ key: 'contract', label: 'Договор', hint: 'Номер и дата.', max: 200 }
] as const

export const Partners = () => {
	const canEdit = useCanEdit('ads')
	const [open, setOpen] = useState<TAdPartner | 'new' | null>(null)
	const { data, error } = useQuery({
		queryKey: ['/ad-partners'],
		queryFn: () => get<TAdPartner[]>('/ad-partners')
	})
	return (
		<div className='grid gap-4'>
			{canEdit && (
				<div className='flex justify-end'>
					<Button
						look='main'
						onClick={() => setOpen('new')}
					>
						<Plus size={18} />
						Новый партнёр
					</Button>
				</div>
			)}
			<Table
				rows={data}
				error={error}
				empty='Партнёров пока нет.'
				columns={[
					{
						title: 'Партнёр',
						cell: ({ name, contract }) => (
							<>
								<b className='block break-words'>{name}</b>
								<span className='text-sm text-ink-soft'>{contract || 'Договор не указан'}</span>
							</>
						)
					},
					{
						title: 'Контакт',
						cell: ({ contact, phone }) => [contact, phone].filter(Boolean).join(', ') || '—'
					},
					{
						title: 'Кампании',
						isRight: true,
						cell: ({ id, campaigns }) =>
							campaigns ? (
								<Link
									to={`/ads?partner=${id}`}
									className='font-semibold underline decoration-line underline-offset-4'
								>
									{number(campaigns)}
								</Link>
							) : (
								'0'
							)
					},
					{ title: 'Оплатил', isRight: true, cell: ({ paid }) => money(paid) },
					{ title: 'Ждём оплату', isRight: true, cell: ({ waiting }) => money(waiting) },
					...(canEdit
						? [
								{
									title: 'Действия',
									isRight: true,
									cell: (partner: TAdPartner) => (
										<Button
											aria-label={`Изменить: ${partner.name}`}
											onClick={() => setOpen(partner)}
										>
											Изменить
										</Button>
									)
								}
							]
						: [])
				]}
			/>
			{open && (
				<PartnerDialog
					partner={open === 'new' ? null : open}
					onClose={() => setOpen(null)}
				/>
			)}
		</div>
	)
}

const PartnerDialog = ({
	partner,
	onClose
}: {
	partner: TAdPartner | null
	onClose: () => void
}) => {
	const [form, setForm] = useState({
		name: partner?.name ?? '',
		contact: partner?.contact ?? '',
		phone: partner?.phone ?? '',
		contract: partner?.contract ?? '',
		note: partner?.note ?? ''
	})
	const save = useAction(
		() => (partner ? put(`/ad-partners/${partner.id}`, form) : post('/ad-partners', form)),
		'Партнёр сохранён',
		onClose
	)
	const erase = useAction(() => remove(`/ad-partners/${partner?.id}`), 'Партнёр удалён', onClose)
	return (
		<Dialog
			title={partner ? 'Партнёр' : 'Новый партнёр'}
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				{FIELDS.map(({ key, label, hint, max }) => (
					<Field
						key={key}
						label={label}
						hint={hint}
					>
						{id => (
							<input
								id={id}
								type={key === 'phone' ? 'tel' : 'text'}
								required={key === 'name'}
								minLength={key === 'name' ? 2 : undefined}
								maxLength={max}
								value={form[key]}
								onChange={({ target }) => setForm({ ...form, [key]: target.value })}
								className='input'
							/>
						)}
					</Field>
				))}
				<Field
					label='Заметка'
					hint='Видят только сотрудники.'
				>
					{id => (
						<textarea
							id={id}
							rows={3}
							maxLength={1000}
							value={form.note}
							onChange={({ target }) => setForm({ ...form, note: target.value })}
							className='input'
						/>
					)}
				</Field>
				<div className='flex flex-wrap justify-end gap-2'>
					{partner && !partner.campaigns && !partner.bonuses && (
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => erase.mutate(undefined)}
						>
							Удалить
						</Button>
					)}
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
