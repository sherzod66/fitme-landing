import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'

import { fileUrl, get, mediaUrl } from '../api'
import { change, date, days, money, number, plural, shortDate } from '../texts'
import type {
	TGoal,
	TMarathonCard,
	TMarathonFull,
	TMarathonKind,
	TPhase,
	TReport,
	TTaskOfDay
} from '../types'
import { Badge, Notice, PageHead } from '../ui'

export const KINDS: Record<TMarathonKind, string> = { PRO: 'Про', MASS: 'Массовый' }
export const GOALS: Record<TGoal, string> = {
	ANY: 'одна программа для всех',
	LOSS: 'похудение',
	GAIN: 'набор массы'
}
const PHASES: Record<TPhase, [string, 'green' | 'red' | 'yellow' | 'blue' | 'grey']> = {
	DRAFT: ['Черновик', 'grey'],
	WAITING: ['Ждёт проверки', 'yellow'],
	JOINING: ['Идёт набор', 'blue'],
	SOON: ['Скоро старт', 'blue'],
	RUNNING: ['Идёт', 'green'],
	FINISHED: ['Завершён', 'grey'],
	CANCELED: ['Отменён', 'red']
}
/** Что делает участник и как это засчитывается */
export const TASKS: Record<TTaskOfDay, { name: string; hint: string; target?: string }> = {
	CHECK: { name: 'Простое задание', hint: 'Участник сам отмечает, что выполнил его.' },
	WORKOUT: { name: 'Тренировка', hint: 'Засчитывается по дневнику тренировок.' },
	FOOD: {
		name: 'Калории в норме',
		hint: 'Засчитывается по дневнику питания: отличие от нормы не больше 10%.'
	},
	WATER: { name: 'Норма воды', hint: 'Засчитывается по дневнику воды.' },
	MEASURE: { name: 'Взвеситься', hint: 'Засчитывается, когда вес записан в замеры.' },
	FOOD_PHOTO: {
		name: 'Фото еды',
		hint: 'Участник снимает еду в приложении.',
		target: 'Сколько фото'
	},
	BODY_PHOTO: { name: 'Фото тела', hint: 'От одного до четырёх фото. Другим их не видно.' },
	VIDEO: { name: 'Видео упражнения', hint: 'Участник снимает одно видео в приложении.' },
	STEPS: { name: 'Шаги', hint: 'Участник вводит число шагов сам.', target: 'Сколько шагов' }
}
export const DOUBTS = {
	WEIGHT: 'вес за день изменился больше чем на 2 кг',
	PHOTO: 'такое фото уже присылали',
	STEPS: 'слишком много шагов',
	RANDOM: 'случайная проверка'
}

export const PhaseBadge = ({ phase }: { phase: TPhase }) => (
	<Badge tone={PHASES[phase][1]}>{PHASES[phase][0]}</Badge>
)

/** Обложку тренер загружает в закрытое хранилище, сотрудник в общие картинки */
export const imageUrl = (path: string | null) =>
	path?.startsWith('/media/') ? mediaUrl(path) : fileUrl(path)

/** Карточка с QR-кодом: браузер сохраняет её в загрузки */
export const cardUrl = (code: string, format: 'story' | 'print', language: string) =>
	mediaUrl(`/marathons/code/${code}/card.png?format=${format}&lang=${language}&save=1`)

export const membersText = ({ members, places }: Pick<TMarathonCard, 'members' | 'places'>) =>
	places === null ? number(members) : `${number(members)} из ${number(places)}`
export const priceText = ({ price, hasPrices }: Pick<TMarathonCard, 'price' | 'hasPrices'>) =>
	price ? `${hasPrices ? 'от ' : ''}${money(price)}` : hasPrices ? 'есть бесплатный' : 'бесплатно'
export const dayText = ({ phase, day, days: total, startsAt }: TMarathonCard) =>
	phase === 'RUNNING' ? `${day} из ${total}` : `старт ${shortDate(startsAt)}`
export const datesText = ({ startsAt, endsAt, days: total }: TMarathonCard) =>
	`${date(startsAt)} – ${date(endsAt)}, ${days(total)}`
export const points = (count: number) => `${count} ${plural(count, 'балл', 'балла', 'баллов')}`

export const LIST = { to: '/marathons', text: 'Марафоны' }

export const useMarathon = () => {
	const { id } = useParams()
	return useQuery({
		queryKey: ['/marathons', id],
		queryFn: () => get<TMarathonFull>(`/marathons/${id}`),
		enabled: !!id
	})
}

export const Failed = ({ title = 'Марафон', text }: { title?: string; text: string }) => (
	<>
		<PageHead
			title={title}
			back={LIST}
		/>
		<Notice>{text}</Notice>
	</>
)

/** Что прислал участник: фото, видео, число и слова */
export const ReportBody = ({
	report: { task, value, text, media },
	before
}: {
	report: Pick<TReport, 'task' | 'value' | 'text' | 'media'>
	/** Вес накануне */
	before?: number | null
}) => (
	<div className='grid gap-2'>
		{media.length > 0 && (
			<div className='flex flex-wrap gap-2'>
				{media.map(({ id, kind, path }) =>
					kind === 'PHOTO' ? (
						<a
							key={id}
							href={mediaUrl(path)}
							target='_blank'
							rel='noreferrer'
						>
							<img
								src={mediaUrl(path)}
								alt={TASKS[task.kind].name}
								loading='lazy'
								className='h-36 w-28 rounded-xl bg-ground object-cover'
							/>
						</a>
					) : (
						<video
							key={id}
							controls
							preload='metadata'
							src={mediaUrl(path)}
							className='h-56 max-w-full rounded-xl bg-ground'
						/>
					)
				)}
			</div>
		)}
		{value !== null && (
			<p className='font-semibold tabular-nums'>
				{task.kind === 'STEPS'
					? `${number(value)} ${plural(value, 'шаг', 'шага', 'шагов')}`
					: task.kind === 'MEASURE'
						? `${number(value)} кг`
						: task.kind === 'WATER'
							? `${number(value)} мл`
							: `${number(value)} ккал`}
				{before && (
					<span className='font-normal text-ink-soft'>
						{' '}
						накануне {number(before)} кг ({change(Math.round((value - before) * 10) / 10, 'кг')})
					</span>
				)}
			</p>
		)}
		{text && <p className='whitespace-pre-line break-words'>«{text}»</p>}
	</div>
)
