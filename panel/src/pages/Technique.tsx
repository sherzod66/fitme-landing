import { useMutation, useQuery } from '@tanstack/react-query'
import { Pause, Play, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, put, remove, techniquePage } from '../api'
import { TextField, fullText } from '../forms'
import { useAction, useDelayed } from '../hooks'
import { useCanEdit } from '../session'
import { dateTime, nameOf } from '../texts'
import type {
	TTechniqueCard,
	TTechniqueCatalog,
	TTechniqueDoc,
	TTechniquePhase,
	TTechniqueProblem,
	TText
} from '../types'
import { Badge, Button, Card, Dialog, Field, Notice, PageHead, Skeleton, Tabs } from '../ui'

const VIEWS = { front: 'Спереди', side: 'Сбоку', back: 'Сзади' }
type TFigure = 'male' | 'female'
type TChecked = { document: TTechniqueDoc; problems: TTechniqueProblem[] }
type TDraft = {
	document: TTechniqueDoc | null
	reason: TText | null
	problems: TTechniqueProblem[]
}

/** Страница с фигурой живёт в отдельном окне внутри панели: ей шлём движение и команды */
const Figure = ({ doc }: { doc: TTechniqueDoc }) => {
	const frame = useRef<HTMLIFrameElement>(null)
	const [isLoaded, setLoaded] = useState(false)
	const [isPaused, setPaused] = useState(false)
	const [isSlow, setSlow] = useState(false)
	const [hasMuscles, setMuscles] = useState(true)
	const [figure, setFigure] = useState<TFigure>('male')
	const [time, setTime] = useState(0)
	const [failure, setFailure] = useState('')
	const send = useCallback(
		(message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), '*'),
		[]
	)
	useEffect(() => {
		const listen = ({ source, data }: MessageEvent) => {
			if (source !== frame.current?.contentWindow || typeof data !== 'string') return
			let event: { type?: string; value?: number; message?: string }
			try {
				event = JSON.parse(data)
			} catch {
				return
			}
			if (event.type === 'loaded') setLoaded(true)
			if (event.type === 'ready') setFailure('')
			if (event.type === 'time' && typeof event.value === 'number') setTime(event.value)
			if (event.type === 'error') setFailure(event.message || 'Фигура не смогла показать движение.')
		}
		window.addEventListener('message', listen)
		return () => window.removeEventListener('message', listen)
	}, [])
	useEffect(() => {
		if (isLoaded)
			send({
				type: 'set',
				doc,
				figure,
				lang: 'ru',
				theme: 'light',
				background: '#F4F4F5',
				interactive: true
			})
	}, [isLoaded, send, doc, figure])

	return (
		<Card>
			<iframe
				ref={frame}
				title='Фигура показывает движение'
				src={techniquePage}
				sandbox='allow-scripts'
				className='aspect-[4/5] max-h-[62vh] w-full rounded-2xl bg-ground'
			/>
			{failure && <p className='mt-2 text-sm text-[#A30B0B]'>{failure}</p>}
			<div className='mt-3 flex items-center gap-3'>
				<Button
					look='main'
					aria-label={isPaused ? 'Продолжить показ' : 'Остановить показ'}
					onClick={() => {
						send({ type: isPaused ? 'play' : 'pause' })
						setPaused(!isPaused)
					}}
				>
					{isPaused ? <Play size={18} /> : <Pause size={18} />}
				</Button>
				<input
					type='range'
					aria-label='Момент движения'
					min={0}
					max={1}
					step={0.005}
					value={time}
					onChange={({ target }) => {
						const value = Number(target.value)
						send({ type: 'time', value })
						setTime(value)
						setPaused(true)
					}}
					className='min-w-0 flex-1 accent-accent'
				/>
			</div>
			<div className='mt-3 flex flex-wrap gap-2'>
				{Object.entries(VIEWS).map(([value, text]) => (
					<Button
						key={value}
						onClick={() => send({ type: 'view', value })}
					>
						{text}
					</Button>
				))}
				<Button
					aria-pressed={isSlow}
					onClick={() => {
						send({ type: 'speed', value: isSlow ? 1 : 0.5 })
						setSlow(!isSlow)
					}}
				>
					{isSlow ? 'Обычная скорость' : 'Медленно'}
				</Button>
				<Button
					aria-pressed={hasMuscles}
					onClick={() => {
						send({ type: 'muscles', value: !hasMuscles })
						setMuscles(!hasMuscles)
					}}
				>
					{hasMuscles ? 'Скрыть мышцы' : 'Показать мышцы'}
				</Button>
			</div>
			<div className='mt-3'>
				<Tabs<TFigure>
					label='Фигура'
					items={[
						{ value: 'male', text: 'Мужская фигура' },
						{ value: 'female', text: 'Женская фигура' }
					]}
					value={figure}
					onChange={setFigure}
				/>
			</div>
		</Card>
	)
}

type TSteps = TTechniqueDoc['steps']
const isSame = (one: TSteps, other: TSteps) =>
	JSON.stringify(one ?? []) === JSON.stringify(other ?? [])

const Editor = ({
	id,
	catalog,
	card
}: {
	id: string
	catalog: TTechniqueCatalog
	card: TTechniqueCard
}) => {
	const canEdit = useCanEdit('programs')
	const navigate = useNavigate()
	const { exercise, technique, doubt } = card
	const [doc, setDoc] = useState<TTechniqueDoc | null>(technique?.document ?? null)
	// Заготовка, с которой начали: по ней видно, правили ли готовые шаги
	const [base, setBase] = useState<TTechniqueDoc | null>(null)
	const [prompt, setPrompt] = useState(
		technique?.prompt ??
			[nameOf(exercise.name), exercise.description?.ru].filter(Boolean).join('. ')
	)
	const [reason, setReason] = useState('')
	const [isRemoving, setRemoving] = useState(false)
	const change = (values: Partial<TTechniqueDoc>) => setDoc(old => old && { ...old, ...values })
	const kind = catalog.kinds.find(({ id: kindId }) => kindId === doc?.kind)
	const steps = doc?.steps ?? []
	const setStep = (index: number, values: Partial<(typeof steps)[number]>) =>
		change({ steps: steps.map((step, at) => (at === index ? { ...step, ...values } : step)) })

	// Сервер проверяет движение так же, как перед сохранением: суставы, пол, снаряд
	const delayed = useDelayed(doc, 600)
	const { data: checked } = useQuery({
		queryKey: ['technique-check', delayed],
		queryFn: () => post<TChecked>('/technique/check', { document: delayed }),
		enabled: !!delayed,
		retry: false
	})
	const problems = (doc && checked?.problems) || []
	const isDescribed =
		steps.length > 0 && steps.every(({ text }) => !!text?.ru?.trim() && !!text?.uz?.trim())

	// Заготовка вида: обычные параметры, мышцы и готовые шаги. Человеку остаётся поправить
	const template = useMutation({
		mutationFn: (values: { kind: string; gear?: string; isSameKind?: boolean }) =>
			get<TChecked>('/technique/template', { kind: values.kind, gear: values.gear }),
		onSuccess: ({ document }, { isSameKind }) => {
			setDoc(old =>
				// Сменили только снаряд: параметры остаются, готовые шаги меняются, если их не правили
				isSameKind && old
					? {
							...old,
							gear: document.gear,
							steps:
								!old.steps?.length || isSame(old.steps, base?.steps) ? document.steps : old.steps
						}
					: document
			)
			setBase(document)
			setReason('')
		},
		onError: error => toast.error(error.message)
	})
	const draft = useMutation({
		mutationFn: () =>
			post<TDraft>('/technique/draft', { description: prompt, name: nameOf(exercise.name) }),
		onSuccess: result => {
			setReason(result.document ? '' : nameOf(result.reason))
			if (!result.document) return
			setDoc(result.document)
			setBase(null)
		},
		onError: error => toast.error(error.message)
	})
	const save = useAction(
		(isPublished: boolean) =>
			put(`/exercises/${id}/technique`, { document: doc, prompt, isPublished }),
		'Сохранено'
	)
	const erase = useAction(
		() => remove(`/exercises/${id}/technique`),
		'Техника убрана',
		() => navigate('/bases/exercises')
	)
	const toggle = (list: 'main' | 'help', muscle: string) => {
		const chosen = doc?.muscles?.[list] ?? []
		const other = list === 'main' ? 'help' : 'main'
		const next = chosen.includes(muscle)
			? chosen.filter(item => item !== muscle)
			: [...chosen, muscle].slice(0, catalog.limits[list])
		// Одна мышца не бывает сразу основной и вспомогательной
		change({
			muscles: {
				[other]: (doc?.muscles?.[other] ?? []).filter(item => !next.includes(item)),
				[list]: next
			}
		})
	}

	return (
		<>
			<PageHead
				title={`3D-техника: ${nameOf(exercise.name)}`}
				hint='Соберите движение фигуры: вид, снаряд, параметры и шаги. Людям техника видна только после проверки.'
				back={{ to: '/bases/exercises', text: 'Упражнения' }}
				action={
					!technique ? (
						<Badge tone='grey'>Ещё не сохранена</Badge>
					) : technique.isPublished ? (
						<Badge tone='green'>
							Показывается людям
							{technique.checkedBy &&
								`. Проверено: ${technique.checkedBy.name}, ${dateTime(technique.checkedAt)}`}
						</Badge>
					) : (
						<Badge tone='yellow'>Черновик, людям не виден</Badge>
					)
				}
			/>
			<div className='grid items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]'>
				<div className='grid gap-4 md:sticky md:top-4'>
					{doc ? (
						<Figure doc={checked?.document ?? doc} />
					) : (
						<Card>
							<p className='text-ink-soft'>
								Фигура появится здесь, когда вы выберете вид движения или соберёте его по описанию.
							</p>
						</Card>
					)}
					{doubt && !technique?.isPublished && (
						<Notice>Проверьте особенно внимательно. {doubt}</Notice>
					)}
					{problems.length > 0 && (
						<Notice>
							Движение нужно поправить: {problems.map(({ text }) => nameOf(text)).join(' ')}
						</Notice>
					)}
				</div>
				<fieldset
					disabled={!canEdit}
					className='grid min-w-0 gap-4'
				>
					<Card title='По описанию'>
						<Field
							label='Опишите упражнение словами'
							hint='ИИ предложит вид движения, снаряд, параметры, мышцы и шаги. Результат обязательно проверьте на фигуре.'
						>
							{fieldId => (
								<textarea
									id={fieldId}
									rows={4}
									maxLength={2000}
									value={prompt}
									onChange={({ target }) => setPrompt(target.value)}
									className='input'
								/>
							)}
						</Field>
						{reason && <p className='mt-2 text-sm text-[#A30B0B]'>{reason}</p>}
						<div className='mt-3'>
							<Button
								isBusy={draft.isPending}
								disabled={prompt.trim().length < 10}
								onClick={() => draft.mutate()}
							>
								<Sparkles size={18} />
								Предложить движение
							</Button>
						</div>
					</Card>
					<Card title='Движение'>
						<div className='grid gap-3 md:grid-cols-2'>
							<Field
								label='Вид движения'
								hint={
									doc
										? undefined
										: 'Вместе с видом подставятся обычные параметры, мышцы и готовые шаги.'
								}
							>
								{fieldId => (
									<select
										id={fieldId}
										value={kind?.id ?? ''}
										disabled={template.isPending}
										onChange={({ target }) => template.mutate({ kind: target.value })}
										className='input'
									>
										{!kind && <option value=''>Выберите</option>}
										{catalog.kinds.map(item => (
											<option
												key={item.id}
												value={item.id}
											>
												{nameOf(item.name)}
											</option>
										))}
									</select>
								)}
							</Field>
							{doc && kind && (
								<Field label='Снаряд'>
									{fieldId => (
										<select
											id={fieldId}
											value={doc.gear ?? kind.gear[0]}
											disabled={template.isPending}
											onChange={({ target }) =>
												template.mutate({ kind: kind.id, gear: target.value, isSameKind: true })
											}
											className='input'
										>
											{kind.gear.map(gear => (
												<option
													key={gear}
													value={gear}
												>
													{nameOf(catalog.gear.find(item => item.id === gear)?.name)}
												</option>
											))}
										</select>
									)}
								</Field>
							)}
						</div>
						{doc && kind && (
							<div className='mt-4 grid gap-3'>
								{kind.params.map(({ key, label, unit, min, max, step, def, options }) => {
									const value = doc.params?.[key] ?? def
									const set = (next: number) => change({ params: { ...doc.params, [key]: next } })
									return options?.length ? (
										<Field
											key={key}
											label={nameOf(label)}
										>
											{fieldId => (
												<select
													id={fieldId}
													value={value}
													onChange={({ target }) => set(Number(target.value))}
													className='input'
												>
													{options.map(option => (
														<option
															key={option.value}
															value={option.value}
														>
															{nameOf(option.label)}
														</option>
													))}
												</select>
											)}
										</Field>
									) : (
										<Field
											key={key}
											label={`${nameOf(label)}: ${value}${unit}`}
										>
											{fieldId => (
												<input
													id={fieldId}
													type='range'
													min={min}
													max={max}
													step={step}
													value={value}
													onChange={({ target }) => set(Number(target.value))}
													className='w-full accent-accent'
												/>
											)}
										</Field>
									)
								})}
							</div>
						)}
					</Card>
					{doc && (
						<>
							<Card title='Темп, секунды'>
								<div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
									{catalog.phases.map(({ id: phase, name }) => (
										<Field
											key={phase}
											label={nameOf(name)}
										>
											{fieldId => (
												<input
													id={fieldId}
													type='number'
													inputMode='decimal'
													min={catalog.tempo[phase].min}
													max={catalog.tempo[phase].max}
													step={0.1}
													value={doc.tempo?.[phase] ?? catalog.tempo[phase].def}
													onChange={({ target }) =>
														change({ tempo: { ...doc.tempo, [phase]: Number(target.value) } })
													}
													className='input'
												/>
											)}
										</Field>
									))}
								</div>
							</Card>
							<Card title='Мышцы'>
								{(
									[
										['main', 'Основные'],
										['help', 'Вспомогательные']
									] as const
								).map(([list, title]) => (
									<div
										key={list}
										className='mb-3 last:mb-0'
									>
										<p className='mb-1.5 text-sm font-semibold'>
											{title}, не больше {catalog.limits[list]}
										</p>
										<div className='flex flex-wrap gap-2'>
											{catalog.muscles.map(({ id: muscle, name }) => (
												<Button
													key={muscle}
													look={doc.muscles?.[list]?.includes(muscle) ? 'main' : 'plain'}
													aria-pressed={!!doc.muscles?.[list]?.includes(muscle)}
													onClick={() => toggle(list, muscle)}
												>
													{nameOf(name)}
												</Button>
											))}
										</div>
									</div>
								))}
							</Card>
							<Card
								title='Шаги техники'
								action={
									steps.length < catalog.limits.steps && (
										<Button
											onClick={() =>
												change({
													steps: [...steps, { phase: 'start', title: fullText(), text: fullText() }]
												})
											}
										>
											<Plus size={18} />
											Добавить шаг
										</Button>
									)
								}
							>
								{steps.length === 0 && (
									<p className='text-ink-soft'>
										Шаги объясняют человеку, что делать в каждый момент движения. Нужен хотя бы
										один.
									</p>
								)}
								<div className='grid gap-4'>
									{steps.map((step, index) => (
										<div
											key={index}
											className='grid gap-3 rounded-2xl bg-ground p-3'
										>
											<div className='flex flex-wrap items-end justify-between gap-2'>
												<Field label={`Шаг ${index + 1}: момент движения`}>
													{fieldId => (
														<select
															id={fieldId}
															value={step.phase}
															onChange={({ target }) =>
																setStep(index, { phase: target.value as TTechniquePhase })
															}
															className='input'
														>
															{catalog.phases.map(({ id: phase, name }) => (
																<option
																	key={phase}
																	value={phase}
																>
																	{nameOf(name)}
																</option>
															))}
														</select>
													)}
												</Field>
												<Button
													look='danger'
													aria-label={`Убрать шаг ${index + 1}`}
													onClick={() => change({ steps: steps.filter((_, at) => at !== index) })}
												>
													<Trash2 size={18} />
												</Button>
											</div>
											<TextField
												label='Заголовок'
												maxLength={80}
												value={fullText(step.title)}
												onChange={title => setStep(index, { title })}
											/>
											<TextField
												label='Что делать'
												rows={3}
												maxLength={400}
												isRequired
												value={fullText(step.text)}
												onChange={text => setStep(index, { text })}
											/>
										</div>
									))}
								</div>
							</Card>
						</>
					)}
					{canEdit && doc && (
						<div className='flex flex-wrap gap-2'>
							<Button
								isBusy={save.isPending}
								onClick={() => save.mutate(false)}
							>
								Сохранить черновик
							</Button>
							<Button
								look='main'
								isBusy={save.isPending}
								disabled={problems.length > 0 || !isDescribed}
								onClick={() => save.mutate(true)}
							>
								Проверено, показать людям
							</Button>
							{technique && (
								<Button
									look='danger'
									onClick={() => setRemoving(true)}
								>
									Убрать технику
								</Button>
							)}
						</div>
					)}
					{canEdit && doc && !isDescribed && (
						<p className='text-sm text-ink-soft'>
							Чтобы показать технику людям, добавьте шаги и заполните «Что делать» на русском и
							узбекском.
						</p>
					)}
				</fieldset>
			</div>
			{isRemoving && (
				<Dialog
					title='Убрать 3D-технику?'
					onClose={() => setRemoving(false)}
				>
					<p className='mb-4'>
						Фигура пропадёт из карточки упражнения. Видео, фото и описание останутся.
					</p>
					<div className='flex flex-wrap justify-end gap-2'>
						<Button onClick={() => setRemoving(false)}>Оставить</Button>
						<Button
							look='danger'
							isBusy={erase.isPending}
							onClick={() => erase.mutate(undefined)}
						>
							Убрать
						</Button>
					</div>
				</Dialog>
			)}
		</>
	)
}

/** Конструктор техники упражнения на 3D-фигуре */
export const Technique = () => {
	const { id = '' } = useParams()
	const catalog = useQuery({
		queryKey: ['/technique/catalog'],
		queryFn: () => get<TTechniqueCatalog>('/technique/catalog'),
		staleTime: Infinity
	})
	const card = useQuery({
		queryKey: [`/exercises/${id}/technique`],
		queryFn: () => get<TTechniqueCard>(`/exercises/${id}/technique`)
	})
	const error = catalog.error ?? card.error
	if (error) return <Notice>{error.message}</Notice>
	if (!catalog.data || !card.data) return <Skeleton />
	return (
		<Editor
			// После сохранения форма берёт то, что записал сервер
			key={card.data.technique?.updatedAt ?? 'new'}
			id={id}
			catalog={catalog.data}
			card={card.data}
		/>
	)
}
