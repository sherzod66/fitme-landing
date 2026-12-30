import { isAxiosError } from 'axios'

export const cleanCode = (code = '') => code.replace(/[^A-Za-z0-9]/g, '').toUpperCase()

/** Сервер ответил, что такого кода нет */
export const isRefused = (error: unknown) => isAxiosError(error) && error.response?.status === 400

/** Код с ошибкой не станет верным со второй попытки */
export const retry = (count: number, error: unknown) =>
	count < 2 && !(isAxiosError(error) && error.response)
