import { useTranslation } from 'react-i18next'

import CodePage from './invite/CodePage'

/** Страницы с таким адресом нет: вместо ошибки для разработчика показываем, куда идти дальше */
function NotFound() {
	const { t } = useTranslation()
	return (
		<CodePage
			pageTitle={t('notFound.pageTitle')}
			title={t('notFound.title')}
			text={t('notFound.text')}
			label=''
			steps={[]}
		/>
	)
}

export default NotFound
