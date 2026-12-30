import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Circle } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { Bars } from '../Bars'
import { get, post, remove } from '../api'
import { LINK } from '../crm/shared'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { change, date, money, nameOf, number, plural, toInput } from '../texts'
import type { TMarathonCheck, TMarathonDesk, TMarathonFull } from '../types'
import {
	Button,
	ButtonFile,
	ButtonLink,
	Card,
	Dialog,
	Facts,
	Field,
	Notice,
	PageHead,
	ReasonDialog,
	Skeleton,
	Tabs
} from '../ui'

import { Members } from './Members'
import { Posts } from './Posts'
import { Teams } from './Teams'
import {
	Failed,
	GOALS,
	KINDS,
	LIST,
	PhaseBadge,
	cardUrl,
	datesText,
	imageUrl,
	membersText,
	useMarathon
} from './shared'

const TABS = { about: 'Обзор', members: 'Участники', teams: 'Команды', feed: 'Лента' }
type TTab = keyof typeof TABS
const CHECK_TEXTS: Record<TMarathonCheck, string> = {
	name: 'Название',
	about: 'Описание не короче 30 знаков',
	dates: 'Старт в будущем, запись заканчивается не позже него',
	packages: 'Хотя бы один пакет для участников, у каждого есть название',
	places: 'Число мест в каждом пакете, всего не больше 50',
	prices: 'Цены в пределах, которые заданы в правилах оплаты',
	tasks: 'Задания по дням',
	programs: 'Своя программа или план питания у каждого потока'
}
const SOURCES: Record<string, string> = {
	CATALOG: 'Каталог',
	LINK: 'Ссылка на марафон',
	BANNER: 'Главный экран',
	INSTAGRAM: 'Instagram',
	TELEGRAM: 'Telegram',
	FRIEND: 'Позвал друг',
	ADDED: 'Добавил сотрудник'
}

export const MarathonCard = () => {
	const { tab } = useParams()
	const navigate = useNavigate()
	const { data, error } = useMarathon()
	if (error) return <Failed text={error.message} />
	if (!data) return <Skeleton />
	const isDraft = data.phase === 'DRAFT' || data.phase === 'WAITING'
	const tabs = (Object.keys(TABS) as TTab[]).filter(key => key !== 'teams' || data.teamSize > 0)
	const chosen = tabs.includes(tab as TTab) ? (tab as TTab) : 'about'
	return (
		<>
			<PageHead
				title={
					<span className='flex flex-wrap items-center gap-3'>
						{nameOf(data.name)}
						<PhaseBadge phase={data.phase} />
					</span>
				}
				hint={datesText(data)}
				back={LIST}
			/>
			{!isDraft && (
				<div className='mb-4'>
					<Tabs
						label='Разделы марафона'
						value={chosen}
						onChange={value =>
							navigate(`/marathons/${data.id}${value === 'about' ? '' : `/${value}`}`)
						}
						items={tabs.map(value => ({ value, text: TABS[value] }))}
					/>
				</div>
			)}
			{isDraft || chosen === 'about' ? (
				<About marathon={data} />
			) : chosen === 'members' ? (
				<Members marathon={data} />
			) : chosen === 'teams' ? (
				<Teams marathon={data} />
			) : (
				<Posts marathon={data} />
			)}
		</>
	)
}

const About = ({ marathon }: { marathon: TMarathonFull }) => {
	const { phase, packages, streams, tasks, owner } = marathon
	const { rights } = useStaff()
	const isDraft = phase === 'DRAFT' || phase === 'WAITING'
	const image = imageUrl(marathon.image)
	return (
		<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]'>
			<div className='grid min-w-0 gap-4'>
				{isDraft ? <Checks marathon={marathon} /> : <Desk marathon={marathon} />}
				<Card title='О марафоне'>
					{image && (
						<img
							src={image}
							alt='Обложка'
							className='mb-4 max-h-72 w-full rounded-xl bg-ground object-cover'
						/>
					)}
					<p className='whitespace-pre-line break-words'>
						{marathon.about.ru || marathon.about.uz || marathon.about.en || 'Описания пока нет.'}
					</p>
				</Card>
				<Card title='Пакеты участия'>
					<ul className='divide-y divide-line'>
						{packages.map(item => (
							<li
								key={item.id}
								className='flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0'
							>
								<div className='min-w-0'>
									<p className='font-semibold'>{nameOf(item.name)}</p>
									<p className='text-sm text-ink-soft'>
										{[
											item.isViewer
												? 'только смотрит'
												: item.hasCoach && 'отчёты проверяет организатор',
											item.about?.ru || item.about?.uz || item.about?.en
										]
											.filter(Boolean)
											.join(' · ')}
									</p>
								</div>
								<p className='shrink-0 text-right'>
									<b>{item.price ? money(item.price) : 'бесплатно'}</b>
									<span className='block text-sm text-ink-soft'>занято: {membersText(item)}</span>
								</p>
							</li>
						))}
					</ul>
				</Card>
			</div>
			<div className='grid gap-4'>
				<Actions marathon={marathon} />
				<QrCard marathon={marathon} />
				<Intensive marathon={marathon} />
				<Card title='Условия'>
					<Facts
						items={[
							['Формат', KINDS[marathon.kind]],
							[
								'Организатор',
								!owner ? (
									'FIT.ME'
								) : rights.trainers === 'none' ? (
									owner.name
								) : (
									<Link
										key='owner'
										to={`/trainers/${owner.id}`}
										className={LINK}
									>
										{owner.name}
									</Link>
								)
							],
							...(owner
								? ([
										[
											'Доля организатора',
											marathon.ownerShare === null ? 'по его тарифу' : `${marathon.ownerShare}%`
										]
									] as [string, string][])
								: []),
							['Запись до', date(marathon.joinUntil)],
							['Как записаться', marathon.isByRequest ? 'по заявке' : 'сразу'],
							[
								'Ранняя скидка',
								marathon.earlyPercent
									? `${marathon.earlyPercent}% до ${date(marathon.earlyUntil)}`
									: 'нет'
							],
							['Скидка с Premium', marathon.premiumPercent ? `${marathon.premiumPercent}%` : 'нет'],
							...streams.map(
								({ goal, workoutPlan, nutritionPlan }) =>
									[
										streams.length > 1 ? `Поток: ${GOALS[goal]}` : 'Программа',
										[
											workoutPlan && nameOf(workoutPlan.title),
											nutritionPlan && nameOf(nutritionPlan.name)
										]
											.filter(Boolean)
											.join(', ') || 'без программы'
									] as [string, string]
							),
							[
								'Заданий',
								`${number(tasks.length)} в ${number(new Set(tasks.map(({ day }) => day)).size)} дн.`
							],
							['Проверка', marathon.isAutoCheck ? 'автоматическая' : 'организатор'],
							['Можно пропустить', `${marathon.allowedMisses} дн.`],
							['Команды', marathon.teamSize ? `по ${marathon.teamSize} человек` : 'нет'],
							[
								'Подарок финишёрам',
								marathon.rewardDays ? `${marathon.rewardDays} дн. Premium` : 'только значок'
							],
							['Premium участникам', marathon.givesPremium ? 'открыт до финала' : 'нет'],
							['В каталоге', marathon.isListed ? 'да' : 'только по ссылке']
						]}
					/>
				</Card>
				{marathon.promo.length > 0 && (
					<Card title='Промокоды организатора'>
						<Facts
							items={marathon.promo.map(({ code, percent, used, limit }) => [
								code,
								`−${percent}%, использован ${number(used)}${limit ? ` из ${number(limit)}` : ''}`
							])}
						/>
					</Card>
				)}
			</div>
		</div>
	)
}

const Checks = ({ marathon }: { marathon: TMarathonFull }) => (
	<Card title='Готовность к набору'>
		{marathon.reason && marathon.phase === 'DRAFT' && (
			<div className='mb-4'>
				<Notice>Возвращён организатору: {marathon.reason}</Notice>
			</div>
		)}
		<ul className='grid gap-2'>
			{marathon.checks.map(({ key, isDone }) => (
				<li
					key={key}
					className='flex items-start gap-2.5'
				>
					{isDone ? (
						<CheckCircle2
							size={20}
							className='mt-0.5 shrink-0 text-[#0B6B33]'
							aria-label='Готово'
						/>
					) : (
						<Circle
							size={20}
							className='mt-0.5 shrink-0 text-accent'
							aria-label='Не готово'
						/>
					)}
					<span className={isDone ? 'text-ink-soft' : 'font-semibold'}>{CHECK_TEXTS[key]}</span>
				</li>
			))}
		</ul>
	</Card>
)

const Desk = ({ marathon }: { marathon: TMarathonFull }) => {
	const { data, error } = useQuery({
		queryKey: ['/marathons', marathon.id, 'desk'],
		queryFn: () => get<TMarathonDesk>(`/marathons/${marathon.id}/desk`)
	})
	const canEdit = useCanEdit('marathons')
	if (error) return <Notice>{error.message}</Notice>
	if (!data) return <Skeleton />
	const isRunning = data.phase === 'RUNNING'
	const people = (count: number) =>
		`${number(count)} ${plural(count, 'человек', 'человека', 'человек')}`
	return (
		<>
			<Card title='Что происходит'>
				<Facts
					items={[
						['Участники', people(data.members)],
						...(data.viewers ? ([['Болельщики', people(data.viewers)]] as [string, string][]) : []),
						...(data.requests
							? ([['Ждут ответа на заявку', people(data.requests)]] as [string, string][])
							: []),
						...(isRunning
							? ([
									['День', `${data.day} из ${data.days}`],
									['Сегодня прислали отчёт', people(data.sentToday)],
									['Сегодня ещё нет отчёта', people(data.missedToday)],
									['Отчётов ждёт проверки', number(data.waiting)]
								] as [string, string][])
							: []),
						...(data.phase === 'FINISHED'
							? ([
									[
										'Дошли до конца',
										`${people(data.finishers)}${data.members ? `, ${Math.round((data.finishers / data.members) * 100)}%` : ''}`
									],
									[
										'Вес финишёров в среднем',
										data.averageWeight === null
											? 'нет замеров'
											: data.averageWeight
												? change(data.averageWeight, 'кг')
												: 'без изменений'
									]
								] as [string, string][])
							: []),
						[
							'Открыли ссылку',
							`${number(data.visits)} ${plural(data.visits, 'раз', 'раза', 'раз')}`
						],
						['Оплат', number(data.paid)],
						['Собрано', money(data.income)],
						...(marathon.owner
							? ([['Доля организатора', money(data.share)]] as [string, string][])
							: [])
					]}
				/>
				{canEdit && marathon.phase === 'RUNNING' && (
					<div className='mt-4'>
						<ButtonLink to={`/marathons/doubts?marathon=${marathon.id}`}>Спорные отчёты</ButtonLink>
					</div>
				)}
			</Card>
			{data.active.length > 0 && data.members > 0 && (
				<Card title='Сколько человек выполняли задания'>
					<div className='max-h-96 overflow-y-auto pr-1'>
						<Bars
							max={data.members}
							items={data.active.map(({ day, active }) => ({
								name: `День ${day}`,
								value: active,
								text: number(active),
								hint: `${Math.round((active / data.members) * 100)}%`
							}))}
						/>
					</div>
				</Card>
			)}
			{data.sources.length > 0 && (
				<Card title='Откуда пришли'>
					<Bars
						max={Math.max(...data.sources.map(({ count }) => count))}
						items={data.sources.map(({ source, count }) => ({
							name: SOURCES[source] ?? source,
							value: count,
							text: number(count)
						}))}
					/>
				</Card>
			)}
		</>
	)
}

const Actions = ({ marathon }: { marathon: TMarathonFull }) => {
	const { id, phase, code, checks, owner, kind } = marathon
	const { position } = useStaff()
	const canEdit = useCanEdit('marathons')
	const navigate = useNavigate()
	const [open, setOpen] = useState<'reject' | 'cancel' | 'remove' | 'repeat' | 'launch' | null>(
		null
	)
	const close = () => setOpen(null)
	const decide = useAction(
		(reason?: string) => post(`/marathons/${id}/decision`, { isApproved: !reason, reason }),
		'Решение сохранено',
		close
	)
	const cancel = useAction(
		(reason: string) => post(`/marathons/${id}/cancel`, { reason }),
		'Марафон отменён',
		close
	)
	const erase = useAction(
		() => remove(`/marathons/${id}`),
		'Черновик удалён',
		() => navigate('/marathons?filter=DRAFT', { replace: true })
	)
	const isDraft = phase === 'DRAFT' || phase === 'WAITING'
	const isLive = ['JOINING', 'SOON', 'RUNNING'].includes(phase)
	const isReady = checks.every(({ isDone }) => isDone)
	const link = `https://fitme.uz/m/${code}`
	if (!canEdit && isDraft) return null
	return (
		<Card title={phase === 'WAITING' ? 'Решение' : 'Действия'}>
			<div className='grid gap-2'>
				{canEdit && isDraft && (
					<>
						<Button
							look='main'
							disabled={!isReady}
							onClick={() => setOpen('launch')}
						>
							{phase === 'WAITING' ? 'Одобрить и открыть набор' : 'Открыть набор'}
						</Button>
						{phase === 'WAITING' && (
							<Button
								look='danger'
								onClick={() => setOpen('reject')}
							>
								Вернуть организатору
							</Button>
						)}
					</>
				)}
				{canEdit && (isDraft || isLive) && (
					<>
						<ButtonLink to={`/marathons/${id}/edit`}>Условия и описание</ButtonLink>
						<ButtonLink to={`/marathons/${id}/tasks`}>Задания по дням</ButtonLink>
					</>
				)}
				{!isDraft && phase !== 'CANCELED' && (
					<Button
						onClick={() =>
							navigator.clipboard
								.writeText(link)
								.then(() => toast.success('Ссылка скопирована'))
								.catch(() => toast.error(`Не удалось скопировать. Ссылка: ${link}`))
						}
					>
						Скопировать ссылку
					</Button>
				)}
				{canEdit && !isDraft && <Button onClick={() => setOpen('repeat')}>Провести ещё раз</Button>}
				{canEdit && phase === 'DRAFT' && (
					<Button
						look='danger'
						onClick={() => setOpen('remove')}
					>
						Удалить черновик
					</Button>
				)}
				{canEdit && isLive && position !== 'MODERATOR' && (
					<Button
						look='danger'
						onClick={() => setOpen('cancel')}
					>
						Отменить марафон
					</Button>
				)}
			</div>
			{open === 'launch' && (
				<Dialog
					title='Открыть набор?'
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>
						После этого цены, даты, потоки и команды изменить будет нельзя.{' '}
						{marathon.isListed
							? 'Марафон появится в каталоге, и те, кто ждёт новых марафонов, получат уведомление.'
							: 'Записаться смогут только по ссылке.'}
						{owner && kind === 'PRO' ? ' Тренер узнает, что марафон одобрен.' : ''}
					</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={close}>Отмена</Button>
						<Button
							look='main'
							isBusy={decide.isPending}
							onClick={() => decide.mutate(undefined)}
						>
							Открыть набор
						</Button>
					</div>
				</Dialog>
			)}
			{open === 'reject' && (
				<ReasonDialog
					title='Вернуть марафон организатору?'
					text='Он увидит причину, исправит марафон и отправит его снова.'
					button='Вернуть'
					isDanger
					isBusy={decide.isPending}
					onSubmit={reason => decide.mutate(reason)}
					onClose={close}
				/>
			)}
			{open === 'cancel' && (
				<ReasonDialog
					title='Отменить марафон?'
					text='Вернуть его будет нельзя. Участники получат уведомление, деньги за оплату картой вернутся сами. За покупки на iPhone деньги возвращает только Apple по запросу человека.'
					button='Отменить марафон'
					isDanger
					isBusy={cancel.isPending}
					onSubmit={reason => cancel.mutate(reason)}
					onClose={close}
				/>
			)}
			{open === 'remove' && (
				<Dialog
					title='Удалить черновик?'
					onClose={close}
				>
					<p className='mb-4 text-ink-soft'>Условия и задания пропадут, вернуть их будет нельзя.</p>
					<div className='flex justify-end gap-2'>
						<Button onClick={close}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => erase.mutate(undefined)}
						>
							Удалить
						</Button>
					</div>
				</Dialog>
			)}
			{open === 'repeat' && (
				<Repeat
					id={id}
					onClose={close}
				/>
			)}
		</Card>
	)
}

const LANGUAGES = { ru: 'На русском', uz: 'На узбекском', en: 'На английском' }

/** Готовая картинка с названием, датой старта и кодом, который открывает страницу марафона */
const QrCard = ({ marathon: { code, phase } }: { marathon: TMarathonFull }) => {
	const [language, setLanguage] = useState('ru')
	if (!['JOINING', 'SOON', 'RUNNING'].includes(phase)) return null
	return (
		<Card title='Карточка с QR-кодом'>
			<Field label='Язык карточки'>
				{fieldId => (
					<select
						id={fieldId}
						className='input'
						value={language}
						onChange={event => setLanguage(event.target.value)}
					>
						{Object.entries(LANGUAGES).map(([value, text]) => (
							<option
								key={value}
								value={value}
							>
								{text}
							</option>
						))}
					</select>
				)}
			</Field>
			<div className='mt-4 grid gap-2'>
				<ButtonFile href={cardUrl(code, 'story', language)}>Скачать для сторис</ButtonFile>
				<ButtonFile href={cardUrl(code, 'print', language)}>Скачать для печати</ButtonFile>
			</div>
		</Card>
	)
}

const PERCENTS = [0, 10, 20, 30]

/** Бесплатный интенсив: собрать его или посмотреть, скольких он привёл в платный марафон */
const Intensive = ({ marathon }: { marathon: TMarathonFull }) => {
	const { id, next, nextPercent, intensive } = marathon
	const canEdit = useCanEdit('marathons')
	const navigate = useNavigate()
	const [percent, setPercent] = useState(10)
	const create = useAction(
		() => post<{ id: string }>(`/marathons/${id}/intensive`, { percent }),
		'Черновик интенсива готов',
		draft => navigate(`/marathons/${draft.id}`)
	)
	if (next)
		return (
			<Card title='Бесплатный интенсив'>
				<p className='text-ink-soft'>
					После финала участники получат приглашение в марафон{' '}
					<Link
						className={LINK}
						to={`/marathons/${next.id}`}
					>
						{nameOf(next.name)}
					</Link>
					{nextPercent > 0 && ` со скидкой ${nextPercent}%`}.
				</p>
			</Card>
		)
	if (!intensive || (!intensive.item && !canEdit)) return null
	const { item } = intensive
	return (
		<Card title='Бесплатный интенсив'>
			{item ? (
				<>
					<Facts
						items={[
							['Состояние', <PhaseBadge phase={item.phase} />],
							['Старт', date(item.startsAt)],
							['Скидка участникам', item.percent ? `${item.percent}%` : 'Нет'],
							['Открыли страницу', number(item.visits)],
							['Пришли в интенсив', number(item.members)],
							['Записались в этот марафон', number(item.joined)]
						]}
					/>
					<div className='mt-4'>
						<ButtonLink to={`/marathons/${item.id}`}>Открыть интенсив</ButtonLink>
					</div>
				</>
			) : (
				<>
					<p className='mb-4 text-ink-soft'>
						Три дня заданий из этого марафона, без оплаты и без его программ. Когда интенсив
						закончится, участники получат приглашение в марафон.
					</p>
					<Field label='Скидка участникам на марафон'>
						{fieldId => (
							<select
								id={fieldId}
								className='input'
								value={percent}
								onChange={event => setPercent(Number(event.target.value))}
							>
								{PERCENTS.map(value => (
									<option
										key={value}
										value={value}
									>
										{value ? `${value}%` : 'Без скидки'}
									</option>
								))}
							</select>
						)}
					</Field>
					<div className='mt-4'>
						<Button
							isBusy={create.isPending}
							onClick={() => create.mutate(undefined)}
						>
							Собрать интенсив
						</Button>
					</div>
				</>
			)}
		</Card>
	)
}

const Repeat = ({ id, onClose }: { id: string; onClose: () => void }) => {
	const [startsAt, setStartsAt] = useState('')
	const navigate = useNavigate()
	const tomorrow = toInput(new Date(Date.now() + 86_400_000)).slice(0, 10)
	const repeat = useAction(
		() => post<{ id: string }>(`/marathons/${id}/repeat`, { startsAt }),
		'Готов новый черновик',
		copy => {
			onClose()
			navigate(`/marathons/${copy.id}`)
		}
	)
	return (
		<Dialog
			title='Провести ещё раз'
			onClose={onClose}
		>
			<form
				className='grid gap-4'
				onSubmit={event => {
					event.preventDefault()
					if (!repeat.isPending) repeat.mutate(undefined)
				}}
			>
				<p className='text-ink-soft'>
					Получится черновик с теми же пакетами, потоками и заданиями. Участники и лента не
					переносятся.
				</p>
				<Field label='Когда старт'>
					{fieldId => (
						<input
							id={fieldId}
							type='date'
							required
							min={tomorrow}
							value={startsAt}
							onChange={({ target }) => setStartsAt(target.value)}
							className='input'
						/>
					)}
				</Field>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!startsAt}
						isBusy={repeat.isPending}
					>
						Создать черновик
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
