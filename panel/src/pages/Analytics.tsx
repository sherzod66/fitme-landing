import { useNavigate, useParams } from 'react-router-dom'

import { useCanEdit } from '../session'
import { PageHead, Tabs } from '../ui'

import { Funnel } from './Funnel'
import { Results } from './Results'

export const Analytics = () => {
	const { kind } = useParams()
	const navigate = useNavigate()
	// Деньги целиком видят супер-админы и финансы, админу открыт только путь людей
	const canSeeMoney = useCanEdit('payments')
	const isFunnel = kind === 'funnel' || !canSeeMoney
	return (
		<>
			<PageHead
				title='Показатели'
				hint={
					isFunnel
						? 'Путь новых людей от установки до оплаты: видно, на каком шаге они уходят и какое окно приводит к оплате.'
						: 'Сколько FIT.ME заработал за месяц и как это выглядит рядом с прошлым.'
				}
			/>
			{canSeeMoney && (
				<div className='mb-4'>
					<Tabs
						label='Что показать'
						value={isFunnel ? 'funnel' : 'results'}
						onChange={value => navigate(`/analytics/${value}`)}
						items={[
							{ value: 'results', text: 'Итоги месяца' },
							{ value: 'funnel', text: 'Путь до оплаты' }
						]}
					/>
				</div>
			)}
			{isFunnel ? <Funnel /> : <Results />}
		</>
	)
}
