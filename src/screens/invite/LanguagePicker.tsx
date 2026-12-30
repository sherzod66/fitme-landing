import clsx from 'clsx'
import { useTranslation } from 'react-i18next'

import { LANGUAGES } from '../../constants/nav'

/** Язык страниц, которые открывают по ссылке: меню сайта на них нет */
export default function LanguagePicker() {
	const { t, i18n } = useTranslation()
	return (
		<div
			role='group'
			aria-label={t('invite.language')}
			className='mb-10 flex justify-center gap-2'
		>
			{LANGUAGES.map(({ code, name }) => (
				<button
					key={code}
					type='button'
					aria-pressed={code === i18n.resolvedLanguage}
					onClick={() => i18n.changeLanguage(code)}
					className={clsx(
						'min-h-11 rounded-full px-4 text-sm transition-colors',
						code === i18n.resolvedLanguage
							? 'bg-ink-line text-white'
							: 'text-muted hover:text-white'
					)}
				>
					{name}
				</button>
			))}
		</div>
	)
}
