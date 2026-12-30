import { axiosClassic } from '../api/axios'

export type TPlanLink = {
	kind: 'workout' | 'nutrition'
	title: Partial<Record<'ru' | 'uz' | 'en', string>>
	weeks: number | null
	trainer: string | null
}

class PlanLinkService {
	async get(code: string) {
		const { data } = await axiosClassic.get<TPlanLink>(`/publishing/link/${code}`)
		return data
	}
}

export const planLinkService = new PlanLinkService()
