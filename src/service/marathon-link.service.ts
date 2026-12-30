import { axiosClassic } from '../api/axios'

type TTexts = Partial<Record<'ru' | 'uz' | 'en', string>>

export type TMarathonPage = {
	name: TTexts
	about: TTexts | null
	image: string | null
	isFitMe: boolean
	phase: string
	startsAt: string
	joinUntil: string
	days: number
	/** Самая низкая цена с учётом скидки за раннюю запись */
	price: number
	hasPrices: boolean
	left: number | null
	owner: { name: string; avatar: string | null } | null
	/** Бесплатный интенсив, который можно попробовать до оплаты */
	intensive: { code: string; startsAt: string; days: number } | null
}

class MarathonLinkService {
	async get(code: string) {
		const { data } = await axiosClassic.get<TMarathonPage>(`/marathons/code/${code}`, {
			// Организатор видит, сколько людей открыли его страницу
			params: { visit: 1 }
		})
		return data
	}
}

export const marathonLinkService = new MarathonLinkService()
