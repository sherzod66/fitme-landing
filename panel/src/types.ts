export type TText = { ru: string; uz: string; en?: string | null }
export type TLanguage = 'ru' | 'uz' | 'en'
export type TPosition = 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'COORDINATOR' | 'FINANCE'
export type TSection =
	| 'staff'
	| 'users'
	| 'trainers'
	| 'programs'
	| 'marathons'
	| 'payments'
	| 'tariffs'
	| 'challenges'
	| 'promo'
	| 'invites'
	| 'ads'
	| 'crm'
	| 'mailings'
	| 'settings'
	| 'journal'
export type TLevel = 'none' | 'view' | 'full'
export type TRole = 'USER' | 'TRAINER' | 'ADMIN' | 'SUPERADMIN'

export type TStaff = {
	id: string
	name: string
	email: string
	position: TPosition
	canAddStaff: boolean
	rights: Record<TSection, TLevel>
}

export type TStaffRow = {
	id: string
	createdAt: string
	name: string
	email: string
	phoneNumber: string | null
	position: TPosition
	canAddStaff: boolean
	isActive: boolean
	appUserId: string | null
	lastSignInAt: string | null
	lockedUntil: string | null
	createdBy: { id: string; name: string } | null
}
export type TStaffCard = TStaffRow & {
	canEdit: boolean
	positions: TPosition[]
	sessions: {
		id: string
		createdAt: string
		lastSeenAt: string
		userAgent: string | null
		ip: string | null
	}[]
}

export type TPage<T, F extends string = never> = {
	items: T[]
	count: number
	counts: Record<F, number>
}

export type TPremiumSource =
	| 'PAYME'
	| 'OCTO'
	| 'APPLE'
	| 'ADMIN'
	| 'ONBOARDING'
	| 'REFERRAL'
	| 'MARATHON'
	| 'CHALLENGE'
	| 'OTHER'

type TPerson = {
	id: string
	createdAt: string
	name: string
	email: string
	phoneNumber: string | null
	avatar: string | null
	role: TRole
	lastSeenAt: string | null
	blockedAt: string | null
}
export type TUserRow = TPerson & {
	goal: string | null
	premium: { expiresAt: string; autoRenew: boolean; source: TPremiumSource } | null
}
export type TUserCard = TPerson & {
	gender: 'MALE' | 'FEMALE'
	language: TLanguage
	blockReason: string | null
	onboarding: { done: number; total: number; next: TText | null } | null
	subscription: {
		startedAt: string
		expiresAt: string
		autoRenew: boolean
		retryCount: number
		plan: { name: TText } | null
		source: TPremiumSource
	} | null
	premiumHistory: {
		id: string
		date: string
		source: TPremiumSource
		plan: { name: TText } | null
		amount: string | number
		currency: string
		from: string | null
		until: string | null
		closedAt: string | null
		grantedBy: { name: string } | null
	}[]
	questionnaire: {
		goal: string
		activity: string
		trainings: string
		level: string
		age: number
		targetWeight: number | null
	} | null
	signInWays: string[]
	trainers: { id: string; name: string; since: string }[]
	totals: { devices: number; foodDays: number; workouts: number; measurements: number }
}

export type TCheck = 'NONE' | 'WAITING' | 'APPROVED' | 'REJECTED'
export type TFormPart = 'MAIN' | 'EXPERIENCE' | 'ABOUT' | 'SERVICES'
export type TTrainerField =
	| 'WEIGHT_LOSS'
	| 'MASS'
	| 'STRENGTH'
	| 'GLUTES'
	| 'NUTRITION'
	| 'POSTPARTUM'
	| 'REHAB'
	| 'POSTURE'
	| 'STRETCHING'
	| 'FUNCTIONAL'
export type TTrainerService = {
	id: string
	kind: 'COACHING' | 'PLAN' | 'TRAINING'
	name: string
	description: string | null
	isOnline: boolean
	weeks: number | null
	minutes: number | null
	sessions: number | null
	price: number
}
export type TTrainerRow = TPerson & {
	/** Зарегистрировался сам, анкету ещё не одобрили: в приложении его не видно */
	isTrainerDraft: boolean
	students: number
	programs: number
	trainerInfo: {
		speciality: string
		experience: number
		educationCertificate: string | null
		checkStatus: TCheck
		isHidden: boolean
		/** Сколько документов приложено */
		documents?: number
		city: { name: TText } | null
	} | null
}
export type TTrainerCard = TPerson & {
	isTrainerDraft: boolean
	gender: 'MALE' | 'FEMALE'
	blockReason: string | null
	students: number
	requests: number
	complaints: number
	rating: { value: number; count: number } | null
	/** Сколько процентов учеников остались с тренером через месяц */
	retention: number | null
	services: TTrainerService[]
	programs: {
		id: string
		title: TText
		price: number
		weeks: number
		isHidden: boolean
		people: number
	}[]
	trainerInfo:
		| (NonNullable<TTrainerRow['trainerInfo']> & {
				birthDate: string
				answerMinutes: number | null
				description: string
				education: string
				isEducation: boolean
				languages: TLanguage[]
				checkedAt: string | null
				checkReason: string | null
				checkParts: TFormPart[]
				fields: TTrainerField[]
				formats: ('ONLINE' | 'OFFLINE')[]
				address: string | null
				studentsLimit: number | null
				certificates: { id: string; kind: 'CERTIFICATE' | 'DIPLOMA'; path: string }[]
				socialLinks: { id: string; platform: string; url: string }[]
		  })
		| null
}

export type TPlanKind = 'workout' | 'nutrition'
export type TPlanRow = {
	id: string
	createdAt: string
	title: TText
	banner: string | null
	price: number
	isPublic: boolean
	isHidden: boolean
	/** Проверка программы тренера перед каталогом */
	moderation: TCheck
	moderationAt: string | null
	/** Кому предназначена: всем, ученикам тренера или по ссылке */
	audience: 'ALL' | 'CLIENTS' | 'LINK'
	isFree: boolean
	weeks: number | null
	level: 'NEWBIE' | 'EXPERIENCED' | 'ADVANCED' | null
	calories: number | null
	author: { id: string; name: string; role: TRole } | null
	isFitMe: boolean
	people: number
	missing: TLanguage[]
}
export type TPlanCard = TPlanRow & {
	description: TText
	details?: TText | null
	rules?: TText | null
	isShared: boolean
	moderationReason: string | null
	/** Рацион плана питания по дням */
	days: {
		id: string
		meals: {
			id: string
			recommendation: TText
			recipe: TText | null
			recipes: TMealRecipe[]
			products: { id: string; name: TText; amount: number; isCount: boolean }[]
		}[]
	}[]
	checks: { key: 'WEEKS' | 'VIDEOS' | 'DAYS' | 'ABOUT'; done: number; total: number }[]
	workouts: {
		id: string
		weekIndex: number
		title: TText
		exercises: {
			id: string
			approach: number
			repetitions: string
			name: TText | null
			hasVideo: boolean
			/** Заполнено, если упражнение добавил сам тренер */
			own: { video: string; description: TText; technique: TTechniqueDoc | null } | null
		}[]
	}[]
}

export type TCategory = {
	id: string
	name: TText
	type: TCategoryType
	order: number
	parentId: string | null
	children?: TCategory[]
}
export type TCategoryType = 'EXERCISE' | 'PRODUCT' | 'FITNESS_GUIDE'

type TMaterial = {
	id: string
	name: TText
	image: string | null
	categoryId: string | null
	category: { id: string; name: TText } | null
	missing: TLanguage[]
}
export type TExercise = TMaterial & {
	description: TText
	video: string
	startImage?: string | null
	endImage?: string | null
	muscles: TText | null
	extraMuscles: TText | null
	equipment: TText | null
	tips: TText | null
	/** Техника на 3D-фигуре: нет, черновик или показывается людям */
	technique?: 'NONE' | 'DRAFT' | 'PUBLISHED'
}
export type TTechniquePhase = 'start' | 'go' | 'hold' | 'back'
/** Движение 3D-фигуры. Сама фигура одна на все упражнения */
export type TTechniqueDoc = {
	v: number
	kind: string
	gear?: string
	params?: Record<string, number>
	tempo?: Partial<Record<TTechniquePhase, number>>
	muscles?: { main?: string[]; help?: string[] }
	steps?: { phase: TTechniquePhase; title?: TText; text?: TText }[]
}
/** Из чего собирают движение: виды, снаряды, параметры и мышцы */
export type TTechniqueCatalog = {
	kinds: {
		id: string
		name: TText
		gear: string[]
		params: {
			key: string
			label: TText
			unit: string
			min: number
			max: number
			step: number
			def: number
			/** Параметр с готовыми вариантами, например вид хвата: выбирают из списка, а не ползунком */
			options?: { value: number; label: TText }[]
		}[]
	}[]
	gear: { id: string; name: TText }[]
	muscles: { id: string; name: TText }[]
	phases: { id: TTechniquePhase; name: TText }[]
	tempo: Record<TTechniquePhase, { min: number; max: number; def: number }>
	limits: { steps: number; main: number; help: number }
}
export type TTechniqueProblem = { code: string; text: TText }
export type TTechniqueCard = {
	exercise: { id: string; name: TText; description: TText | null }
	/** Что в готовом движении под вопросом: это нужно проверить особенно внимательно */
	doubt?: string | null
	technique: {
		document: TTechniqueDoc
		isPublished: boolean
		prompt: string | null
		checkedBy: { id: string; name: string } | null
		checkedAt: string | null
		updatedAt: string
	} | null
}
/** Текст материалов FIT.ME, которому не хватает перевода. Пустая строка — перевода нет */
export type TMissingText = {
	kind: 'EXERCISE' | 'PRODUCT' | 'CATEGORY' | 'GUIDE' | 'WORKOUT_PLAN' | 'NUTRITION_PLAN' | 'PRICE'
	ru: string
	uz: string
	en: string
}
export type TProduct = TMaterial & {
	calories: number
	protein: number
	oil: number
	carb: number
	fiber: number | null
	pieceWeight: number | null
	type: 'PER_100G' | 'PER_PIECE'
}
export type TGuide = TMaterial & { description: TText; video: TText | null; isPremium: boolean }

export type TJournalRow = {
	id: string
	createdAt: string
	staffId: string | null
	staffName: string | null
	section: TSection
	action: string
	targetType: string | null
	targetId: string | null
	targetName: string | null
	targetRole: TRole | null
	reason: string | null
	details: Record<string, unknown> | null
}

export type TComplaint = {
	id: string
	createdAt: string
	kind:
		| 'CHAT'
		| 'TRAINER'
		| 'WORKOUT_PLAN'
		| 'NUTRITION_PLAN'
		| 'MARATHON'
		| 'MARATHON_POST'
		| 'MARATHON_COMMENT'
		| 'MARATHON_MESSAGE'
	reason: string
	text: string | null
	title: TText | null
	isResolved: boolean
	author: { id: string; name: string }
	targetUser: { id: string; name: string; role: TRole } | null
	workoutPlan: { id: string; isHidden: boolean } | null
	nutritionPlan: { id: string; isHidden: boolean } | null
	marathon: { id: string; name: TText } | null
}

export type TDecision = 'EXTENDED' | 'STOPPED' | 'SOLVED' | 'DECLINED'
export type TComplaintCard = Omit<TComplaint, 'author'> & {
	author: { id: string; name: string; role: TRole }
	resolvedAt: string | null
	decision: TDecision | null
	answer: string | null
	others: number
	trainerId: string | null
	hasChat: boolean
	trainerWroteAt: string | null
	clientWroteAt: string | null
	coachings: {
		id: string
		startsAt: string
		endsAt: string
		status: 'ACTIVE' | 'FINISHED' | 'STOPPED' | 'REFUNDED'
		service: { name: string; price: number } | null
		payment: { id: string; number: number; amount: string } | null
	}[]
}
export type TChatLine = {
	id: string
	createdAt: string
	text: string | null
	senderId: string
	media: { kind: 'PHOTO' | 'VIDEO' | 'VOICE'; path: string } | null
}
export type TShortPerson = { id: string; name: string; role: TRole }
export type TReviewStatus = 'WAITING' | 'PUBLISHED' | 'REJECTED'
export type TReviewItem = {
	id: string
	status: TReviewStatus
	sentAt: string
	reason: string | null
	rating: number
	tags: string[]
	text: string | null
	weight: number | null
	author: TShortPerson
	trainer: TShortPerson | null
	workoutPlan: { id: string; title: TText } | null
	nutritionPlan: { id: string; name: TText } | null
}
export type TResultItem = {
	id: string
	status: TReviewStatus
	answeredAt: string | null
	reason: string | null
	showFace: boolean
	client: TShortPerson
	trainer: TShortPerson
	/** Ровно то, что увидят в приложении */
	shown: {
		name: string | null
		text: string | null
		weeks: number | null
		weight: number | null
		waist: number | null
		photos: string[]
	}
}

export type TDashboard = {
	newUsers: number
	newBefore: number
	premium: number
	active: number
	trainersChecked: number
	waiting: {
		trainers: number
		workouts: number
		nutrition: number
		complaints: number
		reviews: number
		results: number
		unfinished: number
	}
}

type TMoneyKind = 'premium' | 'fitme' | 'trainers' | 'tariffs'
export type TMonth = {
	premium: number
	programs: number
	trainers: number
	/** Тренеры оплатили свои тарифы */
	tariffs: number
	/** Партнёры оплатили рекламу */
	ads: number
	currencies: { kind: TMoneyKind; currency: string; amount: number; count: number }[]
	payments: number
	refunded: number
	payers: number
	yearly: number
	ended: number
	left: number
	installs: number
	installsPaid: number
	trainersWithStudents: number
}
export type TResults = {
	month: string
	isOver: boolean
	firstMonth: string
	now: TMonth
	before: TMonth
	trainers: { id: string; name: string; students: number; payments: number; amount: number }[]
}

export type TFunnelStep =
	| 'install'
	| `survey${1 | 2 | 3 | 4 | 5 | 6 | 7}`
	| 'signUp'
	| 'registered'
	| 'food'
	| 'workout'
	| 'window'
	| 'paid'
	| 'paidTwice'
export type TFunnel = {
	since: string | null
	steps: Record<TFunnelStep, number>
	windows: { source: string; opened: number; continued: number; paid: number; amount: number }[]
	notPaid: { window: number; payment: number; card: number }
}

/** Содержание программы для конструктора */
export type TProgramContent = {
	id: string
	title: TText
	description: TText
	details: TText | null
	rules: TText | null
	video: TText | null
	banner: string | null
	gender: 'MALE' | 'FEMALE'
	level: 'NEWBIE' | 'EXPERIENCED' | 'ADVANCED'
	weeks: number
	price: number
	isFree: boolean
	workouts: {
		id: string
		title: TText
		weekIndex: number
		notes: string | null
		exercises: {
			id: string
			approach: number
			repetitions: string
			notes: string | null
			alternatives: { alternativeId: string; isDefault: boolean; alternative: { name: TText } }[]
		}[]
	}[]
}
export type TCookingWay = 'STEW' | 'BOIL' | 'BAKE' | 'FRY' | 'STEAM' | 'RAW'
export type TMealRecipe = {
	id: string
	title: TText
	text: TText
	way: TCookingWay
	minutes: number | null
}
export type TNutritionContent = {
	id: string
	name: TText
	description: TText
	banner: string | null
	type: 'FAT' | 'THIN'
	price: number
	calories: number
	proteinPercent: number
	oilPercent: number
	nutrition: {
		id: string
		nutritionReceptions: {
			id: string
			recommendation: TText
			recipe: TText | null
			recipes: TMealRecipe[]
			photo: string | null
			products: { amount: number; product: Omit<TProduct, 'missing' | 'category'> }[]
		}[]
	}[]
}

export type TAppText = {
	id: string
	place: string
	source: Partial<Record<TLanguage, string>>
	changed: Partial<Record<TLanguage, string>>
}
export type TAd = {
	id: string
	createdAt: string
	image: TText | null
	video: string | null
	link: string
	isActive: boolean
}

export type TColleague = { id: string; name: string }
export type TClient = {
	id: string
	name: string
	avatar: string | null
	phoneNumber: string | null
	language: TLanguage
	role: TRole
}
export type TPremiumState = {
	status: string
	expiresAt: string
	autoRenew: boolean
	plan: { name: TText } | null
}

export type TTaskKind = 'TRAINER_CHECK' | 'COMPLAINT' | 'CLIENT' | 'MANUAL'
export type TTaskResult = 'SOLVED' | 'REFUSED' | 'NO_ANSWER' | 'NOT_NEEDED'
export type TContact = 'CALLED' | 'NO_ANSWER' | 'WROTE'
export type TTaskRow = {
	id: string
	createdAt: string
	kind: TTaskKind
	section: TSection
	title: string | null
	text: string | null
	dueAt: string
	status: 'OPEN' | 'DONE' | 'CANCELED'
	result: TTaskResult | null
	doneAt: string | null
	user: TClient | null
	staff: TColleague | null
	doneBy: TColleague | null
	rule: TColleague | null
}
export type TTaskStep = {
	id: string
	createdAt: string
	contact: TContact | null
	text: string | null
	staffName?: string | null
}
export type TPastTask = {
	id: string
	createdAt: string
	title: string | null
	status: TTaskRow['status']
	result: TTaskResult | null
	doneAt: string | null
	doneBy: TColleague | null
	steps: TTaskStep[]
}
export type TTaskCard = TTaskRow & {
	script: TReadyText | null
	steps: TTaskStep[]
	history: TPastTask[]
	person: {
		createdAt: string
		lastSeenAt: string | null
		email: string
		questionnaire: { goal: string } | null
		premium: TPremiumState | null
		onboarding: { done: number; total: number; next: TText | null } | null
	} | null
}

export type TTopic = 'PAYMENT' | 'ACCOUNT' | 'WORKOUT' | 'NUTRITION' | 'TRAINER' | 'OTHER'
export type TTicketRow = {
	id: string
	number: number
	createdAt: string
	topic: TTopic
	status: 'OPEN' | 'DONE'
	waitingSince: string | null
	dueAt: string | null
	closedAt: string | null
	rating: number | null
	/** Тариф, которому отвечаем без очереди */
	isPriority: boolean
	user: TClient
	staff: TColleague | null
	last: { text: string; isStaff: boolean; createdAt: string } | null
}
export type TTicketMessage = {
	id: string
	createdAt: string
	isStaff: boolean
	isNote: boolean
	isAi?: boolean
	staffName: string | null
	text: string
}
export type TTicketCard = Omit<TTicketRow, 'last' | 'user'> & {
	userReadAt: string
	messages: TTicketMessage[]
	earlier: Pick<TTicketRow, 'id' | 'number' | 'createdAt' | 'topic' | 'status'>[]
	history: TPastTask[]
	user: TClient & {
		email: string
		createdAt: string
		lastSeenAt: string | null
		premium: TPremiumState | null
		phone: { platform: string; version: string | null } | null
	}
}

export type TCounters = {
	tasks: { open: number; late: number; mine: number }
	tickets: { waiting: number; late: number; mine: number }
	/** Приглашения, которые ждут проверки */
	invites: number
	checks: { reviews: number; results: number; complaints: number }
	/** Марафоны на проверке, заявки блогеров и спорные отчёты */
	marathons: number
	/** Выполненные челленджи со странными записями */
	challenges: number
	/** Кампании партнёров, которые ждут утверждения */
	/** Кампании и бонусы, которые ждут утверждения */
	ads: number
	bonuses: number
}

export type TFullText = Record<TLanguage, string>
export type TTalkStep = { title: string; hint?: string; ru: string; uz: string }
export type TReadyText = { id: string; name: string; used?: number } & (
	| { kind: 'TALK'; content: { steps: TTalkStep[] } }
	| { kind: 'REPLY'; content: TFullText }
	| { kind: 'PUSH'; content: { title: TFullText; body: TFullText } }
)

export type TTeamSettings = {
	workFrom: number
	workTo: number
	trainerCheck: number
	complaint: number
	support: number
	payment: number
	aiHelper: boolean
}
export type TTeamFacts = {
	tickets: number
	answerSeconds: number | null
	tasks: number
	calls: number
	rating: number | null
	ratings: number
	returned: number
}
export type TTeamResults = {
	month: string
	total: TTeamFacts
	staff: (TColleague & TTeamFacts & { position: TPosition })[]
	days: {
		id: string
		tickets: number
		tasks: number
		calls: number
		answerSeconds: number | null
	}[]
}

export type TRule = {
	id: string
	name: string
	isOn: boolean
	trigger: string
	days: number
	title: TFullText | null
	body: TFullText | null
	screen: string
	isOffer: boolean
	waitHours: number
	hasTask: boolean
	taskText: string | null
	taskHours: number
	isPhoneOnly: boolean
	dailyLimit: number
	scriptId: string | null
	stats: { cases: number; notified: number; helped: number; paid: number; tasks: number } | null
}

export type TConditions = {
	role?: 'USER' | 'TRAINER'
	language?: TLanguage
	gender?: 'MALE' | 'FEMALE'
	goal?: string
	premium?: 'ACTIVE' | 'ENDED' | 'NEVER'
	newDays?: number
	activeDays?: number
	inactiveDays?: number
	noFoodDays?: number
	noWorkoutDays?: number
	trainerId?: string
	trainerNeeds?: 'PROGRAMS' | 'STUDENTS'
}
export type TPeopleList = { id: string; name: string; conditions: TConditions; people: number }
export type TMailing = {
	id: string
	createdAt: string
	name: string
	title: TFullText
	body: TFullText
	screen: string
	isOffer: boolean
	conditions: TConditions
	status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'SENT' | 'CANCELED'
	sendAt: string | null
	sentAt: string | null
	people: number
	pushed: number
	opened: number
	staff: TColleague | null
}

export type TPaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELED' | 'REFUNDED'
export type TProductKind =
	'SUBSCRIPTION' | 'WORKOUT_PLAN' | 'NUTRITION_PLAN' | 'COACHING' | 'TRAINER_TARIFF' | 'MARATHON'
export type TSmallPerson = { id: string; name: string; avatar: string | null }
export type TPaymentRow = {
	id: string
	number: number
	createdAt: string
	paidAt: string | null
	amount: string
	discount: string
	currency: string
	status: TPaymentStatus
	provider: 'PAYME' | 'OCTO' | 'APPLE'
	product: TProductKind
	cardMasked: string | null
	refundedAmount: string
	failureReason: string | null
	user: TSmallPerson | null
	title: string | null
	months: number | null
	author: { id: string; name: string; role: TRole } | null
}
export type TPaymentCard = TPaymentRow & {
	receiptId: string | null
	accessFrom: string | null
	accessUntil: string | null
	checkAt: string | null
	attempts: number
	commissionPercent: number | null
	trainerAmount: string | null
	trainerRefund: string
	refundedAt: string | null
	refundReason: string | null
	refundedBy: TColleague | null
	trainer: TSmallPerson | null
	promoCode: { id: string; code: string; percent: number } | null
}
export type TBalance = TSmallPerson & {
	earned: number
	paid: number
	balance: number
	sales: number
	lastPaidAt: string | null
}
export type TBalances = {
	items: TBalance[]
	count: number
	total: number
	payoutDay: number
}
export type TTrainerMoney = {
	trainer: TSmallPerson
	balance: number
	sales: (TPaymentRow & {
		commissionPercent: number | null
		trainerAmount: string | null
		trainerRefund: string
		payoutId: string | null
	})[]
	payouts: {
		id: string
		createdAt: string
		amount: string
		currency: string
		method: TPayoutMethod | null
		last4: string | null
		comment: string | null
		staff: TColleague | null
	}[]
	/** Без полного номера: он открывается отдельно и попадает в журнал */
	details: {
		method: TPayoutMethod
		last4: string
		/** Пусто: ключ шифрования на сервере другой, реквизиты нужно ввести заново */
		holder: string | null
		updatedAt: string
	} | null
}
export type TPayoutMethod = 'UZCARD' | 'HUMO' | 'ACCOUNT'
export type TPayoutDetails = {
	method: TPayoutMethod
	number: string
	holder: string
	pinfl: string
	mfo?: string
	updatedAt: string
}
export type TTariff = { id: string; name: TText; durationMonths: number }
export type TTier = 'PREMIUM' | 'PLUS' | 'MAX'
/** Что даёт один тариф Premium */
export type TPremiumTier = {
	tier: TTier
	name: TText
	note: TText
	photoLimit: number
	trainerDiscount: number
	isPriority: boolean
	/** Сколько раз в месяц можно бесплатно прийти в залы партнёров */
	gymVisits: number
	rewardDays: number
}
export type TPremiumTariff = TTariff & {
	tier: TTier
	description: TText | null
	price: number
	/** 0: зачёркнутой цены нет */
	oldPrice: number
	isPopular: boolean
	isActive: boolean
	appleProductId: string | null
	/** У скольких людей сейчас действует оплаченная подписка */
	people: number
}
/** Условия тарифа тренеров. Пустой лимит: без ограничений */
export type TTrainerTariff = {
	id: string
	name: TText
	price: number
	studentsLimit: number | null
	plansLimit: number | null
	commission: number
	marathons: 'NONE' | 'PRO' | 'MASS'
	hasAssistant: boolean
	hasConstructor: boolean
	trainers: number
}
/** Какой тариф сейчас у тренера */
export type TTrainerPlan = {
	id: string
	name: TText
	studentsLimit: number | null
	plansLimit: number | null
	commission: number
	endsAt: string | null
	isUnpaid: boolean
	renewal: { isOn: boolean; tries: number } | null
	periods: {
		id: string
		startsAt: string
		endsAt: string
		canceledAt: string | null
		tariff: { name: TText }
		staff: TColleague | null
		payment: { id: string; number: number; amount: string } | null
	}[]
	students: number
	plans: number
}
export type TPromoCode = {
	id: string
	createdAt: string
	code: string
	percent: number
	product: TProductKind | null
	limit: number | null
	expiresAt: string | null
	isActive: boolean
	plan: TTariff | null
	trainer: TSmallPerson | null
	createdBy: TColleague | null
	used: number
	isEnded: boolean
}
export type TInviteStatus = 'REGISTERED' | 'REVIEW' | 'REWARDED' | 'LIMIT' | 'REJECTED' | 'REFUNDED'
export type TInvite = {
	id: string
	createdAt: string
	status: TInviteStatus
	doubt: 'DEVICE' | 'CARD' | null
	friendDays: number
	inviterDays: number
	paidAt: string | null
	checkedAt: string | null
	checkedBy: TColleague | null
	inviter: TSmallPerson
	invitee: TSmallPerson
}
export type TPayRules = {
	appleFee: number
	payoutDay: number
	friendDays: number
	inviterDays: number
	rewardsLimit: number
	planPriceMin: number
	planPriceMax: number
	returnPercent: number
	returnAfterDays: number
	returnValidDays: number
	applePrices: { price: number; productId: string }[]
}
export type TCancelReason =
	'PRICE' | 'NO_TIME' | 'NOT_USED' | 'GOAL_DONE' | 'MISSING' | 'TECH' | 'OTHER'
export type TCancelReasons = {
	days: number
	total: number
	reasons: { reason: TCancelReason; count: number }[]
	texts: {
		id: string
		createdAt: string
		reason: TCancelReason
		text: string
		months: number
		user: { id: string; name: string } | null
	}[]
}

export type TMarathonKind = 'PRO' | 'MASS'
export type TPhase = 'DRAFT' | 'WAITING' | 'JOINING' | 'SOON' | 'RUNNING' | 'FINISHED' | 'CANCELED'
export type TGoal = 'LOSS' | 'GAIN' | 'ANY'
export type TTaskOfDay =
	| 'CHECK'
	| 'MEASURE'
	| 'WORKOUT'
	| 'FOOD'
	| 'WATER'
	| 'FOOD_PHOTO'
	| 'BODY_PHOTO'
	| 'VIDEO'
	| 'STEPS'
export type TMarathonCard = {
	id: string
	kind: TMarathonKind
	isFitMe: boolean
	name: TText
	image: string | null
	owner: TSmallPerson | null
	phase: TPhase
	startsAt: string
	endsAt: string
	joinUntil: string
	days: number
	/** До старта ноль и меньше */
	day: number
	price: number
	hasPrices: boolean
	members: number
	places: number | null
	left: number | null
}
export type TMarathonRow = TMarathonCard & {
	isAutoCheck: boolean
	isFeatured: boolean
	isBannerAsked: boolean
	sentAt: string | null
	reason: string | null
}
export type TMarathonTab = 'RUNNING' | 'JOINING' | 'WAITING' | 'FINISHED' | 'DRAFT'
export type TMarathonPage = {
	items: TMarathonRow[]
	count: number
	running: number
	joining: number
	waiting: number
	drafts: number
	requests: number
	doubts: number
	/** Просят место на главном экране */
	banners: number
}
export type TMarathonTask = {
	id: string
	day: number
	kind: TTaskOfDay
	text: TText | null
	link: string | null
	target: number | null
	points: number
}
export type TMarathonCheck =
	'name' | 'about' | 'dates' | 'packages' | 'places' | 'prices' | 'tasks' | 'programs'
export type TMarathonFull = TMarathonRow & {
	/** Интенсив: какой платный марафон он помогает попробовать */
	next: { id: string; name: TText } | null
	nextPercent: number
	/** Бесплатный интенсив перед этим марафоном. Пусто: он не нужен или его поздно собирать */
	intensive: {
		canCreate: boolean
		item: {
			id: string
			phase: TPhase
			startsAt: string
			percent: number
			visits: number
			members: number
			joined: number
		} | null
	} | null
	ownerId: string | null
	about: TText
	code: string
	earlyPercent: number
	earlyUntil: string | null
	premiumPercent: number
	isByRequest: boolean
	isListed: boolean
	givesPremium: boolean
	rewardDays: number
	allowedMisses: number
	showRating: boolean
	teamSize: number
	isFeedOpen: boolean
	ownerShare: number | null
	packages: {
		id: string
		name: TText
		about: TText | null
		price: number
		places: number | null
		hasCoach: boolean
		isViewer: boolean
		members: number
	}[]
	streams: {
		id: string
		goal: TGoal
		workoutPlanId: string | null
		nutritionPlanId: string | null
		workoutPlan: { id: string; title: TText } | null
		nutritionPlan: { id: string; name: TText } | null
	}[]
	tasks: TMarathonTask[]
	promo: { code: string; percent: number; limit: number | null; expiresAt: string; used: number }[]
	checks: { key: TMarathonCheck; isDone: boolean }[]
}
export type TMarathonDesk = {
	phase: TPhase
	day: number
	days: number
	members: number
	viewers: number
	requests: number
	waiting: number
	sentToday: number
	missedToday: number
	finishers: number
	averageWeight: number | null
	visits: number
	sources: { source: string; count: number }[]
	active: { day: number; active: number }[]
	paid: number
	income: number
	share: number
	teamSize: number
}
export type TMemberTab = 'JOINED' | 'REQUESTED' | 'LEFT'
type TTaskGroups = Partial<Record<'workouts' | 'food' | 'body' | 'other', number>>
export type TMember = {
	id: string
	person: TSmallPerson
	status: string
	note: string | null
	createdAt: string
	package: { id: string; name: TText; isViewer: boolean }
	stream: { id: string; goal: TGoal }
	team: { id: string; number: number; name: string | null } | null
	points: number
	done: number
	misses: number
	lastReportAt: string | null
	isFinisher: boolean
	weightChange: number | null
	waistChange: number | null
	groups: TTaskGroups
}
export type TMembersPage = { items: TMember[]; count: number; total: TTaskGroups }
export type TReport = {
	id: string
	createdAt: string
	updatedAt: string
	status: 'PART' | 'SENT' | 'ACCEPTED' | 'RETURNED'
	text: string | null
	value: number | null
	comment: string | null
	media: { id: string; kind: 'PHOTO' | 'VIDEO' | 'VOICE'; path: string }[]
	task: Omit<TMarathonTask, 'link'>
}
export type TMemberCard = Omit<TMember, 'groups'> & {
	place: number
	tasks: number
	reports: TReport[]
}
export type TTeams = {
	teamSize: number
	teams: {
		id: string
		number: number
		name: string | null
		points: number
		place: number
		people: TTeamPerson[]
	}[]
	free: TTeamPerson[]
}
export type TTeamPerson = {
	id: string
	teamId: string | null
	points: number
	isCaptain: boolean
	person: TSmallPerson
}
export type TPost = {
	id: string
	text: TText
	image: string | null
	publishAt: string
	isPinned: boolean
	isPush: boolean
	author: TSmallPerson | null
	media: { kind: 'PHOTO' | 'VIDEO' | 'VOICE'; path: string } | null
	likes: number
	comments: number
}
export type TMarathonRequest = {
	id: string
	createdAt: string
	status: 'WAITING' | 'ACCEPTED' | 'DECLINED'
	name: string
	page: string
	followers: number
	startsAt: string
	idea: string
	isPaid: boolean
	answer: string | null
	user: TSmallPerson
}

export type TChallengeStatus = 'ACTIVE' | 'REVIEW' | 'PASSED' | 'FAILED' | 'STOPPED'
export type TChallengeSettings = {
	isOn: boolean
	weeks: number
	foodDays: number
	foodPercent: number
	workouts: number
	weighIns: number
	waterDays: number
	pauseDays: number
	maxRewards: number
	closesCard: boolean
	closesApple: boolean
}
export type TChallengeRow = {
	id: string
	createdAt: string
	startsOn: string
	checkAt: string
	finishedAt: string | null
	status: TChallengeStatus
	tier: TTier
	hasDoubts: boolean
	weeks: number
	done: number
	user: TClient
}
export type TChallengeWeek = {
	food: number
	workouts: number
	weighIns: number
	water: number
	isDone: boolean
	isCurrent: boolean
	doubts: ('LATE' | 'SAME')[]
	days: { date: string; calories: number | null; food: boolean; water: boolean; workout: boolean }[]
}
export type TChallengeCard = Omit<TChallengeRow, 'weeks' | 'done'> & {
	pausedOn: string | null
	rules: Omit<TChallengeSettings, 'isOn' | 'maxRewards'> & { rewardDays: number }
	rewardedTo: string | null
	/** Сколько минут Premium закрыто */
	lostTime: number
	staff: TColleague | null
	checkedAt: string | null
	payment: { id: string; number: string; amount: string } | null
	weeks: TChallengeWeek[]
}
export type TChallengeStats = {
	days: number
	active: number
	review: number
	passed: number
	failed: number
	ended: number
	paidAgain: number
}

export type TAdPlaceName = 'HOME' | 'CAROUSEL' | 'FOOD' | 'WORKOUT'
export type TAdTotal = { shows: number; clicks: number; copies: number }
export type TAdCampaign = {
	id: string
	partnerId: string
	partner: { id: string; name: string }
	place: TAdPlaceName
	title: TText
	text: TText
	image: TText | null
	link: string
	promoCode: string | null
	startsOn: string
	endsOn: string
	status: 'REVIEW' | 'ACTIVE' | 'PAUSED'
	cost: number
	paidOn: string | null
	total: TAdTotal
}
export type TAdCampaignFull = TAdCampaign & {
	approver: { id: string; name: string } | null
	approvedAt: string | null
	/** Сколько разных людей увидели рекламу */
	people: number
	days: (TAdTotal & { day: string })[]
}
export type TAdPlace = {
	place: TAdPlaceName
	isOn: boolean
	perDay: number
	running: number
	shows: number
	clicks: number
}
export type TAdPlaces = { days: number; items: TAdPlace[] }
export type TAdPartner = {
	id: string
	name: string
	contact: string
	phone: string
	contract: string
	note: string
	campaigns: number
	bonuses: number
	paid: number
	waiting: number
}
export type TPartnerBonus = {
	id: string
	partnerId: string
	partner: { id: string; name: string }
	kind: 'SHOP' | 'GYM'
	way: 'CODE' | 'PASS'
	reason: 'TIER' | 'CHALLENGE'
	tier: TTier
	title: TText
	text: TText
	address: TText
	link: string
	promoCode: string | null
	visitPrice: number
	startsOn: string
	endsOn: string
	status: 'REVIEW' | 'ACTIVE' | 'PAUSED'
	/** Сколько человек открыли промокод и сколько раз пришли по пропуску */
	takers: number
	visits: number
}
export type TPartnerBonusFull = TPartnerBonus & {
	approver: { id: string; name: string } | null
	approvedAt: string | null
	/** Ключ страницы зала. Видят только те, кто может менять бонусы */
	gymKey: string | null
	months: { month: string; visits: number; cost: number }[]
}
