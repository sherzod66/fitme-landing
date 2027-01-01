import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { Figure } from '../Figure'
import { get, mediaUrl, post, put } from '../api'
import { Missing, PhotoField, TextField, fullText, isNamed } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { COOKING_WAYS, LEVEL_NAMES, nameOf, number, plural } from '../texts'
import type { TPlanCard, TPlanKind, TTechniqueDoc } from '../types'
import {
	Badge,
	Button,
	ButtonLink,
	Card,
	Dialog,
	Facts,
	Notice,
	PageHead,
	ReasonDialog,
	Skeleton
} from '../ui'

import { PlanAccess, PlanState, Waiting } from './Plans'

export const PlanCard = () => {
	const params = useParams()
	const id = params.id ?? ''
	const kind: TPlanKind = params.kind === 'nutrition' ? 'nutrition' : 'workout'
	const { rights } = useStaff()
	const { data: plan, error } = useQuery({
		queryKey: ['/plans', kind, id],
		queryFn: async () => {
			const data = await get<TPlanCard>(`/plans/${kind}/${id}`)
			return kind === 'nutrition' ? { ...data, isFree: !data.price } : data
		}
	})
	const back = {
		to: `/plans/${kind}`,
		text: kind === 'workout' ? 'Программы тренировок' : 'Планы питания'
	}
	if (error)
		return (
			<>
				<PageHead
					title='Программа'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!plan) return <Skeleton />
	const texts: [string, string][] = [
		['Описание', nameOf(plan.description)],
		...(plan.details ? ([['Подробности', nameOf(plan.details)]] as [string, string][]) : []),
		...(plan.rules ? ([['Правила', nameOf(plan.rules)]] as [string, string][]) : [])
	]
	return (
		<>
			<PageHead
				title={nameOf(plan.title)}
				back={back}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
				<div className='grid min-w-0 gap-4'>
					<Card title='Главное'>
						<Facts
							items={[
								[
									'Автор',
									plan.isFitMe ? (
										'FIT.ME'
									) : plan.author ? (
										rights.trainers === 'none' || plan.author.role !== 'TRAINER' ? (
											plan.author.name
										) : (
											<Link
												to={`/trainers/${plan.author.id}`}
												className='underline decoration-line underline-offset-4'
											>
												{plan.author.name}
											</Link>
										)
									) : (
										'аккаунт удалён'
									)
								],
								[
									'Доступ',
									<PlanAccess
										plan={plan}
										kind={kind}
									/>
								],
								['Состояние', <PlanState plan={plan} />],
								['Перевод названия', <Missing languages={plan.missing} />],
								...(plan.weeks
									? ([
											[
												'Длительность',
												`${plan.weeks} ${plural(plan.weeks, 'неделя', 'недели', 'недель')}`
											]
										] as [string, string][])
									: []),
								...(plan.level
									? ([['Уровень', LEVEL_NAMES[plan.level]]] as [string, string][])
									: []),
								...(plan.calories
									? ([['Калорийность', `${number(plan.calories)} ккал`]] as [string, string][])
									: []),
								['Добавили себе', number(plan.people)]
							]}
						/>
					</Card>
					{texts.map(([title, text]) => (
						<Card
							key={title}
							title={title}
						>
							<p className='whitespace-pre-line break-words'>
								{text === 'Без названия' ? 'Текста нет.' : text}
							</p>
						</Card>
					))}
					{kind === 'nutrition' && <Days plan={plan} />}
					{kind === 'workout' && <OwnExercises plan={plan} />}
					{kind === 'workout' && <Workouts plan={plan} />}
				</div>
				<div className='grid gap-4'>
					{!plan.isFitMe && plan.moderation !== 'NONE' && (
						<Decision
							plan={plan}
							kind={kind}
						/>
					)}
					<Actions
						plan={plan}
						kind={kind}
					/>
				</div>
			</div>
		</>
	)
}

const CHECKS: Record<TPlanCard['checks'][number]['key'], string> = {
	WEEKS: 'Заполненные недели',
	DAYS: 'Заполненные дни',
	VIDEOS: 'Упражнения с видео и описанием',
	ABOUT: 'Описание и обложка'
}

/** Проверка программы тренера: одобрить или объяснить, что исправить */
const Decision = ({ plan, kind }: { plan: TPlanCard; kind: TPlanKind }) => {
	const canEdit = useCanEdit('programs')
	const [isRejecting, setIsRejecting] = useState(false)
	const decide = useAction(
		(body: { isApproved: boolean; reason?: string }) =>
			put(`/plans/${kind}/${plan.id}/decision`, body),
		'Решение отправлено тренеру',
		() => setIsRejecting(false)
	)
	const isWaiting = plan.moderation === 'WAITING'
	return (
		<Card title='Проверка'>
			<div className='grid gap-3'>
				<Facts
					items={[
						['Состояние', <PlanState plan={plan} />],
						...(isWaiting
							? ([['Отправлена', <Waiting since={plan.moderationAt} />]] as [string, JSX.Element][])
							: []),
						...plan.checks.map(
							({ key, done, total }) =>
								[
									CHECKS[key],
									<Badge tone={done < total ? 'yellow' : 'green'}>
										<span className='whitespace-nowrap'>
											{done} из {total}
										</span>
									</Badge>
								] as [string, JSX.Element]
						)
					]}
				/>
				{plan.moderationReason && (
					<p>
						<span className='text-sm text-ink-soft'>Причина отказа: </span>
						{plan.moderationReason}
					</p>
				)}
				{isWaiting && (
					<p className='text-sm text-ink-soft'>
						{plan.isPublic
							? 'Тренер изменил программу после проверки. Пока вы не решили, она остаётся в каталоге, а после отказа пропадёт из него.'
							: 'Проверьте описание, обложку и видео. Методику тренера мы не оцениваем.'}
					</p>
				)}
				{isWaiting && canEdit && (
					<>
						<Button
							look='main'
							isBusy={decide.isPending && !isRejecting}
							onClick={() => decide.mutate({ isApproved: true })}
						>
							Одобрить
						</Button>
						<Button onClick={() => setIsRejecting(true)}>Отклонить</Button>
					</>
				)}
			</div>
			{isRejecting && (
				<ReasonDialog
					title='Отклонить программу?'
					text='Причину увидит тренер. Напишите, что именно исправить, например: «У трёх упражнений нет видео».'
					button='Отклонить'
					isDanger
					isBusy={decide.isPending}
					onSubmit={reason => decide.mutate({ isApproved: false, reason })}
					onClose={() => setIsRejecting(false)}
				/>
			)}
		</Card>
	)
}

/** Упражнения, которые добавил сам тренер: базу FIT.ME проверять не нужно */
const OwnExercises = ({ plan: { workouts } }: { plan: TPlanCard }) => {
	const own = new Map(
		workouts.flatMap(({ exercises }) =>
			exercises.flatMap(({ name, own }) =>
				own ? [[`${nameOf(name)}${own.video}`, { name, ...own }] as const] : []
			)
		)
	)
	const [shown, setShown] = useState<{ title: string; doc: TTechniqueDoc } | null>(null)
	if (!own.size) return null
	return (
		<Card title='Упражнения тренера'>
			{shown && (
				<Dialog
					title={shown.title}
					onClose={() => setShown(null)}
				>
					<Figure doc={shown.doc} />
				</Dialog>
			)}
			<ul className='grid gap-4 sm:grid-cols-2'>
				{[...own].map(([key, { name, video, description, technique }]) => (
					<li
						key={key}
						className='grid content-start gap-2 rounded-xl border border-line p-3'
					>
						{video.startsWith('/media/') ? (
							<video
								src={mediaUrl(video)}
								controls
								playsInline
								preload='metadata'
								className='aspect-video w-full rounded-lg bg-ink'
							/>
						) : video ? (
							<a
								href={video}
								target='_blank'
								rel='noreferrer'
								className='underline decoration-line underline-offset-4'
							>
								Открыть видео на другом сайте
							</a>
						) : (
							<Badge tone='yellow'>нет видео</Badge>
						)}
						<b className='break-words'>{nameOf(name)}</b>
						<p className='whitespace-pre-line break-words text-sm text-ink-soft'>
							{Object.values(description).some(text => text?.trim())
								? nameOf(description)
								: 'Описания нет.'}
						</p>
						{technique && (
							<Button onClick={() => setShown({ title: nameOf(name), doc: technique })}>
								Посмотреть 3D-технику
							</Button>
						)}
					</li>
				))}
			</ul>
		</Card>
	)
}

const Days = ({ plan: { days } }: { plan: TPlanCard }) => (
	<Card title='Рацион'>
		{days.length ? (
			<div className='grid gap-2'>
				{days.map(({ id, meals }, index) => (
					<details
						key={id}
						className='rounded-xl border border-line px-4'
					>
						<summary className='cursor-pointer py-3 font-semibold'>
							День {index + 1}
							<span className='ml-2 font-normal text-ink-soft'>
								{meals.length} {plural(meals.length, 'приём', 'приёма', 'приёмов')} пищи
							</span>
						</summary>
						{meals.map(({ id, recommendation, recipe, recipes, products }) => (
							<div
								key={id}
								className='border-t border-line py-2'
							>
								{Object.values(recommendation).some(text => text?.trim()) && (
									<p className='whitespace-pre-line break-words'>{nameOf(recommendation)}</p>
								)}
								{!!recipe && !!(recipe.ru || recipe.uz) && (
									<p className='whitespace-pre-line break-words'>Рецепт: {nameOf(recipe)}</p>
								)}
								{recipes.map(item => (
									<details key={item.id}>
										<summary className='cursor-pointer break-words'>
											{nameOf(item.title)} · {COOKING_WAYS[item.way].toLowerCase()}
											{!!item.minutes && ` · ${item.minutes} мин`}
										</summary>
										<p className='whitespace-pre-line break-words'>{nameOf(item.text)}</p>
									</details>
								))}
								<p className='text-sm text-ink-soft'>
									{products
										.map(
											({ name, amount, isCount }) =>
												`${nameOf(name)}, ${number(amount)} ${isCount ? 'шт.' : 'г'}`
										)
										.join(' · ') || 'Продуктов нет.'}
								</p>
							</div>
						))}
					</details>
				))}
			</div>
		) : (
			<p className='text-ink-soft'>Дней пока нет.</p>
		)}
	</Card>
)

const Workouts = ({ plan: { workouts } }: { plan: TPlanCard }) => (
	<Card title='Тренировки'>
		{workouts.length ? (
			<div className='grid gap-2'>
				{workouts.map(({ id, weekIndex, title, exercises }) => (
					<details
						key={id}
						className='rounded-xl border border-line px-4'
					>
						<summary className='cursor-pointer py-3 font-semibold'>
							Неделя {weekIndex}: {nameOf(title)}
							<span className='ml-2 font-normal text-ink-soft'>
								{exercises.length}{' '}
								{plural(exercises.length, 'упражнение', 'упражнения', 'упражнений')}
							</span>
						</summary>
						<ol className='pb-2'>
							{exercises.map(exercise => (
								<li
									key={exercise.id}
									className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line py-2'
								>
									<span className='min-w-0'>
										{exercise.name ? nameOf(exercise.name) : 'Упражнение удалено'}
									</span>
									<span className='flex items-center gap-2 text-sm text-ink-soft'>
										{!exercise.hasVideo && <Badge tone='yellow'>нет видео</Badge>}
										{exercise.approach} × {exercise.repetitions}
									</span>
								</li>
							))}
						</ol>
					</details>
				))}
			</div>
		) : (
			<p className='text-ink-soft'>Тренировок пока нет.</p>
		)}
	</Card>
)

const Actions = ({ plan, kind }: { plan: TPlanCard; kind: TPlanKind }) => {
	const canEdit = useCanEdit('programs')
	const navigate = useNavigate()
	const [open, setOpen] = useState<'hide' | 'texts' | null>(null)
	const close = () => setOpen(null)
	const path = `/plans/${kind}/${plan.id}`
	const free = useAction(
		(isFree: boolean) => put('/plans/workout/free', { ids: [plan.id], isFree }),
		'Доступ изменён'
	)
	const copy = useAction(
		() => post<{ id: string }>(`${path}/copy`),
		'Копия сохранена в черновиках',
		({ id }) => navigate(`/plans/${kind}/${id}/edit`)
	)
	const publish = useAction(
		(isPublic: boolean) => put(`${path}/public`, { isPublic }),
		plan.isPublic ? 'Программа снова черновик' : 'Программа опубликована'
	)
	const hide = useAction(
		(reason: string) => put(`${path}/hidden`, { isHidden: !plan.isHidden, reason }),
		plan.isHidden ? 'Программа снова в каталоге' : 'Программа скрыта',
		close
	)
	return (
		<Card title='Действия'>
			{canEdit ? (
				<div className='grid gap-2'>
					{plan.isFitMe && (
						<>
							<ButtonLink
								look='main'
								to={`${path}/edit`}
							>
								{kind === 'workout' ? 'Изменить программу' : 'Изменить план'}
							</ButtonLink>
							<Button onClick={() => setOpen('texts')}>Только тексты и обложка</Button>
							<Button
								isBusy={copy.isPending}
								onClick={() => copy.mutate(undefined)}
							>
								Сделать копию
							</Button>
							{kind === 'workout' && (
								<Button
									isBusy={free.isPending}
									onClick={() => free.mutate(!plan.isFree)}
								>
									{plan.isFree ? 'Открывать только с Premium' : 'Открыть бесплатно'}
								</Button>
							)}
							<Button
								isBusy={publish.isPending}
								onClick={() => publish.mutate(!plan.isPublic)}
							>
								{plan.isPublic ? 'Вернуть в черновики' : 'Опубликовать'}
							</Button>
						</>
					)}
					<Button
						look={plan.isHidden ? 'plain' : 'danger'}
						onClick={() => setOpen('hide')}
					>
						{plan.isHidden ? 'Вернуть в каталог' : 'Скрыть из каталога'}
					</Button>
					<p className='text-sm text-ink-soft'>
						{plan.isFitMe
							? 'На основе копии удобно составить похожую программу. Копия сначала попадает в черновики.'
							: 'Тексты и цену программы меняет сам тренер.'}
					</p>
				</div>
			) : (
				<p className='text-ink-soft'>Меняет программы модератор, админ или супер-админ.</p>
			)}
			{open === 'hide' && (
				<ReasonDialog
					title={plan.isHidden ? 'Вернуть в каталог?' : 'Скрыть из каталога?'}
					text={
						plan.isHidden
							? 'Люди снова увидят программу в каталоге.'
							: 'Новые люди программу не увидят. У тех, кто её уже добавил, она останется.'
					}
					button={plan.isHidden ? 'Вернуть' : 'Скрыть'}
					isDanger={!plan.isHidden}
					isBusy={hide.isPending}
					onSubmit={hide.mutate}
					onClose={close}
				/>
			)}
			{open === 'texts' && (
				<Texts
					plan={plan}
					kind={kind}
					onClose={close}
				/>
			)}
		</Card>
	)
}

const Texts = ({
	plan,
	kind,
	onClose
}: {
	plan: TPlanCard
	kind: TPlanKind
	onClose: () => void
}) => {
	const [form, setForm] = useState({
		title: fullText(plan.title),
		description: fullText(plan.description),
		...(kind === 'workout' && { details: fullText(plan.details), rules: fullText(plan.rules) }),
		banner: plan.banner ?? ''
	})
	const save = useAction(
		() => put(`/plans/${kind}/${plan.id}/texts`, form),
		'Тексты сохранены',
		onClose
	)
	const field = (key: 'title' | 'description' | 'details' | 'rules') => ({
		value: fullText(form[key]),
		onChange: (value: ReturnType<typeof fullText>) =>
			setForm(previous => ({ ...previous, [key]: value }))
	})
	return (
		<Dialog
			title='Тексты и обложка'
			isForm
			onClose={onClose}
		>
			<form
				className='grid gap-5'
				onSubmit={event => {
					event.preventDefault()
					save.mutate(undefined)
				}}
			>
				<TextField
					label='Название'
					isRequired
					maxLength={200}
					{...field('title')}
				/>
				<TextField
					label='Описание'
					rows={5}
					{...field('description')}
				/>
				{kind === 'workout' && (
					<>
						<TextField
							label='Подробности'
							rows={5}
							{...field('details')}
						/>
						<TextField
							label='Правила'
							rows={5}
							{...field('rules')}
						/>
					</>
				)}
				<PhotoField
					value={form.banner}
					onChange={banner => setForm(previous => ({ ...previous, banner }))}
				/>
				<div className='flex justify-end'>
					<Button
						type='submit'
						look='main'
						disabled={!isNamed(form.title)}
						isBusy={save.isPending}
					>
						Сохранить
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
