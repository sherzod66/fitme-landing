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
	| 'ads'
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

export type TPremiumSource = 'PAYME' | 'APPLE' | 'ADMIN' | 'ONBOARDING' | 'OTHER'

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
export type TTrainerRow = TPerson & {
	students: number
	programs: number
	trainerInfo: {
		speciality: string
		experience: number
		educationCertificate: string | null
		checkStatus: TCheck
		isHidden: boolean
		city: { name: TText } | null
	} | null
}
export type TTrainerCard = TPerson & {
	gender: 'MALE' | 'FEMALE'
	blockReason: string | null
	students: number
	requests: number
	complaints: number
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
				description: string
				education: string
				isEducation: boolean
				languages: TLanguage[]
				checkedAt: string | null
				checkReason: string | null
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
	muscles: TText | null
	extraMuscles: TText | null
	equipment: TText | null
	tips: TText | null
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
	kind: 'CHAT' | 'WORKOUT_PLAN' | 'NUTRITION_PLAN'
	reason: string
	text: string | null
	title: TText | null
	isResolved: boolean
	author: { id: string; name: string }
	targetUser: { id: string; name: string; role: TRole } | null
	workoutPlan: { id: string; isHidden: boolean } | null
	nutritionPlan: { id: string; isHidden: boolean } | null
}

export type TDashboard = {
	newUsers: number
	newBefore: number
	premium: number
	active: number
	trainersChecked: number
	waiting: { trainers: number; complaints: number; unfinished: number }
}

type TMoneyKind = 'premium' | 'fitme' | 'trainers'
export type TMonth = {
	premium: number
	programs: number
	trainers: number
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
