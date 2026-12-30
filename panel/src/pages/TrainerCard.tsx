import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'

import { JournalTable } from '../JournalTable'
import { fileUrl, get, put } from '../api'
import { Contacts } from '../crm/Contacts'
import { useAction, useList, usePage } from '../hooks'
import { useCanEdit, useStaff } from '../session'
import { LANGUAGES, ago, date, money, nameOf, number, plural } from '../texts'
import type { TJournalRow, TTrainerCard } from '../types'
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
import { CheckBadge } from './Trainers'

const TABS = {
	profile: 'Анкета',
	students: 'Ученики',
	programs: 'Программы',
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
			{tab === 'journal' && <TrainerJournal id={id} />}
			{tab === 'profile' && (
				<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'>
					<Profile trainer={trainer} />
					<div className='grid gap-4'>
						<Check trainer={trainer} />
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
	const document = fileUrl(info?.educationCertificate)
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
									['Образование', info.education || 'не указано'],
									[
										'Языки занятий',
										info.languages.map(language => LANGUAGES[language]).join(', ') || 'не указаны'
									]
								] as [string, string][])
							: []),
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
					<Card title='Документы'>
						{document ? (
							<a
								href={document}
								target='_blank'
								rel='noreferrer'
								className='block'
							>
								<img
									src={document}
									alt='Документ об образовании. Нажмите, чтобы открыть полностью'
									loading='lazy'
									className='max-h-96 rounded-xl border border-line object-contain'
								/>
							</a>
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

type TOpen = 'APPROVED' | 'REJECTED' | 'NONE' | 'hide'

const Check = ({ trainer: { id, trainerInfo: info } }: { trainer: TTrainerCard }) => {
	const canEdit = useCanEdit('trainers')
	const [open, setOpen] = useState<TOpen | null>(null)
	const close = () => setOpen(null)
	const check = useAction(
		(value: { status: string; reason: string }) => put(`/trainers/${id}/check`, value),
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
			text: 'Документы и анкета в порядке. Тренер получит отметку «Проверен».',
			button: 'Подтвердить'
		},
		REJECTED: {
			title: 'Отклонить анкету?',
			text: 'Напишите, что нужно исправить. Эта причина предназначена для тренера, поэтому объясните её понятно.',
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
				{info.isHidden && <Badge tone='grey'>Не в каталоге</Badge>}
			</div>
			{info.checkedAt && (
				<p className='mb-3 text-sm text-ink-soft'>
					Последнее решение: {date(info.checkedAt)}
					{info.checkReason && `. Причина: ${info.checkReason}`}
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
					<Button onClick={() => setOpen('hide')}>
						{info.isHidden ? 'Вернуть в каталог' : 'Убрать из каталога'}
					</Button>
				</div>
			) : (
				<p className='text-ink-soft'>Проверяет тренеров модератор, админ или супер-админ.</p>
			)}
			{open && open !== 'hide' && (
				<ReasonDialog
					{...texts[open]}
					isDanger={open === 'REJECTED'}
					isBusy={check.isPending}
					onSubmit={reason => check.mutate({ status: open, reason })}
					onClose={close}
				/>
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
