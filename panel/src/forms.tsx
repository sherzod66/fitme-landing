import clsx from 'clsx'
import { ImagePlus } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import toast from 'react-hot-toast'

import { fileUrl, uploadFile } from './api'
import { LANGUAGES } from './texts'
import type { TLanguage, TText } from './types'
import { Badge, Button } from './ui'

const CODES = Object.keys(LANGUAGES) as TLanguage[]

export type TFullText = Record<TLanguage, string>
export const fullText = (text?: TText | null): TFullText => ({
	ru: text?.ru ?? '',
	uz: text?.uz ?? '',
	en: text?.en ?? ''
})
export const isNamed = ({ ru, uz }: TFullText) => !!ru.trim() && !!uz.trim()

/** Один текст на трёх языках рядом: так сразу видно, где перевода нет */
export const TextField = ({
	label,
	hint,
	value,
	isRequired,
	isFull,
	rows,
	maxLength = 5000,
	isUrl,
	onChange
}: {
	label: string
	hint?: string
	value: TFullText
	isRequired?: boolean
	/** Обязательны все три языка */
	isFull?: boolean
	/** Больше нуля: поле в несколько строк */
	rows?: number
	maxLength?: number
	isUrl?: boolean
	onChange: (value: TFullText) => void
}) => (
	<fieldset className='min-w-0'>
		<legend className='mb-1.5 text-sm font-semibold'>{label}</legend>
		{hint && <p className='mb-2 text-sm text-ink-soft'>{hint}</p>}
		<div className='grid gap-2 md:grid-cols-3'>
			{CODES.map(code => {
				const props = {
					lang: code,
					value: value[code],
					maxLength,
					required: isFull || (isRequired && code !== 'en'),
					className: 'input',
					onChange: ({ target }: { target: { value: string } }) =>
						onChange({ ...value, [code]: target.value })
				}
				return (
					<label key={code}>
						<span className='mb-1 block text-[13px] text-ink-soft'>{LANGUAGES[code]}</span>
						{rows ? (
							<textarea
								{...props}
								rows={rows}
							/>
						) : (
							<input
								{...props}
								type={isUrl ? 'url' : 'text'}
							/>
						)}
					</label>
				)
			})}
		</div>
	</fieldset>
)

export const PhotoField = ({
	label = 'Картинка',
	value,
	path,
	onChange
}: {
	label?: string
	value: string
	/** Куда загружать, если не в общие картинки */
	path?: string
	onChange: (value: string) => void
}) => {
	const [isBusy, setIsBusy] = useState(false)
	const src = fileUrl(value)
	const load = async (file?: File) => {
		if (!file) return
		setIsBusy(true)
		try {
			onChange(await uploadFile(file, path))
		} catch (error) {
			toast.error((error as Error).message)
		} finally {
			setIsBusy(false)
		}
	}
	return (
		<div>
			<p className='mb-1.5 text-sm font-semibold'>{label}</p>
			<div className='flex flex-wrap items-center gap-3'>
				{src && (
					<img
						src={src}
						alt=''
						className='h-24 w-32 rounded-xl bg-ground object-cover'
					/>
				)}
				<label
					className={clsx(
						'inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-ground focus-within:outline focus-within:outline-2 focus-within:outline-accent',
						isBusy && 'pointer-events-none opacity-50'
					)}
				>
					<ImagePlus size={18} />
					{isBusy ? 'Загружаем…' : src ? 'Заменить' : 'Выбрать картинку'}
					<input
						type='file'
						accept='image/jpeg,image/png,image/webp'
						disabled={isBusy}
						className='sr-only'
						onChange={event => {
							void load(event.target.files?.[0])
							event.target.value = ''
						}}
					/>
				</label>
				{src && <Button onClick={() => onChange('')}>Убрать</Button>}
			</div>
		</div>
	)
}

export const Check = ({
	value,
	onChange,
	children
}: {
	value: boolean
	onChange: (value: boolean) => void
	children: ReactNode
}) => (
	<label className='flex min-h-[42px] cursor-pointer items-center gap-3'>
		<input
			type='checkbox'
			checked={value}
			onChange={event => onChange(event.target.checked)}
			className='h-5 w-5 shrink-0 accent-accent'
		/>
		<span>{children}</span>
	</label>
)

export const Missing = ({ languages }: { languages: TLanguage[] }) =>
	languages.length ? (
		<span className='inline-flex flex-wrap gap-1 max-md:justify-end'>
			{languages.map(code => (
				<Badge
					key={code}
					tone='yellow'
				>
					нет: {LANGUAGES[code]}
				</Badge>
			))}
		</span>
	) : (
		<Badge tone='green'>На трёх языках</Badge>
	)
