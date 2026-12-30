import { axiosClassic } from '../api/axios'

export type TGym = {
	partner: string
	title: Partial<Record<'ru' | 'uz' | 'en', string>>
	today: number
	month: number
}

class GymService {
	async get(key: string) {
		return (await axiosClassic.post<TGym>('/gym', { key })).data
	}
	async addVisit(key: string, code: string) {
		return (await axiosClassic.post<{ name: string }>('/gym/visit', { key, code })).data
	}
}

export const gymService = new GymService()
