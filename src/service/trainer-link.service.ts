import { axiosClassic } from '../api/axios'

export type TTrainerService = {
	id: string
	name: string
	kind: 'COACHING' | 'PLAN' | 'TRAINING'
	isOnline: boolean
	weeks: number | null
	minutes: number | null
	sessions: number | null
	price: number
}
export type TTrainerPage = {
	name: string
	avatar: string | null
	isChecked: boolean
	fields: string[]
	speciality: string | null
	city: Partial<Record<'ru' | 'uz' | 'en', string>> | null
	description: string | null
	services: TTrainerService[]
}

class TrainerLinkService {
	async get(slug: string) {
		const { data } = await axiosClassic.get<TTrainerPage>(`/trainer-link/${slug}`)
		return data
	}
}

export const trainerLinkService = new TrainerLinkService()
