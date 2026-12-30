import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { get, post, put } from '../api'
import { Missing, PhotoField, TextField, fullText, isNamed } from '../forms'
import { useAction } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { LEVEL_NAMES, nameOf, number, plural } from '../texts'
import type { TPlanCard, TPlanKind } from '../types'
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

import { PlanAccess, PlanState } from './Plans'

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
					{kind === 'workout' && <Workouts plan={plan} />}
				</div>
				<Actions
					plan={plan}
					kind={kind}
				/>
			</div>
		</>
	)
}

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
