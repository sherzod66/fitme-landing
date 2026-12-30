import { fileUrl } from '../api'
import type { TAdPlaceName, TLanguage, TText } from '../types'

const MARKS: Record<TLanguage, string> = {
	ru: 'РЕКЛАМА · ПАРТНЁР',
	uz: 'REKLAMA · HAMKOR',
	en: 'AD · PARTNER'
}
const COPY: Record<TLanguage, string> = { ru: 'Скопировать', uz: 'Nusxa oliş', en: 'Copy' }

/** Та же карточка, что в приложении: картинка, пометка, партнёр, текст и промокод */
export const Preview = ({
	campaign: { place, title, text, image, partner, promoCode },
	language
}: {
	campaign: {
		place: TAdPlaceName
		title: TText
		text: TText
		image: TText | null
		partner: string
		promoCode: string
	}
	language: TLanguage
}) => {
	const picture = fileUrl(image?.[language] || image?.ru)
	const mark = MARKS[language]
	if (place === 'CAROUSEL')
		return (
			<div className='relative aspect-[1308/640] overflow-hidden rounded-2xl bg-ground'>
				{picture && (
					<img
						src={picture}
						alt={title[language] ?? ''}
						className='h-full w-full object-cover'
					/>
				)}
				<span className='absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white'>
					{mark}
				</span>
			</div>
		)
	return (
		<div className='overflow-hidden rounded-2xl border border-line'>
			{picture && (
				<img
					src={picture}
					alt=''
					className='aspect-[1308/640] w-full object-cover'
				/>
			)}
			<div className='grid gap-1 p-3'>
				<span className='text-[11px] font-semibold text-ink-soft'>{mark}</span>
				<b className='break-words'>{title[language]}</b>
				{text[language] && <span className='break-words text-sm'>{text[language]}</span>}
				<span className='text-sm text-ink-soft'>{partner}</span>
				{promoCode && (
					<span className='mt-1 flex items-center justify-between gap-2 rounded-lg bg-ground px-2 py-1.5 text-sm'>
						<b className='break-all'>{promoCode}</b>
						{COPY[language]}
					</span>
				)}
			</div>
		</div>
	)
}
