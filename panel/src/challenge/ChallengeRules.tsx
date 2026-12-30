import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, put } from '../api'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { NumberField } from '../money/Tariffs'
import { useCanEdit } from '../session'
import type { TChallengeSettings } from '../types'
import { Button, Card, Notice, Skeleton } from '../ui'

type TKey = {
	[K in keyof TChallengeSettings]: TChallengeSettings[K] extends number ? K : never
}[keyof TChallengeSettings]
type TField = { key: TKey; label: string; hint: string; min: number; max: number }

const WEEK: TField[] = [
	{
		key: 'foodDays',
		label: 'Питание в норме, дней из 7',
		hint: 'Калории дня близки к норме человека. От 1 до 7.',
		min: 1,
		max: 7
	},
	{
		key: 'foodPercent',
		label: 'Отклонение от нормы калорий, %',
		hint: 'Насколько можно съесть больше или меньше нормы. От 5 до 30.',
		min: 5,
		max: 30
	},
	{
		key: 'workouts',
		label: 'Тренировок в неделю',
		hint: 'Считаются дни с отмеченными подходами. От 1 до 7.',
		min: 1,
		max: 7
	},
	{
		key: 'weighIns',
		label: 'Взвешиваний в неделю',
		hint: 'Ноль: взвешиваться не нужно.',
		min: 0,
		max: 7
	},
	{
		key: 'waterDays',
		label: 'Норма воды, дней из 7',
		hint: 'Ноль: воду не считать.',
		min: 0,
		max: 7
	}
]
const WHOLE: TField[] = [
	{ key: 'weeks', label: 'Сколько недель', hint: 'От 1 до 12.', min: 1, max: 12 },
	{
		key: 'pauseDays',
		label: 'Пауза, дней',
		hint: 'Человек берёт её один раз за челлендж: болезнь или поездка. Ноль: паузы нет.',
		min: 0,
		max: 14
	},
	{
		key: 'maxRewards',
		label: 'Наград за одну оплату, не больше',
		hint: 'Сколько раз подряд можно продлить Premium, не платя снова. От 1 до 12.',
		min: 1,
		max: 12
	}
]

export const ChallengeRules = () => {
	const { data, error } = useQuery({
		queryKey: ['/challenges/settings'],
		queryFn: () => get<TChallengeSettings>('/challenges/settings')
	})
	if (error) return <Notice>{error.message}</Notice>
	return data ? <Form settings={data} /> : <Skeleton />
}

const Form = ({ settings }: { settings: TChallengeSettings }) => {
	const canEdit = useCanEdit('tariffs')
	const [form, setForm] = useState(() =>
		Object.fromEntries([...WEEK, ...WHOLE].map(({ key }) => [key, String(settings[key])]))
	)
	const [flags, setFlags] = useState({
		isOn: settings.isOn,
		closesCard: settings.closesCard,
		closesApple: settings.closesApple
	})
	const save = useAction(
		() =>
			put('/challenges/settings', {
				...flags,
				...Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)]))
			}),
		'Условия сохранены'
	)
	const isWrong = [...WEEK, ...WHOLE].some(
		({ key, min, max }) => form[key] === '' || Number(form[key]) < min || Number(form[key]) > max
	)
	const fields = (list: TField[]) => (
		<div className='grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3'>
			{list.map(({ key, label, hint }) => (
				<NumberField
					key={key}
					label={label}
					hint={hint}
					value={form[key]}
					isRequired
					onChange={value => setForm(old => ({ ...old, [key]: value }))}
				/>
			))}
		</div>
	)
	return (
		<form
			onSubmit={event => {
				event.preventDefault()
				if (!isWrong) save.mutate(undefined)
			}}
		>
			<fieldset
				disabled={!canEdit}
				className='grid gap-4'
			>
				{!canEdit && <Notice>Условия меняют супер-админ и администратор.</Notice>}
				<Notice>
					Новые условия действуют для челленджей, которые начнутся после сохранения. Кто уже
					участвует, заканчивает по прежним.
				</Notice>
				<Card title='Что нужно сделать за неделю'>{fields(WEEK)}</Card>
				<Card title='Весь челлендж'>
					{fields(WHOLE)}
					<p className='mt-4 text-sm text-ink-soft'>
						Сколько дней Premium получает победитель, задаётся в составе каждого тарифа: «Оплата» →
						«Тарифы».
					</p>
				</Card>
				<Card title='Если неделя не выполнена'>
					<Check
						value={flags.closesCard}
						onChange={closesCard => setFlags(old => ({ ...old, closesCard }))}
					>
						Сразу закрывать Premium, оплаченный картой, и подаренные дни.
					</Check>
					<Check
						value={flags.closesApple}
						onChange={closesApple => setFlags(old => ({ ...old, closesApple }))}
					>
						Сразу закрывать Premium, оплаченный через App Store.
					</Check>
					<p className='mt-2 text-sm text-ink-soft'>
						Человек соглашается на это перед началом. Правила Apple запрещают закрывать оплаченную
						подписку за невыполненные задания: если App Store отклонит приложение, снимите вторую
						отметку.
					</p>
				</Card>
				<Card>
					<Check
						value={flags.isOn}
						onChange={isOn => setFlags(old => ({ ...old, isOn }))}
					>
						Челлендж включён. Если снять отметку, начать новый нельзя, а начатые идут до конца.
					</Check>
				</Card>
				{canEdit && (
					<div>
						<Button
							type='submit'
							look='main'
							disabled={isWrong}
							isBusy={save.isPending}
						>
							Сохранить условия
						</Button>
					</div>
				)}
			</fieldset>
		</form>
	)
}
