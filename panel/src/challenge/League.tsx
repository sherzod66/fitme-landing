import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, put } from '../api'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { NumberField } from '../money/Tariffs'
import { useCanEdit } from '../session'
import { date, number } from '../texts'
import { Button, Card, Facts, Notice, Skeleton } from '../ui'

type TLeague = {
	settings: { isOn: boolean; groupSize: number }
	week: string
	divisions: { division: number; members: number; active: number }[]
}

const NAMES = ['Бронза', 'Серебро', 'Золото', 'Платина', 'Алмаз']

export const League = () => {
	const { data, error } = useQuery({
		queryKey: ['/league'],
		queryFn: () => get<TLeague>('/league')
	})
	if (error) return <Notice>{error.message}</Notice>
	return data ? <Form league={data} /> : <Skeleton />
}

const Form = ({ league }: { league: TLeague }) => {
	const canEdit = useCanEdit('tariffs')
	const [isOn, setIsOn] = useState(league.settings.isOn)
	const [size, setSize] = useState(String(league.settings.groupSize))
	const save = useAction(
		() => put('/league', { isOn, groupSize: Number(size) }),
		'Настройки лиг сохранены'
	)
	const isWrong = size === '' || Number(size) < 5 || Number(size) > 100
	const all = league.divisions.reduce((sum, { members }) => sum + members, 0)
	return (
		<div className='grid gap-4'>
			<Notice>
				Лиги работают сами. Очки считаются по дневникам: тренировка 30, день с записанной едой 10,
				день с нормой воды 5, взвешивание раз в неделю 15. В понедельник утром система подводит
				итоги, переводит людей между лигами и сообщает каждому результат. Сотрудникам здесь делать
				ничего не нужно.
			</Notice>
			<Card title={`Участники: ${number(all)}`}>
				<Facts
					items={league.divisions.map(({ division, members, active }) => [
						NAMES[division - 1],
						`${number(members)}, на этой неделе в таблицах ${number(active)}`
					])}
				/>
				<p className='mt-4 text-sm text-ink-soft'>
					Неделя идёт с {date(league.week)}. В таблицу недели человек попадает, когда открывает
					раздел лиг.
				</p>
			</Card>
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
					{!canEdit && <Notice>Настройки меняют супер-админ и администратор.</Notice>}
					<Card title='Настройки'>
						<div className='grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3'>
							<NumberField
								label='Человек в одной таблице'
								hint='Соревнуются между собой те, кто попал в одну таблицу. От 5 до 100. Новое число действует со следующей недели.'
								value={size}
								isRequired
								onChange={setSize}
							/>
						</div>
						<div className='mt-4'>
							<Check
								value={isOn}
								onChange={setIsOn}
							>
								Лиги включены. Если снять отметку, раздел в приложении закроется для всех, а
								набранные лиги сохранятся.
							</Check>
						</div>
					</Card>
					{canEdit && (
						<div>
							<Button
								type='submit'
								look='main'
								disabled={isWrong}
								isBusy={save.isPending}
							>
								Сохранить настройки
							</Button>
						</div>
					)}
				</fieldset>
			</form>
		</div>
	)
}
