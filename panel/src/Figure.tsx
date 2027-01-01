import { Pause, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { techniquePage } from './api'
import type { TTechniqueDoc } from './types'
import { Button, Tabs } from './ui'

const VIEWS = { front: 'Спереди', side: 'Сбоку', back: 'Сзади' }
type TFigure = 'male' | 'female'

/**
 * Фигура показывает движение. Страница с ней тяжёлая и лежит на сервере, поэтому она
 * в отдельной рамке без доступа к панели: общаемся с ней только сообщениями
 */
export const Figure = ({ doc }: { doc: TTechniqueDoc }) => {
	const frame = useRef<HTMLIFrameElement>(null)
	const [isLoaded, setLoaded] = useState(false)
	const [isPaused, setPaused] = useState(false)
	const [isSlow, setSlow] = useState(false)
	const [hasMuscles, setMuscles] = useState(true)
	const [figure, setFigure] = useState<TFigure>('male')
	const [time, setTime] = useState(0)
	const [failure, setFailure] = useState('')
	const send = useCallback(
		(message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), '*'),
		[]
	)
	useEffect(() => {
		const listen = ({ source, data }: MessageEvent) => {
			if (source !== frame.current?.contentWindow || typeof data !== 'string') return
			let event: { type?: string; value?: number; message?: string }
			try {
				event = JSON.parse(data)
			} catch {
				return
			}
			if (event.type === 'loaded') setLoaded(true)
			if (event.type === 'ready') setFailure('')
			if (event.type === 'time' && typeof event.value === 'number') setTime(event.value)
			if (event.type === 'error') setFailure(event.message || 'Фигура не смогла показать движение.')
		}
		window.addEventListener('message', listen)
		return () => window.removeEventListener('message', listen)
	}, [])
	useEffect(() => {
		if (isLoaded)
			send({
				type: 'set',
				doc,
				figure,
				lang: 'ru',
				theme: 'light',
				background: '#F4F4F5',
				interactive: true
			})
	}, [isLoaded, send, doc, figure])

	return (
		<>
			<iframe
				ref={frame}
				title='Фигура показывает движение'
				src={techniquePage}
				sandbox='allow-scripts'
				className='aspect-[4/5] max-h-[62vh] w-full rounded-2xl bg-ground'
			/>
			{failure && <p className='mt-2 text-sm text-[#A30B0B]'>{failure}</p>}
			<div className='mt-3 flex items-center gap-3'>
				<Button
					look='main'
					aria-label={isPaused ? 'Продолжить показ' : 'Остановить показ'}
					onClick={() => {
						send({ type: isPaused ? 'play' : 'pause' })
						setPaused(!isPaused)
					}}
				>
					{isPaused ? <Play size={18} /> : <Pause size={18} />}
				</Button>
				<input
					type='range'
					aria-label='Момент движения'
					min={0}
					max={1}
					step={0.005}
					value={time}
					onChange={({ target }) => {
						const value = Number(target.value)
						send({ type: 'time', value })
						setTime(value)
						setPaused(true)
					}}
					className='min-w-0 flex-1 accent-accent'
				/>
			</div>
			<div className='mt-3 flex flex-wrap gap-2'>
				{Object.entries(VIEWS).map(([value, text]) => (
					<Button
						key={value}
						onClick={() => send({ type: 'view', value })}
					>
						{text}
					</Button>
				))}
				<Button
					aria-pressed={isSlow}
					onClick={() => {
						send({ type: 'speed', value: isSlow ? 1 : 0.5 })
						setSlow(!isSlow)
					}}
				>
					{isSlow ? 'Обычная скорость' : 'Медленно'}
				</Button>
				<Button
					aria-pressed={hasMuscles}
					onClick={() => {
						send({ type: 'muscles', value: !hasMuscles })
						setMuscles(!hasMuscles)
					}}
				>
					{hasMuscles ? 'Скрыть мышцы' : 'Показать мышцы'}
				</Button>
			</div>
			<div className='mt-3'>
				<Tabs<TFigure>
					label='Фигура'
					items={[
						{ value: 'male', text: 'Мужская фигура' },
						{ value: 'female', text: 'Женская фигура' }
					]}
					value={figure}
					onChange={setFigure}
				/>
			</div>
		</>
	)
}
