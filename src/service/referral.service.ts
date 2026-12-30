import { axiosClassic } from '../api/axios'

export type TInvitation = {
	/** null: такого кода нет */
	name: string | null
	friendDays: number
}

class ReferralService {
	/** Кто приглашает и сколько дней в подарок. Сервер заодно считает открытия ссылки */
	async visit(code: string) {
		const { data } = await axiosClassic.post<TInvitation>('/referral/visit', { code })
		return data
	}
}

export const referralService = new ReferralService()
