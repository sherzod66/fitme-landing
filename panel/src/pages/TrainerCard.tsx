import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'

import { JournalTable } from '../JournalTable'
import { fileUrl, get, mediaUrl, put } from '../api'
import { Contacts } from '../crm/Contacts'
import { Check as CheckBox } from '../forms'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import {
	FIELDS,
	FORM_PARTS,
	LANGUAGES,
	ago,
	date,
	money,
	nameOf,
	number,
	plural,
	span
} from '../texts'
import type { TFormPart, TJournalRow, TTrainerCard, TTrainerService } from '../types'
import {
	Badge,
	Button,
	Card,
	Facts,
	Notice,
	PageHead,
	Pager,
	Person,
	ReasonDialog,
	Skeleton,
	Table,
	Tabs
} from '../ui'

import { AccountActions } from './AccountActions'
import { Queue } from './Moderation'
import { TrainerTariff } from './TrainerTariff'
import { CheckBadge } from './Trainers'

const TABS = {
	profile: 'Анкета',
	students: 'Ученики',
	programs: 'Программы',
	reviews: 'Отзывы',
	results: 'Результаты',
	journal: 'Журнал'
}
type TTab = keyof typeof TABS

export const TrainerCard = () => {
	const { id = '' } = useParams()
	const { filter: tab, change } = useList<TTab>('profile')
	const { data: trainer, error } = useQuery({
		queryKey: ['/trainers', id],
		queryFn: () => get<TTrainerCard>(`/trainers/${id}`)
	})
	const back = { to: '/trainers', text: 'Тренеры' }
	if (error)
		return (
			<>
				<PageHead
					title='Тренер'
					back={back}
				/>
				<Notice>{error.message}</Notice>
			</>
		)
	if (!trainer) return <Skeleton />
	return (
		<>
			<PageHead
				title={trainer.name}
				hint={trainer.trainerInfo?.speciality}
				back={back}
			/>
			<div className='mb-4'>
				<Tabs
					label='Разделы карточки'
					value={tab}
					onChange={value => change({ filter: value })}
					items={Object.entries(TABS).map(([value, text]) => ({
						value: value as TTab,
						text,
						count:
							value === 'students'
								? trainer.students
								: value === 'programs'
									? trainer.programs.length
									: undefined
					}))}
				/>
			</div>
			{tab === 'students' && <Students id={id} />}
			{tab === 'programs' && <Programs trainer={trainer} />}
			{(tab === 'reviews' || tab === 'results') && (
				<Queue
					key={tab}
					kind={tab}
					trainerId={id}
				/>
			)}
			{tab === 'journal' && <TrainerJournal id={id} />}
			{tab === 'profile' && (
				<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
					<Profile trainer={trainer} />
					<div className='grid gap-4'>
						<Check trainer={trainer} />
						<TrainerTariff trainerId={trainer.id} />
						<div className='grid min-w-0 gap-4'>
							<Contacts user={trainer} />
							<AccountActions {...trainer} />
						</div>
					</div>
				</div>
			)}
		</>
	)
}

const Profile = ({ trainer }: { trainer: TTrainerCard }) => {
	const info = trainer.trainerInfo
	const old = fileUrl(info?.educationCertificate)
	const documents = info
		? [
				...info.certificates.map(({ id, kind, path }) => ({
					id,
					name: kind === 'DIPLOMA' ? 'Диплом' : 'Сертификат',
					src: mediaUrl(path)
				})),
				...(old ? [{ id: 'old', name: 'Документ об образовании', src: old }] : [])
			]
		: []
	return (
		<div className='grid min-w-0 gap-4'>
			<Card title='Анкета'>
				<Facts
					items={[
						['Почта', <span className='break-all'>{trainer.email}</span>],
						['Телефон', trainer.phoneNumber ?? 'не указан'],
						['Пол', trainer.gender === 'FEMALE' ? 'женский' : 'мужской'],
						['Последний вход', ago(trainer.lastSeenAt)],
						...(info
							? ([
									['Город', info.city ? nameOf(info.city.name) : 'не указан'],
									['Дата рождения', date(info.birthDate)],
									['Опыт', `${info.experience} ${plural(info.experience, 'год', 'года', 'лет')}`],
									[
										'С чем помогает',
										info.fields.map(field => FIELDS[field]).join(', ') || info.speciality
									],
									['Образование', info.education || 'не указано'],
									[
										'Как занимается',
										info.formats
											.map(format => (format === 'ONLINE' ? 'онлайн' : 'в зале'))
											.join(' и ') || 'не указано'
									],
									...(info.address ? [['Где', info.address]] : []),
									[
										'Берёт учеников',
										info.studentsLimit ? `до ${info.studentsLimit}` : 'без ограничения'
									],
									[
										'Языки занятий',
										info.languages.map(language => LANGUAGES[language]).join(', ') || 'не указаны'
									]
								] as [string, string][])
							: []),
						[
							'Оценка',
							trainer.rating
								? `${number(trainer.rating.value)} из 5, ${trainer.rating.count} ${plural(trainer.rating.count, 'отзыв', 'отзыва', 'отзывов')}`
								: 'отзывов ещё нет'
						],
						[
							'Обычно отвечает за',
							info?.answerMinutes ? span(info.answerMinutes * 60_000) : 'данных пока мало'
						],
						[
							'Остались через месяц',
							trainer.retention === null ? 'данных пока мало' : `${trainer.retention}% учеников`
						],
						['Новых заявок', number(trainer.requests)],
						['Жалоб за всё время', number(trainer.complaints)]
					]}
				/>
			</Card>
			{info ? (
				<>
					<Card title='О себе'>
						<p className='whitespace-pre-line break-words'>{info.description || 'Текста нет.'}</p>
					</Card>
					<Services services={trainer.services} />
					<Card title='Документы'>
						{documents.length ? (
							<ul className='grid gap-4 sm:grid-cols-2'>
								{documents.map(({ id, name, src }) => (
									<li key={id}>
										<a
											href={src}
											target='_blank'
											rel='noreferrer'
											className='grid gap-1 text-sm text-ink-soft'
										>
											<img
												src={src}
												alt={`${name}. Нажмите, чтобы открыть полностью`}
												loading='lazy'
												className='max-h-96 w-full rounded-xl border border-line object-contain'
											/>
											{name}
										</a>
									</li>
								))}
							</ul>
						) : (
							<p className='text-ink-soft'>Тренер не приложил документы.</p>
						)}
					</Card>
				</>
			) : (
				<Notice>Тренер ещё не заполнил анкету, поэтому проверить его пока нельзя.</Notice>
			)}
		</div>
	)
}

const termsOf = ({ isOnline, weeks, sessions, minutes }: TTrainerService) =>
	[
		isOnline ? 'онлайн' : 'в зале',
		sessions && `${sessions} ${plural(sessions, 'тренировка', 'тренировки', 'тренировок')}`,
		minutes && `по ${minutes} мин`,
		weeks && `${weeks} ${plural(weeks, 'неделя', 'недели', 'недель')}`
	]
		.filter(Boolean)
		.join(', ')

const Services = ({ services }: { services: TTrainerService[] }) => (
	<Card title='Услуги и цены'>
		{services.length ? (
			<ul className='divide-y divide-line'>
				{services.map(service => (
					<li
						key={service.id}
						className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0'
					>
						<div className='min-w-0 flex-1 break-words'>
							<p className='font-semibold'>{service.name}</p>
							<p className='text-sm text-ink-soft'>{termsOf(service)}</p>
							{service.description && <p className='text-sm'>{service.description}</p>}
						</div>
						<span className='font-semibold'>{money(service.price)}</span>
					</li>
				))}
			</ul>
		) : (
			<p className='text-ink-soft'>Тренер ещё не добавил услуги.</p>
		)}
	</Card>
)

type TOpen = 'APPROVED' | 'REJECTED' | 'NONE' | 'hide'

const Check = ({
	trainer: { id, trainerInfo: info, isTrainerDraft }
}: {
	trainer: TTrainerCard
}) => {
	const canEdit = useCanEdit('trainers')
	const [open, setOpen] = useState<TOpen | null>(null)
	const [parts, setParts] = useState<TFormPart[]>([])
	const close = () => {
		setOpen(null)
		setParts([])
	}
	const check = useAction(
		(value: { status: string; reason: string; parts: TFormPart[] }) =>
			put(`/trainers/${id}/check`, value),
		'Решение сохранено',
		close
	)
	const hide = useAction(
		(reason: string) => put(`/trainers/${id}/hidden`, { isHidden: !info?.isHidden, reason }),
		info?.isHidden ? 'Тренер снова в каталоге' : 'Тренер убран из каталога',
		close
	)
	if (!info) return null
	const isApproved = info.checkStatus === 'APPROVED'
	const texts = {
		APPROVED: {
			title: 'Подтвердить тренера?',
			text: isTrainerDraft
				? 'Документы и анкета в порядке. Тренер получит уведомление, появится в каталоге с отметкой «Проверен» и сможет брать учеников.'
				: 'Документы и анкета в порядке. Тренер получит отметку «Проверен».',
			button: 'Подтвердить'
		},
		REJECTED: {
			title: 'Отклонить анкету?',
			text: 'Отметьте разделы, которые нужно исправить, и объясните, что в них не так. Тренер увидит эту причину в приложении.',
			button: 'Отклонить'
		},
		NONE: {
			title: 'Снять отметку «Проверен»?',
			text: 'Тренер останется в каталоге, но без отметки.',
			button: 'Снять отметку'
		}
	}
	return (
		<Card title='Проверка'>
			<div className='mb-3 flex flex-wrap gap-1'>
				<CheckBadge status={info.checkStatus} />
				{isTrainerDraft && <Badge tone='grey'>Ещё не в каталоге</Badge>}
				{info.isHidden && <Badge tone='grey'>Не в каталоге</Badge>}
			</div>
			{info.checkedAt && (
				<p className='mb-3 text-sm text-ink-soft'>
					Последнее решение: {date(info.checkedAt)}
					{info.checkReason && `. Причина: ${info.checkReason}`}
					{info.checkParts.length > 0 &&
						`. Исправить: ${info.checkParts.map(part => `«${FORM_PARTS[part]}»`).join(', ')}`}
				</p>
			)}
			{canEdit ? (
				<div className='grid gap-2'>
					{isApproved ? (
						<Button onClick={() => setOpen('NONE')}>Снять отметку</Button>
					) : (
						<>
							<Button
								look='main'
								onClick={() => setOpen('APPROVED')}
							>
								Подтвердить
							</Button>
							{info.checkStatus !== 'REJECTED' && (
								<Button
									look='danger'
									onClick={() => setOpen('REJECTED')}
								>
									Отклонить
								</Button>
							)}
						</>
					)}
					{!isTrainerDraft && (
						<Button onClick={() => setOpen('hide')}>
							{info.isHidden ? 'Вернуть в каталог' : 'Убрать из каталога'}
						</Button>
					)}
				</div>
			) : (
				<p className='text-ink-soft'>Проверяет тренеров модератор, админ или супер-админ.</p>
			)}
			{open && open !== 'hide' && (
				<ReasonDialog
					{...texts[open]}
					isDanger={open === 'REJECTED'}
					isBusy={check.isPending}
					onSubmit={reason => check.mutate({ status: open, reason, parts })}
					onClose={close}
				>
					{open === 'REJECTED' && (
						<div>
							{(Object.keys(FORM_PARTS) as TFormPart[]).map(part => (
								<CheckBox
									key={part}
									value={parts.includes(part)}
									onChange={isOn =>
										setParts(isOn ? [...parts, part] : parts.filter(item => item !== part))
									}
								>
									{FORM_PARTS[part]}
								</CheckBox>
							))}
						</div>
					)}
				</ReasonDialog>
			)}
			{open === 'hide' && (
				<ReasonDialog
					title={info.isHidden ? 'Вернуть тренера в каталог?' : 'Убрать тренера из каталога?'}
					text={
						info.isHidden
							? 'Спортсмены снова смогут найти тренера и отправить заявку.'
							: 'Новые люди тренера не найдут. Нынешние ученики, программы и переписка останутся.'
					}
					button={info.isHidden ? 'Вернуть' : 'Убрать'}
					isBusy={hide.isPending}
					onSubmit={hide.mutate}
					onClose={close}
				/>
			)}
		</Card>
	)
}

const Students = ({ id }: { id: string }) => {
	const { rights } = useStaff()
	const { page, change } = useList('students')
	const { data, isLoading, error } = usePage<{
		id: string
		name: string
		avatar: string | null
		lastSeenAt: string | null
		since: string
	}>(`/trainers/${id}/students`, {}, page)
	return (
		<>
			<Table
				rows={data?.items}
				isLoading={isLoading}
				error={error}
				empty='Учеников пока нет.'
				to={student => (rights.users === 'none' ? null : `/users/${student.id}`)}
				columns={[
					{
						title: 'Ученик',
						cell: ({ name, avatar }) => (
							<Person
								name={name}
								avatar={avatar}
							/>
						)
					},
					{ title: 'Занимается с', cell: ({ since }) => date(since) },
					{ title: 'Последний вход', cell: ({ lastSeenAt }) => ago(lastSeenAt) }
				]}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}

const Programs = ({ trainer }: { trainer: TTrainerCard }) => {
	const { rights } = useStaff()
	return (
		<Table
			rows={trainer.programs}
			empty='В каталоге нет программ этого тренера.'
			to={({ id }) => (rights.programs === 'none' ? null : `/plans/workout/${id}`)}
			columns={[
				{ title: 'Программа', cell: ({ title }) => nameOf(title) },
				{
					title: 'Длительность',
					cell: ({ weeks }) => `${weeks} ${plural(weeks, 'неделя', 'недели', 'недель')}`
				},
				{ title: 'Цена', cell: ({ price }) => (price ? money(price) : 'бесплатно') },
				{ title: 'Добавили себе', cell: ({ people }) => number(people), isRight: true },
				{
					title: 'Каталог',
					cell: ({ isHidden }) =>
						isHidden ? <Badge tone='red'>Скрыта</Badge> : <Badge tone='green'>Видна</Badge>
				}
			]}
		/>
	)
}

const TrainerJournal = ({ id }: { id: string }) => {
	const { page, change } = useList('journal')
	const { data, isLoading, error } = usePage<TJournalRow>(`/trainers/${id}/journal`, {}, page)
	return (
		<>
			<JournalTable
				rows={data?.items}
				withTarget={false}
				isLoading={isLoading}
				error={error}
			/>
			<Pager
				page={page}
				count={data?.count}
				onChange={next => change({ page: String(next) })}
			/>
		</>
	)
}
