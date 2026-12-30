import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { get } from '../api'
import { TextField, fullText } from '../forms'
import { LANGUAGES, SCREENS } from '../texts'
import type { TFullText, TLanguage, TReadyText } from '../types'
import { Field } from '../ui'

export type TPush = { title: TFullText; body: TFullText }
export const emptyPush = (): TPush => ({ title: fullText(), body: fullText() })
export const isFull = (text: TFullText) => Object.values(text).every(value => value.trim())
/** Телефон обрезает длинные уведомления, поэтому текст короткий */
const [TITLE, BODY] = [60, 200]

export const PushFields = ({
	value,
	withTemplates = true,
	onChange
}: {
	value: TPush
	withTemplates?: boolean
	onChange: (value: TPush) => void
}) => {
	const { data: templates } = useQuery({
		queryKey: ['/ready-texts', 'PUSH'],
		queryFn: () => get<TReadyText[]>('/ready-texts', { kind: 'PUSH' }),
		enabled: withTemplates
	})
	return (
		<div className='grid gap-5'>
			{!!templates?.length && (
				<select
					aria-label='Взять готовый шаблон'
					value=''
					onChange={({ target }) => {
						const template = templates.find(({ id }) => id === target.value)
						if (template?.kind === 'PUSH') onChange(template.content)
					}}
					className='input md:w-auto md:justify-self-start'
				>
					<option value=''>Взять готовый шаблон…</option>
					{templates.map(({ id, name }) => (
						<option
							key={id}
							value={id}
						>
							{name}
						</option>
					))}
				</select>
			)}
			<TextField
				label='Заголовок'
				isFull
				maxLength={TITLE}
				value={value.title}
				onChange={title => onChange({ ...value, title })}
			/>
			<TextField
				label='Текст'
				hint='Каждый получит уведомление на языке своего приложения, поэтому нужны все три.'
				isFull
				rows={4}
				maxLength={BODY}
				value={value.body}
				onChange={body => onChange({ ...value, body })}
			/>
		</div>
	)
}

/** Так уведомление выглядит на экране телефона */
export const PushPreview = ({ title, body }: TPush) => {
	const [language, setLanguage] = useState<TLanguage>('ru')
	return (
		<div>
			<div
				role='group'
				aria-label='Язык примера'
				className='mb-2 flex gap-1'
			>
				{(Object.keys(LANGUAGES) as TLanguage[]).map(code => (
					<button
						key={code}
						type='button'
						aria-pressed={language === code}
						onClick={() => setLanguage(code)}
						className={`min-h-[36px] rounded-lg px-2.5 text-sm font-semibold ${
							language === code ? 'bg-ink text-white' : 'bg-ground hover:bg-line'
						}`}
					>
						{LANGUAGES[code]}
					</button>
				))}
			</div>
			<div
				lang={language}
				className='flex gap-3 rounded-2xl bg-[#26262B] p-3 text-white'
			>
				<span className='grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white'>
					<img
						src='/logo.svg'
						alt='FIT.ME'
						className='h-6 w-auto'
					/>
				</span>
				<span className='min-w-0 break-words text-[15px]'>
					<b className='block'>{title[language] || 'Заголовок'}</b>
					{body[language] || 'Текст уведомления'}
				</span>
			</div>
		</div>
	)
}

export const ScreenSelect = ({
	value,
	onChange
}: {
	value: string
	onChange: (screen: string) => void
}) => (
	<Field label='Что откроется по нажатию'>
		{id => (
			<select
				id={id}
				value={value}
				onChange={({ target }) => onChange(target.value)}
				className='input'
			>
				{Object.entries(SCREENS).map(([code, text]) => (
					<option
						key={code}
						value={code}
					>
						{text}
					</option>
				))}
			</select>
		)}
	</Field>
)
