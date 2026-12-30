import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, put } from '../api'
import { useAction } from '../hooks'
import type { TTeamSettings } from '../types'
import { Button, Dialog, Field, Notice, Skeleton } from '../ui'

const FIELDS: [keyof TTeamSettings, string][] = [
	['trainerCheck', 'Проверка тренера, часов'],
	['complaint', 'Разбор жалобы, часов'],
	['support', 'Ответ на обращение, часов'],
	['payment', 'Ответ на вопрос об оплате, часов'],
	['workFrom', 'Рабочий день начинается, час'],
	['workTo', 'Рабочий день заканчивается, час']
]

/** Сроки меняются здесь, без выпуска новой версии приложения */
export const DeadlinesDialog = ({ onClose }: { onClose: () => void }) => {
	const { data, error } = useQuery({
		queryKey: ['/team-settings'],
		queryFn: () => get<TTeamSettings>('/team-settings')
	})
	return (
		<Dialog
			title='Сроки и рабочее время'
			onClose={onClose}
		>
			{error ? (
				<Notice>{error.message}</Notice>
			) : data ? (
				<Form
					settings={data}
					onClose={onClose}
				/>
			) : (
				<Skeleton />
			)}
		</Dialog>
	)
}

const Form = ({ settings, onClose }: { settings: TTeamSettings; onClose: () => void }) => {
	const [form, setForm] = useState(() =>
		Object.fromEntries(FIELDS.map(([key]) => [key, String(settings[key])]))
	)
	const save = useAction(
		() =>
			put(
				'/team-settings',
				Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)]))
			),
		'Сроки сохранены',
		onClose
	)
	return (
		<form
			className='grid gap-4'
			onSubmit={event => {
				event.preventDefault()
				save.mutate(undefined)
			}}
		>
			<p className='text-ink-soft'>
				Короткие сроки считаются только в рабочие часы, сутки и больше идут подряд. Вне рабочих
				часов автоматические уведомления не приходят. Новые сроки действуют для новых задач.
			</p>
			<div className='grid gap-4 sm:grid-cols-2'>
				{FIELDS.map(([key, label]) => (
					<Field
						key={key}
						label={label}
					>
						{id => (
							<input
								id={id}
								type='number'
								required
								min={key === 'workFrom' ? 0 : 1}
								max={key === 'workFrom' ? 23 : key === 'workTo' ? 24 : 240}
								value={form[key]}
								onChange={({ target }) => setForm(old => ({ ...old, [key]: target.value }))}
								className='input'
							/>
						)}
					</Field>
				))}
			</div>
			<div className='flex justify-end'>
				<Button
					type='submit'
					look='main'
					isBusy={save.isPending}
				>
					Сохранить
				</Button>
			</div>
		</form>
	)
}
