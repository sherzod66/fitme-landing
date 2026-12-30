import type { ReactNode } from 'react'

/** Полосы с подписями: чем длиннее полоса, тем больше доля */
export const Bars = ({
	items,
	max
}: {
	items: { name: string; value: number; text: ReactNode; hint?: ReactNode }[]
	max: number
}) => (
	<ul className='grid gap-3 md:gap-2'>
		{items.map(({ name, value, text, hint }) => (
			<li
				key={name}
				className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 md:grid-cols-[200px_minmax(0,1fr)_110px_64px]'
			>
				<span className='md:order-1'>{name}</span>
				<b className='text-right tabular-nums md:order-3'>{text}</b>
				<span
					aria-hidden
					className='h-5 overflow-hidden rounded-md bg-ground md:order-2'
				>
					<span
						className='block h-full rounded-md bg-accent'
						style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }}
					/>
				</span>
				<span className='min-w-12 text-right text-sm tabular-nums text-ink-soft md:order-4'>
					{hint}
				</span>
			</li>
		))}
	</ul>
)
