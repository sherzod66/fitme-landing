import type { TStaff } from './types'

const API: string = import.meta.env.VITE_PUBLIC_API_URL
/** Картинки лежат на том же сервере, но не под /api */
const FILES = API.replace(/\/api\/?$/, '/uploads')

export const fileUrl = (path?: string | null) =>
	!path ? null : /^https?:/.test(path) ? path : FILES + path

/** Документы, голосовые и видео: ссылка с подписью, она действует два дня */
export const mediaUrl = (path: string) => API + path

/** Страница с 3D-фигурой. Её отдаёт сервер, в панели она открыта в отдельном окне */
export const techniquePage = `${API}/technique/viewer.html`

const MESSAGES: Record<string, string> = {
	'You have no rights': 'У вашей роли нет доступа к этому действию.',
	'Invalid OTP': 'Код не подходит. Проверьте последнее письмо или запросите новый код.',
	'Staff member already exists': 'Сотрудник с такой почтой уже есть.',
	'Change the role in the app first':
		'Этот сотрудник входит как главный администратор приложения. Сначала смените его роль в приложении.',
	'Administrator is changed in the app':
		'Это администратор приложения. Его аккаунт меняется только в самом приложении.',
	'Administrator cannot be deleted': 'Аккаунт администратора удалить нельзя.',
	'Subscription not found':
		'Подписка не найдена. Подписку, купленную через Apple, отменяет только сам человек.',
	'Only FIT.ME programs can be free': 'Бесплатными бывают только программы FIT.ME.',
	'Only FIT.ME programs can be edited': 'Программу тренера меняет сам тренер.',
	'Only FIT.ME programs can be published': 'Программы тренеров публикует сам тренер.',
	'Exercise not found': 'Одного из упражнений уже нет в базе. Уберите его и выберите другое.',
	'Product not found': 'Одного из продуктов уже нет в базе. Уберите его и выберите другой.',
	'Protein and fat take all the calories':
		'Белки и жиры вместе должны быть меньше 100%: остальное приходится на углеводы.',
	'FIT.ME account not found':
		'В приложении нет ни одного администратора, от чьего имени создать программу.',
	'Slots of the text are changed':
		'Вставки в двойных скобках нужно оставить такими же, как в исходном тексте.',
	'Image or video is required': 'Добавьте картинку на русском или видео.',
	'Only images and videos are allowed': 'Подходят картинки JPG, PNG, WebP и видео MP4.',
	'Time is in the past': 'Это время уже прошло. Выберите другое.',
	'Quiet hours': 'Ночью уведомления не отправляются. Выберите рабочее время.',
	'Task is already taken': 'Эту задачу уже взял другой сотрудник.',
	'Task is already closed': 'Эта задача уже закрыта.',
	'Task is closed by a decision':
		'Эта задача закроется сама, когда вы примете решение в карточке тренера или жалобы.',
	'Ticket is already closed': 'Это обращение уже закрыто.',
	'Staff member cannot do it': 'У этого сотрудника нет прав на такую работу.',
	'Rule does nothing': 'Добавьте уведомление или задачу: сейчас правило ничего не делает.',
	'Title and text are required': 'Заполните и заголовок, и текст уведомления.',
	'Working hours are not valid': 'Рабочий день должен начинаться раньше, чем заканчиваться.',
	'Mailing is already sent': 'Рассылка уже отправляется или отправлена, менять её нельзя.',
	'Text is required': 'Заполните текст.',
	'Uzbek title is required': 'Сначала заполните название на узбекском.',
	'Name is required': 'Заполните название на русском и узбекском.',
	'Nutrients exceed 100 g': 'Белков, жиров и углеводов вместе больше 100 г. Проверьте числа.',
	'Category is not empty': 'В категории ещё есть материалы. Сначала перенесите или удалите их.',
	'Category tree is too deep': 'Подкатегорию нельзя вложить в другую подкатегорию.',
	'Category not found': 'Выберите категорию.',
	'Phone number is not valid': 'Введите номер полностью, например +998 90 123 45 67.',
	'Only images are allowed': 'Подходят только картинки: JPG, PNG или WebP.',
	PART_IS_MANUAL: 'Payme возвращает только всю сумму. Часть переведите сами и отметьте это.',
	NOT_PAID: 'Этот платёж не оплачен, возвращать нечего.',
	REFUND_BY_APPLE: 'Деньги за покупку на iPhone возвращает только Apple.',
	WRONG_AMOUNT: 'Проверьте сумму: она больше, чем осталось вернуть.',
	REFUND_REPEATED: 'Деньги по этому платежу уже возвращают.',
	ALREADY_DECIDED: 'Решение уже принято: другим сотрудником или самим автором. Обновите страницу.',
	PRICE_LIMITS: 'Наименьшая цена программы больше наибольшей. Проверьте оба поля.',
	BALANCE_CHANGED:
		'Сумма к выплате изменилась: появилась новая продажа или возврат. Закройте окно и проверьте её.',
	TARIFF_PRICE: 'Бесплатным может быть только первый тариф. Укажите цену.',
	TARIFF_LAST: 'Хотя бы один тариф Premium должен оставаться в продаже.',
	TARIFF_APPLE: 'Номер покупки в App Store у этого тарифа менять нельзя.',
	TARIFF_APPLE_USED: 'Этот номер покупки уже есть у другого тарифа.',
	PROMO_EXISTS: 'Такой код уже есть. Придумайте другой.',
	PROMO_DATE: 'Этот день уже прошёл. Выберите другой.',
	MARATHON_NOT_READY: 'Марафон ещё не готов: посмотрите, чего не хватает.',
	INTENSIVE_LATE:
		'До старта осталось слишком мало дней: интенсив не успеет закончиться до конца записи.',
	INTENSIVE_FREE: 'Интенсив собирают только перед платным марафоном.',
	MARATHON_CLOSED: 'Так сделать уже нельзя: запись закрыта или марафон завершён.',
	MARATHON_FULL: 'В этом пакете не осталось мест.',
	MARATHON_RUNNING: 'Марафон уже идёт, это действие больше недоступно.',
	MARATHON_NO_TEAMS: 'В этом марафоне нет команд.',
	MARATHON_PLACES: 'Мест не может быть меньше, чем участников уже записалось.',
	MARATHON_TOO_MANY: 'В про-марафоне тренера не больше 50 мест на все пакеты вместе.',
	MARATHON_DATE: 'День старта должен быть в будущем.',
	MARATHON_NOT_DRAFT: 'Удалить можно только черновик. Открытый марафон отменяют.',
	ALREADY_JOINED: 'Этот человек уже участвует.',
	REPORT_COMMENT: 'Напишите участнику, что исправить.',
	POST_EMPTY: 'Добавьте текст или картинку.',
	AD_DATES: 'Проверьте дни: первый день должен быть раньше последнего.',
	AD_PAID_LATER: 'День оплаты ещё не наступил.',
	AD_NO_COST: 'Укажите, сколько заплатил партнёр.',
	AD_NO_IMAGE: 'Для карусели нужна картинка.',
	AD_NOT_APPROVED: 'Сначала это нужно утвердить.',
	AD_OVER: 'Последний день уже прошёл. Сначала измените дни.',
	AD_HAS_RESULTS: 'Этим уже воспользовались или за это заплатили, поэтому удалить нельзя.',
	AD_PARTNER_BUSY: 'У партнёра есть кампании или бонусы, поэтому удалить его нельзя.',
	BONUS_NOT_GYM: 'Пропуск бывает только у зала.',
	BONUS_NO_CODE: 'Укажите промокод.',
	BONUS_WAY_USED:
		'Этим бонусом уже воспользовались, поэтому способ менять нельзя. Создайте новый бонус.',
	REFERRAL_CHECKED: 'Это приглашение уже проверил другой сотрудник.',
	PRICE_REPEATED: 'Одна и та же цена или один и тот же номер покупки указаны дважды.',
	AI_OFF: 'ИИ на этом сервере не подключён. Выберите вид движения сами.',
	TECHNIQUE_INVALID: 'Движение собрано с ошибкой. Выберите вид движения заново.',
	TECHNIQUE_PROBLEMS: 'Фигура не может выполнить такое движение. Поправьте параметры.',
	TECHNIQUE_STEPS: 'Добавьте шаги и заполните «Что делать» на русском и узбекском.',
	'File too large': 'Файл слишком большой: картинка до 10 МБ, видео до 50 МБ.'
}

export class ApiError extends Error {
	constructor(
		public status: number,
		public code: string,
		public data: { code?: string; retryIn?: number; attemptsLeft?: number } = {}
	) {
		super(
			data.code === 'REFUND_FAILED'
				? `Банк не вернул деньги. Его ответ: ${code}`
				: toText(status, code)
		)
	}
}

const toText = (status: number, code: string) => {
	if (MESSAGES[code]) return MESSAGES[code]
	if (status === 0) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
	if (status === 403) return MESSAGES['You have no rights']
	if (status === 404) return 'Не найдено. Возможно, это уже удалили.'
	if (status === 429) return 'Слишком много попыток. Подождите немного и попробуйте снова.'
	if (status === 400) return 'Проверьте, всё ли заполнено верно.'
	return 'Не получилось. Попробуйте ещё раз.'
}

let onSignedOut = () => {}
/** Сеанс закрыт: сервер ответил 401 на любой запрос */
export const setSignedOutHandler = (handler: () => void) => (onSignedOut = handler)

type TQuery = Record<string, string | number | undefined>

export const request = async <T>(
	method: string,
	path: string,
	{ body, query }: { body?: unknown; query?: TQuery } = {}
): Promise<T> => {
	const params = new URLSearchParams()
	for (const [key, value] of Object.entries(query ?? {}))
		if (value !== undefined && value !== '') params.set(key, String(value))
	const isFile = body instanceof FormData
	let response: Response
	try {
		response = await fetch(`${API}/panel${path}${params.size ? `?${params}` : ''}`, {
			method,
			credentials: 'include',
			headers: {
				'X-Panel': '1',
				...(body && !isFile ? { 'Content-Type': 'application/json' } : {})
			},
			body: isFile ? body : body ? JSON.stringify(body) : undefined
		})
	} catch {
		throw new ApiError(0, '')
	}
	const data = await response.json().catch(() => null)
	if (!response.ok) {
		if (response.status === 401) onSignedOut()
		const message = Array.isArray(data?.message) ? data.message[0] : data?.message
		const code = data?.code in MESSAGES ? data.code : message
		throw new ApiError(response.status, String(code ?? ''), data ?? {})
	}
	return data as T
}

export const get = <T>(path: string, query?: TQuery) => request<T>('GET', path, { query })
export const post = <T>(path: string, body?: unknown) => request<T>('POST', path, { body })
export const put = <T>(path: string, body?: unknown) => request<T>('PUT', path, { body })
export const patch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body })
export const remove = <T>(path: string) => request<T>('DELETE', path)

export const uploadFile = async (file: File, path = '/photo') => {
	const body = new FormData()
	body.append('file', file)
	return (await post<{ url: string }>(path, body)).url
}

export const getMe = () => get<TStaff>('/auth/me')
