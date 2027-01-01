import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { Layout } from './Layout'
import { ApiError, getMe, setSignedOutHandler } from './api'
import { SignIn } from './pages/SignIn'
import { StaffContext, useStaff } from './session'
import type { TSection } from './types'
import { Button, Notice, Skeleton } from './ui'

// Каждый раздел загружается, только когда его открывают
const page = <K extends string>(load: () => Promise<Record<K, () => ReactNode>>, name: K) =>
	lazy(async () => ({ default: (await load())[name] }))

const Dashboard = page(() => import('./pages/Dashboard'), 'Dashboard')
const Analytics = page(() => import('./pages/Analytics'), 'Analytics')
const Money = page(() => import('./money/Money'), 'Money')
const PaymentCard = page(() => import('./money/PaymentCard'), 'PaymentCard')
const PayoutCard = page(() => import('./money/Payouts'), 'PayoutCard')
const Tasks = page(() => import('./pages/Tasks'), 'Tasks')
const TaskCard = page(() => import('./pages/TaskCard'), 'TaskCard')
const Tickets = page(() => import('./pages/Tickets'), 'Tickets')
const TicketCard = page(() => import('./pages/TicketCard'), 'TicketCard')
const Mailings = page(() => import('./pages/Mailings'), 'Mailings')
const RuleForm = page(() => import('./pages/RuleForm'), 'RuleForm')
const MailingForm = page(() => import('./pages/MailingForm'), 'MailingForm')
const Team = page(() => import('./pages/Team'), 'Team')
const Users = page(() => import('./pages/Users'), 'Users')
const UserCard = page(() => import('./pages/UserCard'), 'UserCard')
const Trainers = page(() => import('./pages/Trainers'), 'Trainers')
const TrainerCard = page(() => import('./pages/TrainerCard'), 'TrainerCard')
const Complaints = page(() => import('./pages/Complaints'), 'Complaints')
const ComplaintCard = page(() => import('./pages/ComplaintCard'), 'ComplaintCard')
const Moderation = page(() => import('./pages/Moderation'), 'Moderation')
const Plans = page(() => import('./pages/Plans'), 'Plans')
const PlanCard = page(() => import('./pages/PlanCard'), 'PlanCard')
const Builder = page(() => import('./pages/Builder'), 'Builder')
const Texts = page(() => import('./pages/Texts'), 'Texts')
const Ads = page(() => import('./ads/Ads'), 'Ads')
const CampaignCard = page(() => import('./ads/CampaignCard'), 'CampaignCard')
const BonusCard = page(() => import('./ads/BonusCard'), 'BonusCard')
const BonusForm = page(() => import('./ads/BonusForm'), 'BonusForm')
const CampaignForm = page(() => import('./ads/CampaignForm'), 'CampaignForm')
const Bases = page(() => import('./pages/Bases'), 'Bases')
const Technique = page(() => import('./pages/Technique'), 'Technique')
const Staff = page(() => import('./pages/Staff'), 'Staff')
const StaffCard = page(() => import('./pages/StaffCard'), 'StaffCard')
const Marathons = page(() => import('./marathon/Marathons'), 'Marathons')
const Requests = page(() => import('./marathon/Requests'), 'Requests')
const Doubts = page(() => import('./marathon/Doubts'), 'Doubts')
const MarathonForm = page(() => import('./marathon/MarathonForm'), 'MarathonForm')
const MarathonTasks = page(() => import('./marathon/MarathonTasks'), 'MarathonTasks')
const MarathonCard = page(() => import('./marathon/MarathonCard'), 'MarathonCard')
const MemberCard = page(() => import('./marathon/MemberCard'), 'MemberCard')
const Challenges = page(() => import('./challenge/Challenges'), 'Challenges')
const ChallengeCard = page(() => import('./challenge/ChallengeCard'), 'ChallengeCard')
const Journal = page(() => import('./pages/Journal'), 'Journal')

const Allowed = ({ section, children }: { section: TSection; children: ReactNode }) =>
	useStaff().rights[section] === 'none' ? (
		<Notice>У вашей роли нет доступа к этому разделу. Права меняет супер-админ.</Notice>
	) : (
		children
	)

export const App = () => {
	const client = useQueryClient()
	const { data: staff, error, refetch } = useQuery({ queryKey: ['me'], queryFn: getMe })

	useEffect(() => {
		setSignedOutHandler(() => {
			// Данные прошлого сотрудника в памяти не остаются
			if (client.getQueryData(['me'])) {
				client.clear()
				void refetch()
			}
		})
	}, [client, refetch])

	if (error instanceof ApiError && error.status === 401)
		return <SignIn onDone={me => client.setQueryData(['me'], me)} />
	if (error)
		return (
			<main className='mx-auto grid max-w-md gap-4 px-4 pt-24'>
				<Notice>{error.message}</Notice>
				<Button onClick={() => refetch()}>Попробовать ещё раз</Button>
			</main>
		)
	if (!staff) return null

	const open = (section: TSection, element: ReactNode) => (
		<Allowed section={section}>{element}</Allowed>
	)
	return (
		<StaffContext.Provider value={staff}>
			<Layout>
				<Suspense fallback={<Skeleton />}>
					<Routes>
						<Route
							path='/'
							element={<Dashboard />}
						/>
						<Route
							path='/analytics/:kind?'
							element={open('payments', <Analytics />)}
						/>
						{/* Какие вкладки открыты сотруднику, решает сама страница */}
						<Route
							path='/money/:tab?'
							element={<Money />}
						/>
						<Route
							path='/money/payments/:id'
							element={open('payments', <PaymentCard />)}
						/>
						<Route
							path='/money/payouts/:id'
							element={open('payments', <PayoutCard />)}
						/>
						<Route
							path='/tasks'
							element={<Tasks />}
						/>
						<Route
							path='/tasks/:id'
							element={<TaskCard />}
						/>
						<Route
							path='/tickets'
							element={open('crm', <Tickets />)}
						/>
						<Route
							path='/tickets/:id'
							element={open('crm', <TicketCard />)}
						/>
						<Route
							path='/mailings/:tab?'
							element={open('mailings', <Mailings />)}
						/>
						<Route
							path='/mailings/rules/:id'
							element={open('mailings', <RuleForm />)}
						/>
						<Route
							path='/mailings/letters/:id'
							element={open('mailings', <MailingForm />)}
						/>
						<Route
							path='/team/:tab?'
							element={open('crm', <Team />)}
						/>
						<Route
							path='/users'
							element={open('users', <Users />)}
						/>
						<Route
							path='/users/:id'
							element={open('users', <UserCard />)}
						/>
						<Route
							path='/trainers'
							element={open('trainers', <Trainers />)}
						/>
						<Route
							path='/trainers/:id'
							element={open('trainers', <TrainerCard />)}
						/>
						<Route
							path='/complaints'
							element={open('trainers', <Complaints />)}
						/>
						<Route
							path='/complaints/:id'
							element={open('trainers', <ComplaintCard />)}
						/>
						<Route
							path='/moderation/:tab?'
							element={open('trainers', <Moderation />)}
						/>
						<Route
							path='/plans/:kind'
							element={open('programs', <Plans />)}
						/>
						<Route
							path='/plans/:kind/new'
							element={open('programs', <Builder />)}
						/>
						<Route
							path='/plans/:kind/:id/edit'
							element={open('programs', <Builder />)}
						/>
						<Route
							path='/ads'
							element={open('ads', <Ads />)}
						/>
						<Route
							path='/ads/bonuses/new'
							element={open('ads', <BonusForm />)}
						/>
						<Route
							path='/ads/bonuses/:id'
							element={open('ads', <BonusCard />)}
						/>
						<Route
							path='/ads/bonuses/:id/edit'
							element={open('ads', <BonusForm />)}
						/>
						<Route
							path='/ads/new'
							element={open('ads', <CampaignForm />)}
						/>
						<Route
							path='/ads/:id'
							element={open('ads', <CampaignCard />)}
						/>
						<Route
							path='/ads/:id/edit'
							element={open('ads', <CampaignForm />)}
						/>
						<Route
							path='/texts'
							element={open('settings', <Texts />)}
						/>
						<Route
							path='/plans/:kind/:id'
							element={open('programs', <PlanCard />)}
						/>
						<Route
							path='/challenges'
							element={open('challenges', <Challenges />)}
						/>
						<Route
							path='/challenges/:id'
							element={open('challenges', <ChallengeCard />)}
						/>
						<Route
							path='/bases/exercises/:id/technique'
							element={open('programs', <Technique />)}
						/>
						<Route
							path='/bases/:kind'
							element={open('programs', <Bases />)}
						/>
						<Route
							path='/marathons'
							element={open('marathons', <Marathons />)}
						/>
						<Route
							path='/marathons/requests'
							element={open('marathons', <Requests />)}
						/>
						<Route
							path='/marathons/doubts'
							element={open('marathons', <Doubts />)}
						/>
						<Route
							path='/marathons/new'
							element={open('marathons', <MarathonForm />)}
						/>
						<Route
							path='/marathons/:id/edit'
							element={open('marathons', <MarathonForm />)}
						/>
						<Route
							path='/marathons/:id/tasks'
							element={open('marathons', <MarathonTasks />)}
						/>
						<Route
							path='/marathons/:id/members/:memberId'
							element={open('marathons', <MemberCard />)}
						/>
						<Route
							path='/marathons/:id/:tab?'
							element={open('marathons', <MarathonCard />)}
						/>
						<Route
							path='/staff'
							element={open('staff', <Staff />)}
						/>
						<Route
							path='/staff/:id'
							element={open('staff', <StaffCard />)}
						/>
						<Route
							path='/journal'
							element={open('journal', <Journal />)}
						/>
						<Route
							path='*'
							element={
								<Navigate
									to='/'
									replace
								/>
							}
						/>
					</Routes>
				</Suspense>
			</Layout>
		</StaffContext.Provider>
	)
}
