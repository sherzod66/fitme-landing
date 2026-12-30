import { createContext, useContext } from 'react'

import type { TSection, TStaff } from './types'

export const StaffContext = createContext<TStaff | null>(null)

export const useStaff = () => {
	const staff = useContext(StaffContext)
	if (!staff) throw new Error('Сотрудник не вошёл')
	return staff
}
/** Можно ли в этом разделе что-то менять. Сервер проверяет это ещё раз сам */
export const useCanEdit = (section: TSection) => useStaff().rights[section] === 'full'
