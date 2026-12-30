import { useQuery } from '@tanstack/react-query'
import { useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { get, post, put } from '../api'
import { NutritionForm } from '../builder/Nutrition'
import { ProgramForm } from '../builder/Program'
import { LeaveGuard } from '../builder/shared'
import { useAction } from '../hooks'
import { useCanEdit } from '../session'
import { nameOf } from '../texts'
import type { TNutritionContent, TPlanKind, TProgramContent } from '../types'
import { Notice, PageHead, Skeleton } from '../ui'

/** Составляет новую программу или план питания FIT.ME либо меняет готовые */
export const Builder = () => {
	const { kind: name, id } = useParams()
	const kind: TPlanKind = name === 'nutrition' ? 'nutrition' : 'workout'
	return (
		<Editor
			key={`${kind}-${id}`}
			kind={kind}
			id={id}
		/>
	)
}

const Editor = ({ kind, id }: { kind: TPlanKind; id?: string }) => {
	const navigate = useNavigate()
	const canEdit = useCanEdit('programs')
	const isChanged = useRef(false)
	const isDirty = useCallback(() => isChanged.current, [])
	const onChange = useCallback(() => {
		isChanged.current = true
	}, [])
	const isWorkout = kind === 'workout'
	const { data, error } = useQuery({
		queryKey: ['content', kind, id],
		queryFn: () => get<TProgramContent | TNutritionContent>(`/plans/${kind}/${id}/content`),
		enabled: !!id && canEdit,
		// Форма заполняется один раз и только свежими данными
		gcTime: 0,
		staleTime: Infinity,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false
	})
	const save = useAction(
		(body: unknown) =>
			id
				? put<{ id: string }>(`/plans/${kind}/${id}/content`, body)
				: post<{ id: string }>(`/plans/${kind}`, body),
		id ? 'Сохранено' : 'Сохранено в черновиках. Опубликовать можно на этой странице.',
		saved => {
			isChanged.current = false
			navigate(`/plans/${kind}/${saved.id}`, { replace: true })
		}
	)
	const title = data && nameOf('title' in data ? data.title : data.name)
	const head = (
		<PageHead
			title={id ? (title ?? '') : isWorkout ? 'Новая программа' : 'Новый план питания'}
			back={
				id
					? { to: `/plans/${kind}/${id}`, text: 'К описанию' }
					: {
							to: `/plans/${kind}`,
							text: isWorkout ? 'Программы тренировок' : 'Планы питания'
						}
			}
			hint={
				id
					? isWorkout
						? 'Изменения сразу увидят и те, кто уже добавил программу. Их результаты сохранятся.'
						: 'Изменения сразу увидят и те, кто уже добавил план.'
					: `Сначала сохранится как черновик: в каталоге ${isWorkout ? 'её' : 'его'} не увидят, пока вы не опубликуете.`
			}
		/>
	)
	if (!canEdit || error)
		return (
			<>
				{head}
				<Notice>{error?.message ?? 'Программы меняет модератор, админ или супер-админ.'}</Notice>
			</>
		)
	if (id && !data) return <Skeleton />
	const props = { isBusy: save.isPending, onChange, onSave: save.mutate }
	return (
		<>
			{head}
			{isWorkout ? (
				<ProgramForm
					plan={data as TProgramContent | undefined}
					{...props}
				/>
			) : (
				<NutritionForm
					plan={data as TNutritionContent | undefined}
					{...props}
				/>
			)}
			<LeaveGuard isDirty={isDirty} />
		</>
	)
}
