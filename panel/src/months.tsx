const MONTHS: [string, string, string][] = [
	['январь', 'январе', 'января'],
	['февраль', 'феврале', 'февраля'],
	['март', 'марте', 'марта'],
	['апрель', 'апреле', 'апреля'],
	['май', 'мае', 'мая'],
	['июнь', 'июне', 'июня'],
	['июль', 'июле', 'июля'],
	['август', 'августе', 'августа'],
	['сентябрь', 'сентябре', 'сентября'],
	['октябрь', 'октябре', 'октября'],
	['ноябрь', 'ноябре', 'ноября'],
	['декабрь', 'декабре', 'декабря']
]
const partsOf = (month: string) => month.split('-').map(Number) as [number, number]
export const nameOfMonth = (month: string, form = 0) => MONTHS[partsOf(month)[1] - 1][form]
export const shift = (month: string, by: number) => {
	const [year, index] = partsOf(month)
	return new Date(Date.UTC(year, index - 1 + by)).toISOString().slice(0, 7)
}
const monthsFrom = (first: string, last: string) => {
	const list = []
	for (let month = last; month >= first && list.length < 36; month = shift(month, -1))
		list.push(month)
	return list
}

/** Месяц отчёта: от первого, за который есть данные, до нынешнего */
export const MonthSelect = ({
	value,
	first,
	onChange
}: {
	value: string
	first: string
	onChange: (month: string) => void
}) => {
	const current = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 7)
	return (
		<select
			aria-label='Месяц'
			value={value}
			onChange={({ target }) => onChange(target.value)}
			className='input w-auto'
		>
			{monthsFrom(first, current).map(month => (
				<option
					key={month}
					value={month}
				>
					{nameOfMonth(month)} {partsOf(month)[0]}
				</option>
			))}
		</select>
	)
}
