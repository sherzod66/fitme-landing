import { useQuery } from '@tanstack/react-query'
import { Download, Upload } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import toast from 'react-hot-toast'

import { get, post } from '../api'
import { readCsv, saveCsv } from '../csv'
import { Check } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { number, plural } from '../texts'
import type { TMissingText } from '../types'
import { Button, Card, Facts, Notice, Skeleton } from '../ui'

const KINDS: Record<TMissingText['kind'], string> = {
	EXERCISE: 'Упражнения',
	PRODUCT: 'Продукты',
	CATEGORY: 'Категории',
	GUIDE: 'Статьи',
	WORKOUT_PLAN: 'Программы FIT.ME',
	NUTRITION_PLAN: 'Планы питания FIT.ME',
	PRICE: 'Тарифы'
}
const HEAD = ['Где', 'Русский', 'Узбекский', 'Английский']
/** Сколько строк уходит одним запросом: и быстро, и без предела по размеру */
const PART = 100

type TItem = Pick<TMissingText, 'ru' | 'uz' | 'en'>

/** Столбцы ищем по заголовкам: их могли поменять местами */
const itemsOf = ([head = [], ...rows]: string[][]): TItem[] => {
	const [ru, uz, en] = HEAD.slice(1).map(name => head.indexOf(name))
	if (ru < 0 || (uz < 0 && en < 0))
		throw new Error(
			'В первой строке нужны заголовки «Русский», «Узбекский» и «Английский», как в скачанной таблице.'
		)
	return rows
		.map(row => ({ ru: row[ru] ?? '', uz: row[uz] ?? '', en: row[en] ?? '' }))
		.filter(item => (item.ru ? item.uz || item.en : item.uz && item.en))
}

const load = async ({ file, isReplacing }: { file: File; isReplacing: boolean }) => {
	const items = itemsOf(await readCsv(file))
	if (!items.length) throw new Error('В таблице нет ни одного перевода.')
	let count = 0
	for (let i = 0; i < items.length; i += PART)
		count += (
			await post<{ count: number }>('/translations', {
				items: items.slice(i, i + PART),
				isReplacing
			})
		).count
	return count
}

/** Перевод всех материалов FIT.ME одной таблицей */
export const Translation = () => {
	const canEdit = useCanEdit('programs')
	const input = useRef<HTMLInputElement>(null)
	const [isReplacing, setIsReplacing] = useState(false)
	const { data, error } = useQuery({
		queryKey: ['/translations'],
		queryFn: () => get<TMissingText[]>('/translations')
	})
	const upload = useAction(load, undefined, count =>
		count
			? toast.success(
					`Перевод сохранён в ${number(count)} ${plural(count, 'место', 'места', 'мест')}.`
				)
			: toast('Новых переводов нет: в этих текстах перевод уже есть или русский текст изменился.')
	)
	const choose = ({ target }: ChangeEvent<HTMLInputElement>) => {
		const file = target.files?.[0]
		// Тот же файл можно выбрать снова после исправления
		target.value = ''
		if (file) upload.mutate({ file, isReplacing })
	}
	const save = (name: string, rows: TMissingText[]) =>
		saveCsv(name, [HEAD, ...rows.map(({ kind, ru, uz, en }) => [KINDS[kind], ru, uz, en])])
	const all = useAction(
		() => get<TMissingText[]>('/translations', { all: 1 }),
		undefined,
		rows => save('FIT.ME все тексты', rows)
	)

	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const countOf = (kind: string, language: 'ru' | 'uz' | 'en') =>
		data.filter(item => item.kind === kind && !item[language]).length
	return (
		<div className='grid gap-4 lg:grid-cols-2'>
			<Card title='Чего не хватает'>
				{data.length ? (
					<Facts
						items={Object.entries(KINDS)
							.filter(([kind]) => data.some(item => item.kind === kind))
							.map(([kind, name]) => [
								name,
								[
									countOf(kind, 'en') && `без английского ${number(countOf(kind, 'en'))}`,
									countOf(kind, 'ru') && `без русского ${number(countOf(kind, 'ru'))}`,
									countOf(kind, 'uz') && `без узбекского ${number(countOf(kind, 'uz'))}`
								]
									.filter(Boolean)
									.join(', ')
							])}
					/>
				) : (
					<p>Все материалы FIT.ME переведены на три языка.</p>
				)}
			</Card>
			<Card title='Перевести таблицей'>
				<ol className='mb-4 grid list-decimal gap-2 pl-5'>
					<li>Скачайте таблицу: в ней все тексты, которым не хватает перевода.</li>
					<li>
						Впишите перевод в столбцы «Узбекский» и «Английский». Русский столбец не меняйте: по
						нему панель находит, куда вставить перевод.
					</li>
					<li>Сохраните таблицу в формате «CSV UTF-8» и загрузите сюда.</li>
				</ol>
				<p className='mb-4 text-ink-soft'>
					Если русского текста нет, панель находит место по узбекскому. Пустые клетки ничего не
					стирают. Пока перевода нет, люди видят русский текст.
				</p>
				{canEdit && (
					<div className='mb-4'>
						<Check
							value={isReplacing}
							onChange={setIsReplacing}
						>
							Заменить и готовые переводы текстами из таблицы
						</Check>
					</div>
				)}
				<div className='flex flex-wrap gap-3'>
					<Button
						disabled={!data.length}
						onClick={() => save('FIT.ME перевод', data)}
					>
						<Download size={18} />
						Скачать таблицу
					</Button>
					<Button
						isBusy={all.isPending}
						onClick={() => all.mutate(undefined)}
					>
						Скачать все тексты
					</Button>
					{canEdit && (
						<Button
							look='main'
							disabled={upload.isPending}
							onClick={() => input.current?.click()}
						>
							<Upload size={18} />
							{upload.isPending ? 'Загружаем…' : 'Загрузить перевод'}
						</Button>
					)}
					<input
						ref={input}
						type='file'
						accept='.csv,text/csv'
						aria-label='Таблица с переводом'
						className='hidden'
						onChange={choose}
					/>
				</div>
			</Card>
		</div>
	)
}
