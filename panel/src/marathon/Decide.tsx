import { useState } from 'react'

import { post } from '../api'
import { useAction } from '../hooks'
import { Button, ReasonDialog } from '../ui'

/** Засчитать отчёт или вернуть его участнику с объяснением */
export const Decide = ({ id }: { id: string }) => {
	const [isOpen, setIsOpen] = useState(false)
	const decide = useAction(
		(comment?: string) =>
			post(`/marathons/reports/${id}/decision`, { isAccepted: !comment, comment }),
		'Решение сохранено',
		() => setIsOpen(false)
	)
	return (
		<div className='mt-4 flex flex-wrap gap-2'>
			<Button
				look='main'
				isBusy={decide.isPending}
				onClick={() => decide.mutate(undefined)}
			>
				Засчитать
			</Button>
			<Button
				look='danger'
				onClick={() => setIsOpen(true)}
			>
				Вернуть
			</Button>
			{isOpen && (
				<ReasonDialog
					title='Вернуть отчёт?'
					text='Баллы за него снимутся. Участник увидит причину и в течение двух дней сможет прислать отчёт ещё раз.'
					button='Вернуть отчёт'
					isDanger
					isBusy={decide.isPending}
					onSubmit={reason => decide.mutate(reason)}
					onClose={() => setIsOpen(false)}
				/>
			)}
		</div>
	)
}
