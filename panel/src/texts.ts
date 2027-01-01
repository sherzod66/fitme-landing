import type {
	TCheck,
	TContact,
	TCookingWay,
	TDecision,
	TFormPart,
	TInviteStatus,
	TJournalRow,
	TLanguage,
	TLevel,
	TPaymentStatus,
	TPosition,
	TPremiumSource,
	TProductKind,
	TRole,
	TSection,
	TTaskResult,
	TText,
	TTopic,
	TTrainerField,
	TTrainerTariff
} from './types'

export const POSITIONS: Record<TPosition, string> = {
	SUPER_ADMIN: 'Супер-админ',
	ADMIN: 'Админ',
	MODERATOR: 'Модератор',
	COORDINATOR: 'Координатор',
	FINANCE: 'Финансы'
}
export const POSITION_HINTS: Record<TPosition, string> = {
	SUPER_ADMIN: 'Владелец: доступно всё, в том числе цены и права сотрудников',
	ADMIN: 'Ведёт людей, тренеров, программы и рекламу. Цены не меняет',
	MODERATOR: 'Проверяет тренеров, программы и базы. Платежей не видит',
	COORDINATOR: 'Отвечает в поддержке, звонит людям, помогает тренерам',
	FINANCE: 'Работает с платежами и выплатами'
}
export const SECTION_NAMES: Record<TSection, string> = {
	staff: 'Сотрудники и доступы',
	users: 'Пользователи',
	trainers: 'Тренеры и проверка',
	programs: 'Программы и базы',
	marathons: 'Марафоны',
	payments: 'Платежи и выплаты',
	tariffs: 'Тарифы Premium и тренеров',
	challenges: 'Premium Challenge',
	promo: 'Промокоды',
	invites: 'Приглашения друзей',
	ads: 'Реклама и партнёры',
	crm: 'Задачи и обращения',
	mailings: 'Рассылки и правила',
	settings: 'Настройки',
	journal: 'Журнал'
}
export const LEVELS: Record<TLevel, string> = { full: 'полный', view: 'просмотр', none: 'нет' }
export const ROLES: Record<TRole, string> = {
	USER: 'Спортсмен',
	TRAINER: 'Тренер',
	ADMIN: 'Администратор приложения',
	SUPERADMIN: 'Главный администратор приложения'
}
export const SOURCES: Record<TPremiumSource, string> = {
	PAYME: 'Payme',
	OCTO: 'Visa или Mastercard',
	APPLE: 'Apple',
	ADMIN: 'выдан сотрудником',
	ONBOARDING: 'подарок за знакомство',
	REFERRAL: 'за приглашение друга',
	MARATHON: 'за марафон',
	CHALLENGE: 'за челлендж',
	OTHER: 'источник неизвестен'
}
export const CHECKS: Record<TCheck, string> = {
	NONE: 'Не проверен',
	WAITING: 'Ждёт проверки',
	APPROVED: 'Проверен',
	REJECTED: 'Отклонён'
}
export const LANGUAGES: Record<TLanguage, string> = {
	ru: 'Русский',
	uz: 'Özbekça',
	en: 'English'
}
export const GOALS: Record<string, string> = {
	LOSE: 'Снизить вес',
	GAIN: 'Набрать мышечную массу',
	MAINTAIN: 'Поддерживать форму',
	STRENGTH: 'Стать сильнее и выносливее'
}
/** Где человек видит текст */
export const PLACES = {
	SIGN_IN: 'Вход и анкета',
	HELP: 'Знакомство с FIT.ME',
	HOME: 'Главный экран и каталоги',
	WORKOUT: 'Тренировки',
	NUTRITION: 'Питание',
	PROFILE: 'Профиль',
	STUDENTS: 'Тренер и ученики',
	MANAGE: 'Управление',
	PAYMENT: 'Оплата',
	COMMON: 'Разные экраны'
}
export const LEVEL_NAMES: Record<string, string> = {
	NEWBIE: 'Начинающий',
	EXPERIENCED: 'Средний',
	ADVANCED: 'Продвинутый'
}
export const COMPLAINT_REASONS: Record<string, string> = {
	RUDE: 'Грубость',
	DANGEROUS: 'Опасные советы',
	SPAM: 'Спам',
	PAY_OUTSIDE: 'Просит платить мимо приложения',
	WRONG_CONTENT: 'Неверное содержание',
	NO_ANSWER: 'Не отвечает больше двух дней',
	OTHER: 'Другое'
}

export const DECISIONS: Record<TDecision, { button: string; text: string; done: string }> = {
	EXTENDED: {
		button: 'Продлить занятия бесплатно',
		text: 'Срок занятий с тренером увеличится, доплачивать никому не нужно. Ученик и тренер получат уведомление.',
		done: 'Занятия продлены бесплатно'
	},
	STOPPED: {
		button: 'Остановить занятия',
		text: 'Тренер сразу потеряет доступ к данным ученика. Деньги сами не вернутся: возврат оформляют отдельно, в карточке платежа.',
		done: 'Занятия остановлены'
	},
	SOLVED: {
		button: 'Отметить разобранной',
		text: 'Меры уже приняты: например, вы поговорили с тренером или скрыли программу.',
		done: 'Жалоба разобрана'
	},
	DECLINED: {
		button: 'Отклонить жалобу',
		text: 'Нарушения нет. Объясните автору, почему вы так решили.',
		done: 'Нарушение не подтвердилось'
	}
}
export const REVIEW_TAGS: Record<string, string> = {
	ATTENTIVE: 'внимательный',
	CLEAR_PLANS: 'понятные планы',
	FAST_ANSWERS: 'быстро отвечает',
	HAS_RESULT: 'есть результат',
	CLEAR_EXERCISES: 'понятные упражнения',
	RIGHT_LOAD: 'нагрузка по силам',
	EASY_FOOD: 'простые блюда'
}

export const TOPICS: Record<TTopic, string> = {
	PAYMENT: 'Оплата и Premium',
	ACCOUNT: 'Вход и профиль',
	WORKOUT: 'Тренировки',
	NUTRITION: 'Питание',
	TRAINER: 'Тренер',
	OTHER: 'Другое'
}
export const TASK_RESULTS: Record<TTaskResult, string> = {
	SOLVED: 'Вопрос решён',
	REFUSED: 'Человек отказался',
	NO_ANSWER: 'Связаться не удалось',
	NOT_NEEDED: 'Уже неактуально'
}
export const CONTACTS: Record<TContact, string> = {
	CALLED: 'Поговорили по телефону',
	NO_ANSWER: 'Не дозвонились',
	WROTE: 'Написали'
}
/** Что открывает уведомление */
export const SCREENS: Record<string, string> = {
	HOME: 'Главный экран',
	WORKOUT_LAYOUT: 'Тренировки',
	NUTRITION_LAYOUT: 'Питание',
	BILLING: 'Оплаты и чеки',
	ONBOARDING: 'Знакомство с FIT.ME',
	MY_TRAINER: 'Мой тренер',
	WEEKS: 'Анализ по неделям',
	ACHIEVEMENTS: 'Достижения',
	LEAGUE: 'Лиги'
}
/** Когда срабатывает правило. {n} — число дней */
export const TRIGGERS: Record<string, { name: string; when: (days: number) => string }> = {
	NEW_NO_FOOD: {
		name: 'Новый человек не записал еду',
		when: n => `Прошло ${days(n)} после регистрации, а в дневнике питания пусто`
	},
	NEW_NO_WORKOUT: {
		name: 'Новый человек не тренировался',
		when: n => `Прошло ${days(n)} после регистрации, а тренировок нет`
	},
	FOOD_STOPPED: {
		name: 'Перестал записывать питание',
		when: n => `${days(n)} подряд без записей о питании`
	},
	WORKOUT_STOPPED: {
		name: 'Перестал тренироваться',
		when: n => `Прошло ${days(n)} после последней тренировки`
	},
	WEEK_SUMMARY: {
		name: 'Итоги недели',
		when: n =>
			n
				? `Прошло ${days(n)} после начала новой недели, а на прошлой были тренировки или записи о еде`
				: 'Началась новая неделя, а на прошлой были тренировки или записи о еде'
	},
	WEEK_GOAL_LEFT: {
		name: 'Недельная цель ещё не выполнена',
		when: n => `До конца недели ${days(n)}, цель по тренировкам не выполнена, но успеть ещё можно`
	},
	ONBOARDING_STUCK: {
		name: 'Остановился на чек-листе',
		when: n => `${days(n)} нет новых шагов в знакомстве с FIT.ME`
	},
	PAYMENT_FAILED: {
		name: 'Оплата не прошла',
		when: n => (n ? `Оплата не прошла, и за ${days(n)} человек её не повторил` : 'Оплата не прошла')
	},
	PAYER_LOST: {
		name: 'Платит, но не заходит',
		when: n => `Premium оплачен, а приложение не открывали ${days(n)}`
	},
	FREE_ACTIVE: {
		name: 'Активен без Premium',
		when: n => `Дневник заполнен ${days(n)} за последние две недели, Premium ещё не было`
	},
	PREMIUM_ENDING: {
		name: 'Premium скоро закончится',
		when: n => `До конца Premium ${days(n)}, автопродления нет`
	},
	PREMIUM_ENDED: {
		name: 'Premium закончился',
		when: n => `Прошло ${days(n)} после окончания Premium`
	},
	TRAINER_NO_STUDENTS: {
		name: 'Тренер без учеников',
		when: n => `Прошло ${days(n)} после проверки тренера, а учеников нет`
	},
	TRAINER_NO_PROGRAMS: {
		name: 'Тренер без программ',
		when: n => `Прошло ${days(n)} после проверки тренера, а программ в каталоге нет`
	}
}

export const PAYMENTS: Record<TPaymentStatus, string> = {
	PENDING: 'Ждём банк',
	SUCCESS: 'Оплачен',
	FAILED: 'Не прошёл',
	CANCELED: 'Отменён',
	REFUNDED: 'Деньги возвращены'
}
export const PRODUCTS: Record<TProductKind, string> = {
	SUBSCRIPTION: 'Premium',
	WORKOUT_PLAN: 'Программа тренировок',
	NUTRITION_PLAN: 'План питания',
	COACHING: 'Услуга тренера',
	TRAINER_TARIFF: 'Тариф тренера',
	MARATHON: 'Участие в марафоне'
}
export const FORM_PARTS: Record<TFormPart, string> = {
	MAIN: 'Основные данные',
	EXPERIENCE: 'Опыт и образование',
	ABOUT: 'О себе',
	SERVICES: 'Услуги и цены'
}
export const FIELDS: Record<TTrainerField, string> = {
	WEIGHT_LOSS: 'похудение',
	MASS: 'набор массы',
	STRENGTH: 'сила',
	GLUTES: 'ягодицы',
	NUTRITION: 'питание',
	POSTPARTUM: 'после родов',
	REHAB: 'реабилитация',
	POSTURE: 'осанка',
	STRETCHING: 'растяжка',
	FUNCTIONAL: 'функциональный тренинг'
}
export const INVITES: Record<TInviteStatus, string> = {
	REGISTERED: 'Ещё не оплатил',
	REVIEW: 'Ждёт проверки',
	REWARDED: 'Награда начислена',
	LIMIT: 'Награды за месяц закончились',
	REJECTED: 'Отклонено',
	REFUNDED: 'Оплату вернули'
}

const ACTIONS: Record<string, string> = {
	'staff.create': 'Добавлен сотрудник',
	'staff.update': 'Изменена карточка сотрудника',
	'staff.enable': 'Доступ сотрудника включён',
	'staff.disable': 'Доступ сотрудника отключён',
	'staff.reset': 'Вход сотрудника сброшен',
	'staff.signIn': 'Вход в панель',
	'staff.newDevice': 'Вход в панель с нового устройства',
	'staff.locked': 'Вход закрыт на 15 минут после пяти неверных кодов',
	'premium.grant': 'Выдан Premium',
	'premium.close': 'Закрыт Premium',
	'premium.stopRenewal': 'Отключено автопродление',
	'user.block': 'Аккаунт заблокирован',
	'user.unblock': 'Аккаунт разблокирован',
	'user.role': 'Изменена роль',
	'user.remove': 'Аккаунт удалён по просьбе человека',
	'trainer.approve': 'Тренер проверен',
	'trainer.reject': 'Анкета тренера отклонена',
	'trainer.uncheck': 'Снята отметка «Проверен»',
	'trainer.hide': 'Тренер убран из каталога',
	'trainer.show': 'Тренер возвращён в каталог',
	'trainer.tariff': 'Сменён тариф тренера',
	'tariff.update': 'Изменён тариф тренеров',
	'premium-tariff.update': 'Изменён тариф Premium',
	'premium-tariff.create': 'Создан тариф Premium',
	'premium-tier.update': 'Изменён состав тарифа Premium',
	'challenge.settings': 'Изменены условия челленджа',
	'league.settings': 'Изменены настройки лиг',
	'challenge.pass': 'Челлендж засчитан',
	'challenge.fail': 'Челлендж не засчитан',
	'challenge.restore': 'Premium возвращён после челленджа',
	'plan.free': 'Открыта без подписки',
	'plan.premium': 'Доступ только с Premium',
	'plan.publish': 'Публикация в каталоге',
	'plan.approve': 'Программа тренера одобрена',
	'plan.reject': 'Программа тренера отклонена',
	'plan.draft': 'Возврат в черновики',
	'plan.hide': 'Скрытие из каталога',
	'plan.show': 'Возврат в каталог',
	'plan.texts': 'Изменены тексты',
	'plan.create': 'Составление',
	'plan.update': 'Изменён состав',
	'ad.create': 'Добавлена карточка FIT.ME',
	'ad.update': 'Изменена карточка FIT.ME',
	'ad.remove': 'Удалена карточка FIT.ME',
	'campaign.create': 'Создана рекламная кампания',
	'campaign.update': 'Изменена рекламная кампания',
	'campaign.approve': 'Утверждена рекламная кампания',
	'campaign.pause': 'Рекламная кампания на паузе',
	'campaign.resume': 'Продолжен показ рекламы',
	'campaign.remove': 'Удалена рекламная кампания',
	'partner.create': 'Добавлен партнёр',
	'partner.update': 'Изменены данные партнёра',
	'partner.remove': 'Удалён партнёр',
	'bonus.create': 'Создан бонус партнёра',
	'bonus.update': 'Изменён бонус партнёра',
	'bonus.approve': 'Утверждён бонус партнёра',
	'bonus.pause': 'Бонус партнёра на паузе',
	'bonus.resume': 'Бонус партнёра снова открыт',
	'bonus.key': 'Заменена ссылка зала',
	'bonus.remove': 'Удалён бонус партнёра',
	'ad-place.update': 'Настроено место показа рекламы',
	'text.update': 'Исправлен текст приложения',
	'text.reset': 'Возвращён исходный текст',
	'material.create': 'Добавление',
	'material.update': 'Изменение',
	'material.remove': 'Удаление',
	'technique.draft': 'Сохранён черновик 3D-техники',
	'technique.publish': '3D-техника проверена и показана людям',
	'technique.remove': 'Убрана 3D-техника',
	'technique.base': 'Подставлены готовые 3D-техники как черновики',
	'materials.translate': 'Загружен перевод материалов',
	'task.done': 'Закрыта задача о клиенте',
	'ticket.close': 'Закрыто обращение',
	'rule.create': 'Добавлено правило',
	'rule.update': 'Изменено правило',
	'rule.on': 'Правило включено',
	'rule.off': 'Правило выключено',
	'rule.remove': 'Правило удалено',
	'mailing.send': 'Рассылка поставлена на отправку',
	'mailing.cancel': 'Отправка рассылки отменена',
	'mailing.remove': 'Черновик рассылки удалён',
	'readyText.create': 'Добавлен готовый текст',
	'readyText.update': 'Изменён готовый текст',
	'readyText.remove': 'Удалён готовый текст',
	'settings.team': 'Изменены сроки и рабочее время',
	'payment.refund': 'Возвращены деньги',
	'payout.create': 'Выплата тренеру',
	'payout.details': 'Открыты реквизиты тренера',
	'payments.settings': 'Изменены правила оплаты',
	'promo.create': 'Создан промокод',
	'promo.on': 'Промокод включён',
	'promo.off': 'Промокод выключен',
	'referral.approve': 'Приглашение подтверждено',
	'referral.reject': 'Приглашение отклонено',
	'review.approve': 'Отзыв опубликован',
	'review.reject': 'Отзыв отклонён',
	'result.approve': 'Результат ученика опубликован',
	'result.reject': 'Результат ученика отклонён',
	'complaint.chat': 'Открыта переписка по жалобе',
	'complaint.decide': 'Решение по жалобе',
	'complaint.resolve': 'Жалоба разобрана',
	'complaint.reopen': 'Жалоба возвращена в работу',
	'complaint.erase': 'Удалена запись, на которую пожаловались',
	'marathon.create': 'Создан марафон',
	'marathon.update': 'Изменён марафон',
	'marathon.tasks': 'Изменены задания марафона',
	'marathon.launch': 'Открыт набор в марафон',
	'marathon.reject': 'Марафон возвращён тренеру',
	'marathon.cancel': 'Марафон отменён',
	'marathon.remove': 'Удалён черновик марафона',
	'marathon.member.add': 'Добавлен участник марафона',
	'marathon.member.accept': 'Принята заявка в марафон',
	'marathon.member.decline': 'Отклонена заявка в марафон',
	'marathon.member.remove': 'Исключён участник марафона',
	'marathon.report.accept': 'Засчитан отчёт участника',
	'marathon.report.return': 'Отчёт возвращён участнику',
	'marathon.post': 'Запись в ленте марафона',
	'marathon.post.remove': 'Удалена запись из ленты марафона',
	'marathon.request.accept': 'Принята заявка блогера на марафон',
	'marathon.request.decline': 'Отклонена заявка блогера на марафон'
}
const TARGETS: Record<string, string> = {
	WORKOUT_PLAN: 'программа',
	NUTRITION_PLAN: 'план питания',
	EXERCISE: 'упражнение',
	PRODUCT: 'продукт',
	CATEGORY: 'категория',
	FITNESS_GUIDE: 'статья',
	APP_TEXT: 'текст',
	RULE: 'правило',
	MAILING: 'рассылка',
	READY_TEXT: 'готовый текст',
	PROMO_CODE: 'промокод',
	TRAINER_TARIFF: 'тариф',
	PREMIUM_TARIFF: 'тариф',
	REVIEW: 'отзыв, автор:',
	CLIENT_RESULT: 'результат ученика:',
	COMPLAINT: 'жалоба:',
	MARATHON: 'марафон'
}

export const actionText = ({ action }: TJournalRow) => ACTIONS[action] ?? action

const PLACES_OF_ADS: Record<string, string> = {
	HOME: 'Главная, баннер',
	CAROUSEL: 'Карусель',
	FOOD: 'Питание, под дневником',
	WORKOUT: 'Итог тренировки'
}

export const targetText = ({ targetType, targetId, targetName }: TJournalRow) => {
	if (targetType === 'PAYMENT') return `платёж ${targetName}`
	if (targetName) {
		const kind = TARGETS[targetType ?? '']
		if (!kind) return targetName
		return kind.endsWith(':') ? `${kind} ${targetName}` : `${kind} «${targetName}»`
	}
	if (targetType === 'AD_PLACE') return PLACES_OF_ADS[targetId ?? ''] ?? '—'
	if (targetType === 'CHALLENGE') return 'Premium Challenge'
	if (targetType === 'REFERRAL') return 'приглашение друга'
	return targetType === 'USER' ? 'удалённый аккаунт' : '—'
}

/** На что в марафоне пожаловались */
export const MARATHON_SUBJECTS: Record<string, string> = {
	MARATHON_POST: 'Запись',
	MARATHON_COMMENT: 'Комментарий',
	MARATHON_MESSAGE: 'Сообщение'
}
export const MARATHONS: Record<TTrainerTariff['marathons'], string> = {
	NONE: 'нет',
	PRO: 'про-марафоны',
	MASS: 'массовые марафоны'
}

/** Что изменилось в тарифе: было → стало */
const tariffText = (details: Record<string, unknown>) => {
	const { before, after } = details as Record<'before' | 'after', Record<string, unknown>>
	const limit = (value: unknown) => (value === null ? 'без ограничений' : number(Number(value)))
	const yes = (value: unknown) => (value ? 'да' : 'нет')
	const name = (value: unknown) =>
		value
			? Object.values(value as object)
					.filter(Boolean)
					.join(' / ')
			: 'нет'
	const names: Record<string, [string, (value: unknown) => string]> = {
		name: ['название', name],
		description: ['пояснение', name],
		price: ['цена', value => money(Number(value))],
		oldPrice: ['зачёркнутая цена', value => (value ? money(Number(value)) : 'нет')],
		studentsLimit: ['ученики', limit],
		plansLimit: ['программы', limit],
		commission: ['комиссия', value => `${value}%`],
		marathons: ['марафоны', value => MARATHONS[value as TTrainerTariff['marathons']]],
		hasAssistant: ['помощник', yes],
		hasConstructor: ['конструктор упражнений', yes],
		isPopular: ['популярный', yes],
		isActive: ['продаётся', yes],
		note: ['описание', name],
		photoLimit: ['фото еды в день', String],
		trainerDiscount: ['скидка у тренеров', value => `${value}%`],
		isPriority: ['поддержка без очереди', yes],
		gymVisits: ['посещений залов в месяц', String],
		rewardDays: ['дней за челлендж', String],
		freePhotos: ['фото еды без Premium', String],
		isOn: ['челлендж включён', yes],
		weeks: ['недель', String],
		foodDays: ['дней питания в норме', String],
		foodPercent: ['отклонение от нормы', value => `${value}%`],
		workouts: ['тренировок в неделю', String],
		weighIns: ['взвешиваний в неделю', String],
		waterDays: ['дней с нормой воды', String],
		pauseDays: ['дней паузы', String],
		maxRewards: ['наград за одну оплату', String],
		closesCard: ['закрывать Premium', yes],
		closesApple: ['закрывать Premium из App Store', yes],
		appleProductId: ['номер в App Store', value => String(value ?? 'нет')]
	}
	return (
		Object.keys(before)
			.filter(key => names[key] && before[key] !== after[key])
			.map(key => `${names[key][0]}: ${names[key][1](before[key])} → ${names[key][1](after[key])}`)
			.join('; ') || null
	)
}

/** Подробности записи: срок Premium, прежнее и новое значение */
export const detailsText = ({ action, details }: TJournalRow) => {
	if (!details) return null
	if (action === 'premium.grant') return days(Number(details.days))
	if (action === 'trainer.tariff')
		return [`${details.from} → ${details.to}`, details.months && `на ${details.months} мес.`]
			.filter(Boolean)
			.join(' ')
	if (action === 'complaint.decide')
		return [
			DECISIONS[details.decision as TDecision].done,
			details.days && days(Number(details.days))
		]
			.filter(Boolean)
			.join(', ')
	if (action === 'payout.create') return money(Number(details.amount))
	if (action === 'payment.refund')
		return [
			money(Number(details.amount)),
			details.isManual && 'переведены вручную',
			details.isPremiumClosed && 'Premium отключён'
		]
			.filter(Boolean)
			.join(', ')
	if (action === 'promo.create') return `скидка ${details.percent}%`
	if (action === 'materials.translate')
		return `${details.count} ${plural(Number(details.count), 'место', 'места', 'мест')}`
	if (action === 'marathon.tasks')
		return `${details.count} ${plural(Number(details.count), 'задание', 'задания', 'заданий')}`
	if (action === 'ad-place.update')
		return details.isOn ? `до ${details.perDay} показов в день` : 'выключено'
	if (action === 'ticket.close') return `№ ${details.number}`
	if (action === 'mailing.send') return dateTime(String(details.sendAt))
	if (action === 'task.done') return TASK_RESULTS[details.result as TTaskResult]
	if (action === 'staff.create') return POSITIONS[details.position as TPosition]
	const role = details.role as { from: TRole; to: TRole } | undefined
	if (role) return `${ROLES[role.from]} → ${ROLES[role.to]}`
	if (action.startsWith('text.')) {
		const { before, after } = details as Record<string, Partial<Record<TLanguage, string>>>
		return (Object.keys(LANGUAGES) as TLanguage[])
			.filter(code => before[code] !== after[code])
			.map(code => `${LANGUAGES[code]}: ${after[code] ?? 'исходный'}`)
			.join('\n')
	}
	if (/^(tariff|premium-tariff|premium-tier)\.update$|^challenge\.settings$/.test(action))
		return tariffText(details)
	if (action !== 'staff.update') return null
	const names: Record<string, (value: unknown) => string> = {
		name: value => `имя: ${value}`,
		phoneNumber: value => (value ? `телефон: ${value}` : 'телефон убран'),
		position: value => `роль: ${POSITIONS[value as TPosition]}`,
		canAddStaff: value =>
			value ? 'может добавлять сотрудников' : 'больше не добавляет сотрудников'
	}
	return Object.entries(details as Record<string, { to: unknown }>)
		.map(([key, { to }]) => names[key]?.(to))
		.filter(Boolean)
		.join(', ')
}

export const plural = (count: number, one: string, few: string, many: string) => {
	const tens = Math.abs(count) % 100
	const ones = tens % 10
	if (tens > 10 && tens < 20) return many
	return ones === 1 ? one : ones > 1 && ones < 5 ? few : many
}
export const days = (count: number) => `${count} ${plural(count, 'день', 'дня', 'дней')}`
export const number = (value: number) => value.toLocaleString('ru-RU')
export const money = (value: string | number, currency = 'UZS') =>
	`${number(Number(value))} ${currency === 'UZS' ? 'сум' : currency}`

/** −4,5 кг или +2 см */
export const change = (value: number, unit: string) =>
	`${value > 0 ? '+' : '−'}${number(Math.abs(value))} ${unit}`
export const nameOf = (text?: TText | null) => text?.ru || text?.uz || text?.en || 'Без названия'

const zone = { timeZone: 'Asia/Tashkent' }
const format = (options: Intl.DateTimeFormatOptions) => {
	const formatter = new Intl.DateTimeFormat('ru-RU', { ...zone, ...options })
	return (value?: string | null) => (value ? formatter.format(new Date(value)) : '—')
}
export const date = format({ day: 'numeric', month: 'long', year: 'numeric' })
export const shortDate = format({ day: 'numeric', month: 'short', year: 'numeric' })
const time = format({ hour: '2-digit', minute: '2-digit' })
export const dateTime = (value?: string | null) =>
	value ? `${shortDate(value)}, ${time(value)}` : '—'

/** «сегодня, 09:12», «вчера», «5 дней назад» */
export const ago = (value?: string | null) => {
	if (!value) return 'нет данных'
	const dayOf = (moment: Date) =>
		Date.parse(new Intl.DateTimeFormat('sv-SE', zone).format(moment)) / 86_400_000
	const passed = dayOf(new Date()) - dayOf(new Date(value))
	if (passed <= 0) return `сегодня, ${time(value)}`
	if (passed === 1) return 'вчера'
	return passed < 30 ? `${days(passed)} назад` : shortDate(value)
}

export const deviceText = (userAgent?: string | null) => {
	if (!userAgent) return 'Неизвестный браузер'
	const browser = /Edg\//.test(userAgent)
		? 'Edge'
		: /YaBrowser/.test(userAgent)
			? 'Яндекс Браузер'
			: /OPR\//.test(userAgent)
				? 'Opera'
				: /Firefox|FxiOS/.test(userAgent)
					? 'Firefox'
					: /Chrome|CriOS/.test(userAgent)
						? 'Chrome'
						: /Safari/.test(userAgent)
							? 'Safari'
							: 'Браузер'
	const system = /iPhone|iPad/.test(userAgent)
		? 'iPhone'
		: /Android/.test(userAgent)
			? 'Android'
			: /Windows/.test(userAgent)
				? 'Windows'
				: /Mac OS/.test(userAgent)
					? 'Mac'
					: /Linux/.test(userAgent)
						? 'Linux'
						: ''
	return system ? `${browser}, ${system}` : browser
}

export const hours = (count: number) => `${count} ${plural(count, 'час', 'часа', 'часов')}`

/** «25 мин», «3 ч», «2 дня»: сколько прошло или осталось */
export const span = (milliseconds: number) => {
	const minutes = Math.max(1, Math.round(Math.abs(milliseconds) / 60_000))
	if (minutes < 60) return `${minutes} мин`
	if (minutes < 48 * 60) return `${Math.round(minutes / 60)} ч`
	return days(Math.round(minutes / 1440))
}

/** Время в поле ввода всегда ташкентское, где бы ни был сотрудник */
export const toInput = (moment: Date) =>
	new Date(moment.getTime() + 5 * 3600_000).toISOString().slice(0, 16)
export const fromInput = (value: string) => new Date(`${value}:00+05:00`).toISOString()

/** Подставляет в готовый текст имя, тариф, дату и имя сотрудника */
export const fill = (text: string, values: Record<string, string | null | undefined>) =>
	text.replace(/\{(имя|сотрудник|тариф|дата)\}/g, (slot, key: string) => values[key] || slot)

/** Способы приготовления. Порядок такой же, как в приложении */
export const COOKING_WAYS: Record<TCookingWay, string> = {
	STEW: 'Тушить',
	BOIL: 'Варить',
	BAKE: 'Запекать',
	FRY: 'Жарить',
	STEAM: 'Готовить на пару',
	RAW: 'Без варки и жарки'
}
