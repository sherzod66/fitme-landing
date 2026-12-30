import { useMutation } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'

import { ApiError, post } from '../api'
import type { TStaff } from '../types'
import { Button, Field, Logo } from '../ui'

export const SignIn = ({ onDone }: { onDone: (staff: TStaff) => void }) => {
	const [email, setEmail] = useState('')
	const [code, setCode] = useState('')
	const [isSent, setIsSent] = useState(false)
	const [wait, setWait] = useState(0)

	useEffect(() => {
		if (wait <= 0) return
		const timer = setTimeout(() => setWait(wait - 1), 1000)
		return () => clearTimeout(timer)
	}, [wait])

	const send = useMutation({
		mutationFn: () => post<{ resendIn: number }>('/auth/code', { email: email.trim() }),
		onSuccess: ({ resendIn }) => {
			setIsSent(true)
			setWait(resendIn)
			setCode('')
			enter.reset()
		}
	})
	const enter = useMutation({
		mutationFn: (value: string) =>
			post<TStaff>('/auth/sign-in', { email: email.trim(), code: value }),
		onSuccess: onDone,
		onError: () => setCode('')
	})
	const submit = (event: FormEvent) => {
		event.preventDefault()
		if (!isSent) send.mutate()
		else if (code.length === 6 && !enter.isPending) enter.mutate(code)
	}

	const error = isSent ? enter.error : send.error
	const text = error && toText(error)

	return (
		<main className='grid min-h-[100dvh] place-items-center bg-ink p-4'>
			<form
				onSubmit={submit}
				className='grid w-full max-w-md gap-5 rounded-3xl bg-white p-6 md:p-8'
			>
				<Logo />
				<div>
					<h1>Вход для сотрудников</h1>
					<p className='mt-1 text-ink-soft'>
						{isSent
							? `Если адрес ${email.trim()} есть среди сотрудников, на него придёт код. Проверьте и папку «Спам».`
							: 'Введите рабочую почту, и мы отправим на неё код.'}
					</p>
				</div>
				{isSent ? (
					<Field label='Код из письма, 6 цифр'>
						{id => (
							<input
								id={id}
								autoFocus
								inputMode='numeric'
								autoComplete='one-time-code'
								maxLength={6}
								value={code}
								onChange={event => {
									const value = event.target.value.replace(/\D/g, '')
									setCode(value)
									// Последняя цифра введена: кнопку нажимать не нужно
									if (value.length === 6 && !enter.isPending) enter.mutate(value)
								}}
								className='input text-center text-2xl font-bold tracking-[0.4em] md:text-2xl'
							/>
						)}
					</Field>
				) : (
					<Field label='Почта'>
						{id => (
							<input
								id={id}
								autoFocus
								type='email'
								required
								autoComplete='username'
								value={email}
								onChange={event => setEmail(event.target.value)}
								className='input'
							/>
						)}
					</Field>
				)}
				{text && (
					<p
						role='alert'
						className='text-accent-deep'
					>
						{text}
					</p>
				)}
				<Button
					type='submit'
					look='main'
					isBusy={send.isPending || enter.isPending}
					disabled={isSent && code.length < 6}
				>
					{isSent ? 'Войти' : 'Получить код'}
				</Button>
				{isSent && (
					<div className='flex flex-wrap justify-between gap-2 text-sm font-medium'>
						<button
							type='button'
							onClick={() => setIsSent(false)}
							className='py-1 text-ink-soft hover:text-ink'
						>
							Другая почта
						</button>
						<button
							type='button'
							disabled={wait > 0 || send.isPending}
							onClick={() => send.mutate()}
							className='py-1 tabular-nums disabled:text-ink-soft'
						>
							{wait > 0 ? `Новый код через ${wait} с` : 'Отправить новый код'}
						</button>
					</div>
				)}
				<p className='flex gap-3 rounded-2xl bg-ground p-4 text-sm text-ink-soft'>
					<Lock
						size={18}
						className='shrink-0'
					/>
					О входе с нового устройства сразу узнаёт супер-админ. После пяти неверных кодов вход
					закрывается на 15 минут.
				</p>
			</form>
		</main>
	)
}

const toText = (error: Error) => {
	if (!(error instanceof ApiError)) return error.message
	const { retryIn, attemptsLeft } = error.data
	if (retryIn)
		return `Вход закрыт после пяти неверных кодов. Попробуйте через ${Math.ceil(retryIn / 60)} мин.`
	return attemptsLeft && attemptsLeft < 3
		? `${error.message} Осталось попыток: ${attemptsLeft}.`
		: error.message
}
