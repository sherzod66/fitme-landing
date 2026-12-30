import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'

import { get } from './api'
import type { TCounters, TPage } from './types'

export const PAGE_SIZE = 25

/** Фильтр, поиск и страница живут в адресе: «Назад» возвращает к тому же списку */
export const useList = <F extends string>(firstFilter: F) => {
	const [params, setParams] = useSearchParams()
	const change = useCallback(
		(values: Record<string, string | undefined>) =>
			setParams(
				previous => {
					const next = new URLSearchParams(previous)
					if (!('page' in values)) next.delete('page')
					for (const [key, value] of Object.entries(values))
						if (value) next.set(key, value)
						else next.delete(key)
					return next
				},
				{ replace: true }
			),
		[setParams]
	)
	return {
		filter: (params.get('filter') as F | null) ?? firstFilter,
		searchTerm: params.get('search') ?? '',
		page: Math.max(1, Number(params.get('page')) || 1),
		param: (key: string) => params.get(key) ?? '',
		change
	}
}

export const usePage = <T, F extends string = never>(
	path: string,
	query: Record<string, string | undefined>,
	page: number
) =>
	useQuery({
		queryKey: [path, query, page],
		queryFn: () =>
			get<TPage<T, F>>(path, { ...query, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
		placeholderData: keepPreviousData
	})

/** Действие: после него все открытые списки и карточки берут свежие данные */
export const useAction = <T, R = unknown>(
	action: (value: T) => Promise<R>,
	done?: string,
	onDone?: (result: R) => void
) => {
	const client = useQueryClient()
	return useMutation({
		mutationFn: action,
		onSuccess: async result => {
			if (done) toast.success(done)
			onDone?.(result)
			await client.invalidateQueries({ predicate: query => query.queryKey[0] !== 'me' })
		},
		onError: error => toast.error(error.message)
	})
}

/** Числа у пунктов меню: обновляются сами раз в минуту */
export const useCounters = () =>
	useQuery({
		queryKey: ['/counters'],
		queryFn: () => get<TCounters>('/counters'),
		refetchInterval: 60_000
	}).data

export const useDelayed = <T>(value: T, delay = 350) => {
	const [delayed, setDelayed] = useState(value)
	useEffect(() => {
		const timer = setTimeout(() => setDelayed(value), delay)
		return () => clearTimeout(timer)
	}, [value, delay])
	return delayed
}
