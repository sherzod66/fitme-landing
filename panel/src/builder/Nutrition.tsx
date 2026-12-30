import { Copy, Plus, X } from 'lucide-react'
import { useState } from 'react'

import { PhotoField, type TFullText, TextField, fullText } from '../forms'
import { COOKING_WAYS, nameOf, number, plural } from '../texts'
import type { TCookingWay, TNutritionContent } from '../types'
import { Button, Card, Field } from '../ui'

import {
	NumberInput,
	Order,
	Picker,
	PriceField,
	SaveBar,
	Steps,
	type TAccess,
	insertAt,
	isFilled,
	isHalfFilled,
	newKey,
	removeAt,
	replaceAt,
	swap
} from './shared'

type TProductRow = {
	amount: string
	product: TNutritionContent['nutrition'][0]['nutritionReceptions'][0]['products'][0]['product']
}
type TRecipe = {
	key: string
	title: TFullText
	text: TFullText
	way: TCookingWay
	minutes: string
}
type TMeal = {
	key: string
	recommendation: TFullText
	recipe: TFullText
	recipes: TRecipe[]
	photo: string
	products: TProductRow[]
}
type TForm = {
	title: TFullText
	description: TFullText
	banner: string
	type: 'FAT' | 'THIN'
	access: TAccess
	price: string
	calories: string
	proteinPercent: string
	oilPercent: string
	days: { key: string; meals: TMeal[] }[]
}

const LIMIT = { days: 10, meals: 10, products: 40, recipes: 6, minutes: 600 }
/** Отклонение от нормы, о котором стоит сказать */
const TOLERANCE = 0.1

const newMeal = (): TMeal => ({
	key: newKey(),
	recommendation: fullText(),
	recipe: fullText(),
	recipes: [],
	photo: '',
	products: []
})
const newRecipe = (): TRecipe => ({
	key: newKey(),
	title: fullText(),
	text: fullText(),
	way: 'STEW',
	minutes: ''
})
const copyMeal = (meal: TMeal): TMeal => ({ ...meal, key: newKey() })

const toForm = (plan?: TNutritionContent): TForm => ({
	title: fullText(plan?.name),
	description: fullText(plan?.description),
	banner: plan?.banner ?? '',
	type: plan?.type ?? 'FAT',
	access: plan?.price ? 'PRICE' : 'FREE',
	price: plan?.price ? String(plan.price) : '',
	calories: plan ? String(Math.round(plan.calories)) : '',
	proteinPercent: plan ? String(plan.proteinPercent) : '30',
	oilPercent: plan ? String(plan.oilPercent) : '30',
	days: plan?.nutrition.length
		? plan.nutrition.map(day => ({
				key: day.id,
				meals: day.nutritionReceptions.map(meal => ({
					key: meal.id,
					recommendation: fullText(meal.recommendation),
					recipe: fullText(meal.recipe),
					recipes: meal.recipes.map(({ id, title, text, way, minutes }) => ({
						key: id,
						title: fullText(title),
						text: fullText(text),
						way,
						minutes: minutes ? String(minutes) : ''
					})),
					photo: meal.photo ?? '',
					products: meal.products.map(({ amount, product }) => ({
						amount: String(amount),
						product
					}))
				}))
			}))
		: [{ key: newKey(), meals: [newMeal()] }]
})

const toBody = ({ days, access, price, ...form }: TForm) => ({
	...form,
	price: access === 'PRICE' ? Number(price) : 0,
	calories: Number(form.calories),
	proteinPercent: Number(form.proteinPercent),
	oilPercent: Number(form.oilPercent),
	days: days.map(({ meals }) => ({
		meals: meals.map(({ recommendation, recipe, recipes, photo, products }) => ({
			recommendation,
			recipe,
			recipes: recipes.map(({ title, text, way, minutes }) => ({
				title,
				text,
				way,
				minutes: Number(minutes) || null
			})),
			photo,
			products: products.map(({ amount, product }) => ({
				id: product.id,
				amount: Number(amount)
			}))
		}))
	}))
})

type TSum = { calories: number; protein: number; oil: number; carb: number }
const sumOf = (products: TProductRow[]) =>
	products.reduce<TSum>(
		(sum, { amount, product }) => {
			const portions = (Number(amount) || 0) / (product.type === 'PER_PIECE' ? 1 : 100)
			return {
				calories: sum.calories + product.calories * portions,
				protein: sum.protein + product.protein * portions,
				oil: sum.oil + product.oil * portions,
				carb: sum.carb + product.carb * portions
			}
		},
		{ calories: 0, protein: 0, oil: 0, carb: 0 }
	)

const isRecipeReady = ({ title, text, minutes }: TRecipe) =>
	isFilled(title) && isFilled(text) && Number(minutes) <= LIMIT.minutes
const isMealReady = ({ products, recommendation, recipe, recipes }: TMeal) =>
	products.length > 0 &&
	products.every(({ amount }) => Number(amount) > 0 && Number(amount) <= 10000) &&
	!isHalfFilled(recommendation) &&
	!isHalfFilled(recipe) &&
	recipes.every(isRecipeReady)
const isDayReady = ({ meals }: TForm['days'][0]) => meals.length > 0 && meals.every(isMealReady)

const problemOf = (form: TForm) => {
	if (!isFilled(form.title)) return 'Заполните название на русском и узбекском.'
	if (isHalfFilled(form.description)) return '«Описание» нужно на русском и узбекском.'
	if (form.access === 'PRICE' && !Number(form.price)) return 'Укажите цену.'
	const [calories, protein, oil] = [form.calories, form.proteinPercent, form.oilPercent].map(Number)
	if (!(calories >= 500 && calories <= 10000)) return 'Калорийность дня: от 500 до 10 000 ккал.'
	if (!(protein >= 1) || !(oil >= 1)) return 'Укажите долю белков и жиров.'
	if (protein + oil >= 100)
		return 'Белки и жиры вместе должны быть меньше 100%: остальное приходится на углеводы.'
	const day = form.days.findIndex(item => !isDayReady(item))
	if (day < 0) return null
	const { meals } = form.days[day]
	if (!meals.length) return `День ${day + 1}: добавьте приём пищи или удалите день.`
	const index = meals.findIndex(item => !isMealReady(item))
	const place = `День ${day + 1}, приём пищи ${index + 1}`
	const { products, recommendation, recipe, recipes } = meals[index]
	if (!products.length) return `${place}: добавьте продукты.`
	if (isHalfFilled(recommendation)) return `${place}: рекомендация нужна на русском и узбекском.`
	if (isHalfFilled(recipe)) return `${place}: рецепт нужен на русском и узбекском.`
	const wrong = recipes.findIndex(item => !isRecipeReady(item))
	if (wrong >= 0)
		return `${place}, вариант ${wrong + 1}: нужны название и текст на русском и узбекском, а время не больше ${LIMIT.minutes} минут.`
	return `${place}: укажите количество каждого продукта, не больше 10 000.`
}

export const NutritionForm = ({
	plan,
	isBusy,
	onChange,
	onSave
}: {
	plan?: TNutritionContent
	isBusy: boolean
	onChange: () => void
	onSave: (body: unknown) => void
}) => {
	const [form, setForm] = useState(() => toForm(plan))
	const [day, setDay] = useState(0)
	const change = (values: Partial<TForm>) => {
		setForm(previous => ({ ...previous, ...values }))
		onChange()
	}
	const { days } = form
	const { meals } = days[day]
	const setMeals = (next: TMeal[]) =>
		change({ days: replaceAt(days, day, item => ({ ...item, meals: next })) })
	const problem = problemOf(form)
	const calories = Number(form.calories) || 0
	const carbPercent = 100 - Number(form.proteinPercent) - Number(form.oilPercent)
	const grams = (percent: number, perGram: number) =>
		Math.max(0, Math.round((calories * percent) / 100 / perGram))
	const norm: TSum = {
		calories,
		protein: grams(Number(form.proteinPercent), 4),
		oil: grams(Number(form.oilPercent), 9),
		carb: grams(carbPercent, 4)
	}
	const daySums = days.map(item => sumOf(item.meals.flatMap(({ products }) => products)))
	const farDays = daySums.flatMap((sum, index) =>
		calories && Math.abs(sum.calories - calories) > calories * TOLERANCE ? [index + 1] : []
	)

	return (
		<form
			onSubmit={event => {
				event.preventDefault()
				if (!problem) onSave(toBody(form))
			}}
		>
			<div className='grid gap-4'>
				<Card title='О плане'>
					<div className='grid gap-5'>
						<TextField
							label='Название'
							maxLength={200}
							value={form.title}
							onChange={title => change({ title })}
						/>
						<TextField
							label='Описание'
							hint='Кому подходит, что приготовить заранее, чем можно заменить продукты.'
							rows={3}
							value={form.description}
							onChange={description => change({ description })}
						/>
						<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
							<Field label='Цель'>
								{id => (
									<select
										id={id}
										value={form.type}
										onChange={({ target }) => change({ type: target.value as TForm['type'] })}
										className='input'
									>
										<option value='FAT'>Снижение веса</option>
										<option value='THIN'>Набор массы</option>
									</select>
								)}
							</Field>
							<Field label='Калорийность дня, ккал'>
								{id => (
									<NumberInput
										id={id}
										value={form.calories}
										placeholder='2000'
										onChange={value => change({ calories: value })}
									/>
								)}
							</Field>
							<Field label='Белки, % калорий'>
								{id => (
									<NumberInput
										id={id}
										hasFraction
										value={form.proteinPercent}
										onChange={proteinPercent => change({ proteinPercent })}
									/>
								)}
							</Field>
							<Field label='Жиры, % калорий'>
								{id => (
									<NumberInput
										id={id}
										hasFraction
										value={form.oilPercent}
										onChange={oilPercent => change({ oilPercent })}
									/>
								)}
							</Field>
						</div>
						{calories > 0 && carbPercent > 0 && (
							<p className='-mt-2 text-sm text-ink-soft'>
								На день: белки {norm.protein} г, жиры {norm.oil} г, углеводы {norm.carb} г (
								{number(Math.round(carbPercent * 10) / 10)}% калорий, считается само).
							</p>
						)}
						<PriceField
							access={form.access}
							price={form.price}
							options={{ FREE: 'Входит в Premium', PRICE: 'Продаётся отдельно' }}
							onChange={change}
						/>
						<PhotoField
							label='Обложка'
							value={form.banner}
							onChange={banner => change({ banner })}
						/>
					</div>
				</Card>

				<div className='flex flex-wrap items-center justify-between gap-3'>
					<Steps
						label='Дни'
						names={days.map((_, index) => `День ${index + 1}`)}
						value={day}
						marked={days.map(item => !isDayReady(item))}
						onChange={setDay}
						add='День'
						onAdd={
							days.length < LIMIT.days
								? () => {
										change({ days: [...days, { key: newKey(), meals: [newMeal()] }] })
										setDay(days.length)
									}
								: undefined
						}
					/>
					<div className='flex flex-wrap gap-2'>
						{days.length < LIMIT.days && (
							<Button
								onClick={() => {
									change({
										days: insertAt(days, day + 1, { key: newKey(), meals: meals.map(copyMeal) })
									})
									setDay(day + 1)
								}}
							>
								<Copy size={16} />
								Повторить день
							</Button>
						)}
						{days.length > 1 && (
							<Button
								look='danger'
								onClick={() => {
									change({ days: removeAt(days, day) })
									setDay(Math.max(0, day - 1))
								}}
							>
								Удалить день
							</Button>
						)}
					</div>
				</div>

				<DayTotal
					sum={daySums[day]}
					norm={norm}
				/>
				{meals.map((meal, index) => (
					<Meal
						key={meal.key}
						meal={meal}
						index={index}
						count={meals.length}
						onChange={next => setMeals(replaceAt(meals, index, () => next))}
						onMove={to => setMeals(swap(meals, index, to))}
						onRemove={() => setMeals(removeAt(meals, index))}
					/>
				))}
				{meals.length < LIMIT.meals && (
					<div>
						<Button onClick={() => setMeals([...meals, newMeal()])}>
							<Plus size={18} />
							Добавить приём пищи
						</Button>
					</div>
				)}
			</div>
			<SaveBar
				problem={problem}
				isBusy={isBusy}
			>
				{farDays.length
					? `${farDays.length > 1 ? 'Дни' : 'День'} ${farDays.join(', ')}: калорий больше чем на 10% в стороне от нормы. Сохранить можно, но лучше поправить количество.`
					: `${days.length} ${plural(days.length, 'день', 'дня', 'дней')}, калорийность близка к норме.`}
			</SaveBar>
		</form>
	)
}

const DayTotal = ({ sum, norm }: { sum: TSum; norm: TSum }) => (
	<Card title='За день'>
		<dl className='grid grid-cols-2 gap-3 md:grid-cols-4'>
			{(
				[
					['Калории', 'calories', 'ккал'],
					['Белки', 'protein', 'г'],
					['Жиры', 'oil', 'г'],
					['Углеводы', 'carb', 'г']
				] as [string, keyof TSum, string][]
			).map(([name, key, unit]) => {
				const isFar =
					norm[key] > 0 &&
					Math.abs(sum[key] - norm[key]) > norm[key] * (key === 'calories' ? TOLERANCE : 0.2)
				return (
					<div key={key}>
						<dt className='text-sm text-ink-soft'>{name}</dt>
						<dd
							className={isFar ? 'font-bold tabular-nums text-[#7A4B00]' : 'font-bold tabular-nums'}
						>
							{number(Math.round(sum[key]))}
							<span className='font-normal text-ink-soft'>
								{norm[key] > 0 && ` из ${number(norm[key])}`} {unit}
							</span>
						</dd>
					</div>
				)
			})}
		</dl>
	</Card>
)

const Meal = ({
	meal,
	index,
	count,
	onChange,
	onMove,
	onRemove
}: {
	meal: TMeal
	index: number
	count: number
	onChange: (meal: TMeal) => void
	onMove: (to: number) => void
	onRemove: () => void
}) => {
	const { products } = meal
	const [isPicking, setIsPicking] = useState(false)
	const set = (next: TProductRow[]) => onChange({ ...meal, products: next })
	const title = `Приём пищи ${index + 1}`
	const { calories } = sumOf(products)
	return (
		<Card
			title={
				<>
					{title}
					{calories > 0 && (
						<span className='ml-2 text-base font-normal text-ink-soft'>
							{number(Math.round(calories))} ккал
						</span>
					)}
				</>
			}
			action={
				<span className='flex flex-wrap items-center gap-2'>
					<Order
						name={title}
						index={index}
						count={count}
						onMove={onMove}
					/>
					<Button
						look='danger'
						onClick={onRemove}
					>
						Удалить
					</Button>
				</span>
			}
		>
			<ul>
				{products.map(({ amount, product }, position) => {
					const name = nameOf(product.name)
					return (
						<li
							key={`${product.id}-${position}`}
							className='flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-2 first:border-0'
						>
							<span className='min-w-0 flex-1 basis-40 break-words font-medium'>{name}</span>
							<label className='flex items-center gap-2 text-sm text-ink-soft'>
								<NumberInput
									aria-label={`${name}: количество`}
									aria-invalid={!(Number(amount) > 0)}
									hasFraction
									value={amount}
									maxLength={7}
									className='!w-20 text-right'
									onChange={value =>
										set(replaceAt(products, position, row => ({ ...row, amount: value })))
									}
								/>
								{product.type === 'PER_PIECE' ? 'шт' : 'г'}
							</label>
							<span className='w-20 text-right text-sm tabular-nums text-ink-soft'>
								{number(Math.round(sumOf([{ amount, product }]).calories))} ккал
							</span>
							<button
								type='button'
								aria-label={`Убрать «${name}»`}
								onClick={() => set(removeAt(products, position))}
								className='grid h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-ground hover:text-accent-deep'
							>
								<X size={18} />
							</button>
						</li>
					)
				})}
			</ul>
			{products.length < LIMIT.products && (
				<Button
					className='mt-2'
					onClick={() => setIsPicking(true)}
				>
					<Plus size={18} />
					Добавить продукт
				</Button>
			)}
			<details className='mt-4'>
				<summary className='cursor-pointer font-semibold'>
					Рекомендация, рецепты и фото
					{meal.recipes.length > 0 && (
						<span className='ml-2 font-normal text-ink-soft'>
							{meal.recipes.length}{' '}
							{plural(meal.recipes.length, 'вариант', 'варианта', 'вариантов')} приготовления
						</span>
					)}
				</summary>
				<div className='mt-4 grid gap-5'>
					<TextField
						label='Рекомендация'
						hint='Например, когда лучше поесть и чем заменить продукт.'
						rows={3}
						value={meal.recommendation}
						onChange={recommendation => onChange({ ...meal, recommendation })}
					/>
					<TextField
						label='Общий рецепт'
						hint='Показываем над вариантами. Если вариантов нет, это единственный рецепт.'
						rows={4}
						value={meal.recipe}
						onChange={recipe => onChange({ ...meal, recipe })}
					/>
					<Recipes
						recipes={meal.recipes}
						onChange={recipes => onChange({ ...meal, recipes })}
					/>
					<PhotoField
						label='Фото блюда'
						value={meal.photo}
						onChange={photo => onChange({ ...meal, photo })}
					/>
				</div>
			</details>
			{isPicking && (
				<Picker
					kind='products'
					title='Добавить продукт'
					taken={products.map(({ product }) => product.id)}
					onClose={() => setIsPicking(false)}
					onPick={product => {
						set([...products, { product, amount: product.type === 'PER_PIECE' ? '1' : '100' }])
						setIsPicking(false)
					}}
				/>
			)}
		</Card>
	)
}

/** Блюда из тех же продуктов: человек выбирает, что ему приготовить сегодня */
const Recipes = ({
	recipes,
	onChange
}: {
	recipes: TRecipe[]
	onChange: (recipes: TRecipe[]) => void
}) => (
	<div className='grid gap-3'>
		<div>
			<h4 className='font-semibold'>Варианты приготовления</h4>
			<p className='text-sm text-ink-soft'>
				Продукты и их количество одни и те же, меняется только способ. Человек выберет сам.
			</p>
		</div>
		{recipes.map((recipe, index) => {
			const name = `Вариант ${index + 1}`
			const set = (values: Partial<TRecipe>) =>
				onChange(replaceAt(recipes, index, item => ({ ...item, ...values })))
			return (
				<fieldset
					key={recipe.key}
					className='grid min-w-0 gap-4 rounded-xl border border-line p-4'
				>
					<legend className='sr-only'>{name}</legend>
					<div className='flex flex-wrap items-center justify-between gap-2'>
						<span className='font-semibold'>{name}</span>
						<span className='flex flex-wrap items-center gap-2'>
							<Order
								name={name}
								index={index}
								count={recipes.length}
								onMove={to => onChange(swap(recipes, index, to))}
							/>
							<Button
								look='danger'
								onClick={() => onChange(removeAt(recipes, index))}
							>
								Удалить
							</Button>
						</span>
					</div>
					<TextField
						label='Название блюда'
						maxLength={120}
						value={recipe.title}
						onChange={title => set({ title })}
					/>
					<div className='grid gap-3 sm:grid-cols-2'>
						<Field label='Способ'>
							{id => (
								<select
									id={id}
									value={recipe.way}
									onChange={({ target }) => set({ way: target.value as TCookingWay })}
									className='input'
								>
									{Object.entries(COOKING_WAYS).map(([way, title]) => (
										<option
											key={way}
											value={way}
										>
											{title}
										</option>
									))}
								</select>
							)}
						</Field>
						<Field label='Время, минут'>
							{id => (
								<NumberInput
									id={id}
									value={recipe.minutes}
									placeholder='35'
									maxLength={3}
									onChange={minutes => set({ minutes })}
								/>
							)}
						</Field>
					</div>
					<TextField
						label='Как готовить'
						hint='По шагам. Количество продуктов не пишите: порции у каждого человека свои.'
						rows={5}
						value={recipe.text}
						onChange={text => set({ text })}
					/>
				</fieldset>
			)
		})}
		{recipes.length < LIMIT.recipes && (
			<div>
				<Button onClick={() => onChange([...recipes, newRecipe()])}>
					<Plus size={18} />
					Добавить вариант
				</Button>
			</div>
		)}
	</div>
)
