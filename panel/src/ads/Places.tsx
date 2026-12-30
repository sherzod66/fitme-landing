import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get, put } from '../api'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { NumberField } from '../money/Tariffs'
import { useCanEdit } from '../session'
import { days, number } from '../texts'
import type { TAdPlace, TAdPlaces } from '../types'
import { Button, Card, Facts, Notice, Skeleton } from '../ui'

import { PLACES, rateOf } from './shared'

export const Places = () => {
	const { data, error } = useQuery({
		queryKey: ['/ad-places'],
		queryFn: () => get<TAdPlaces>('/ad-places')
	})
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	return (
		<div className='grid gap-4 md:grid-cols-2'>
			{data.items.map(item => (
				<Place
					// После сохранения поля берут значения с сервера
					key={`${item.place}-${item.isOn}-${item.perDay}`}
					item={item}
					period={data.days}
				/>
			))}
		</div>
	)
}

const Place = ({ item, period }: { item: TAdPlace; period: number }) => {
	const canEdit = useCanEdit('ads')
	const [isOn, setIsOn] = useState(item.isOn)
	const [perDay, setPerDay] = useState(String(item.perDay))
	const save = useAction(
		() => put(`/ad-places/${item.place}`, { isOn, perDay: Number(perDay) }),
		'Сохранено'
	)
	const isChanged = isOn !== item.isOn || Number(perDay) !== item.perDay
	const isReady = Number(perDay) >= 1 && Number(perDay) <= 50
	return (
		<Card title={PLACES[item.place].name}>
			<p className='-mt-2 mb-4 text-ink-soft'>{PLACES[item.place].hint}</p>
			<Facts
				items={[
					['Кампаний идёт сейчас', number(item.running)],
					[`Показов за ${days(period)}`, number(item.shows)],
					['Из увидевших нажимают', rateOf(item)],
					...(canEdit
						? []
						: ([
								['Место', item.isOn ? 'включено' : 'выключено'],
								['Показов одному человеку в день', `до ${item.perDay}`]
							] as [string, string][]))
				]}
			/>
			{canEdit && (
				<form
					className='mt-4 grid gap-3 border-t border-line pt-4'
					onSubmit={event => {
						event.preventDefault()
						if (isReady) save.mutate(undefined)
					}}
				>
					<Check
						value={isOn}
						onChange={setIsOn}
					>
						Показывать здесь рекламу партнёров
					</Check>
					<NumberField
						label='Сколько раз в день показывать одному человеку'
						hint='От 1 до 50. Когда кампаний несколько, они сменяют друг друга.'
						value={perDay}
						onChange={setPerDay}
					/>
					<div className='flex justify-end'>
						<Button
							type='submit'
							look='main'
							disabled={!isChanged || !isReady}
							isBusy={save.isPending}
						>
							Сохранить
						</Button>
					</div>
				</form>
			)}
		</Card>
	)
}
