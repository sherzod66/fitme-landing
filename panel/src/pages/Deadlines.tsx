import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, put } from '../api'
import { Check } from '../forms'
import { useAction } from '../hooks'
import type { TTeamSettings } from '../types'
import { Button, Dialog, Field, Notice, Skeleton } from '../ui'

type TKey = Exclude<keyof TTeamSettings, 'aiHelper'>
const FIELDS: [TKey, string][] = [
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
			title='Сроки, рабочее время и ИИ-помощник'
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
	const [aiHelper, setAiHelper] = useState(settings.aiHelper)
	const save = useAction(
		() =>
			put('/team-settings', {
				...Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)])),
				aiHelper
			}),
		'Настройки сохранены',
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
			<div>
				<Check
					value={aiHelper}
					onChange={setAiHelper}
				>
					ИИ-помощник отвечает в поддержке первым.
				</Check>
				<p className='mt-1 text-sm text-ink-soft'>
					Он отвечает только на простые вопросы о приложении и только по справке, которую мы ему
					дали. Вопросы об оплате, доступе, здоровье и всё, в чём он не уверен, сразу попадают к
					сотруднику. Человек может позвать сотрудника одной кнопкой. Каждый ответ помощника виден в
					переписке с отметкой. Для работы нужен ключ OpenAI на сервере: ответы оплачиваются по его
					тарифу.
				</p>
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
