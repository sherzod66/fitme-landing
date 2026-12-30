import { useQuery } from '@tanstack/react-query'
import { Download, Upload } from 'lucide-react'
import { type ChangeEvent, useRef } from 'react'
import toast from 'react-hot-toast'

import { get, post } from '../api'
import { readCsv, saveCsv } from '../csv'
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
		.filter(item => item.ru && (item.uz || item.en))
}

const load = async (file: File) => {
	const items = itemsOf(await readCsv(file))
	if (!items.length) throw new Error('В таблице нет ни одного перевода.')
	let count = 0
	for (let i = 0; i < items.length; i += PART)
		count += (await post<{ count: number }>('/translations', { items: items.slice(i, i + PART) }))
			.count
	return count
}

/** Перевод всех материалов FIT.ME одной таблицей */
export const Translation = () => {
	const canEdit = useCanEdit('programs')
	const input = useRef<HTMLInputElement>(null)
	const { data, error } = useQuery({
		queryKey: ['/translations'],
		queryFn: () => get<TMissingText[]>('/translations')
	})
	const upload = useAction(load, undefined, count =>
		count
			? toast.success(
					`Перевод добавлен в ${number(count)} ${plural(count, 'место', 'места', 'мест')}.`
				)
			: toast('Новых переводов нет: в этих текстах перевод уже есть или русский текст изменился.')
	)
	const choose = ({ target }: ChangeEvent<HTMLInputElement>) => {
		const file = target.files?.[0]
		// Тот же файл можно выбрать снова после исправления
		target.value = ''
		if (file) upload.mutate(file)
	}

	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const countOf = (kind: string, language: 'uz' | 'en') =>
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
					Готовые переводы таблица не заменит. Чтобы исправить их, откройте сам материал. Пока
					перевода нет, люди видят русский текст.
				</p>
				<div className='flex flex-wrap gap-3'>
					<Button
						disabled={!data.length}
						onClick={() =>
							saveCsv('FIT.ME перевод', [
								HEAD,
								...data.map(({ kind, ru, uz, en }) => [KINDS[kind], ru, uz, en])
							])
						}
					>
						<Download size={18} />
						Скачать таблицу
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
