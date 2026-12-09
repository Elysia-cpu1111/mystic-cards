import { useCallback, useEffect, useReducer, useRef } from 'react'
import Scene3D from './components/Scene3D'
import FortunePanel from './components/FortunePanel'
import useGesture from './hooks/useGesture'
import useAudio from './hooks/useAudio'
import { FORTUNE_DIMENSIONS, CRYSTAL_WHISPERS } from './data/cards'
import { DECK, shuffleDeck } from './data/deck'
import './App.css'

const COLLECTION_KEY = 'crystal-collection'
const cardIds = new Set(DECK.map(card => card.id))

function getCollection() {
  try {
    const stored = JSON.parse(localStorage.getItem(COLLECTION_KEY))
    if (Array.isArray(stored)) return [...new Set(stored.filter(id => cardIds.has(id)))]
  } catch {
    // Drawing is available when storage is disabled.
  }
  return []
}

function initialRound() {
  return { phase: 'ready', remaining: shuffleDeck(), card: null, reading: null, collection: getCollection() }
}

function roundReducer(round, action) {
  switch (action.type) {
    case 'spin':
      return round.phase === 'ready' ? { ...round, phase: 'spinning' } : round
    case 'draw': {
      if (round.phase !== 'spinning') return round
      const [card, ...remaining] = round.remaining.length ? round.remaining : action.nextDeck
      return { ...round, phase: 'revealing', card, remaining, reading: action.reading }
    }
    case 'reveal':
      return round.phase === 'revealing'
        ? { ...round, phase: 'reading', collection: [...new Set([...round.collection, round.card.id])] }
        : round
    case 'reset':
      return round.phase === 'reading'
        ? { ...round, phase: 'ready', card: null, reading: null }
        : round
    default:
      return round
  }
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

const roundText = {
  ready: '张开手掌或点击下方按钮，转动牌阵。',
  spinning: '握拳或点击下方按钮，让牌阵停下并抽牌。',
  revealing: '牌阵已停下，正在翻开你的牌。',
  reading: '牌已翻开。',
}

const gestureText = {
  Open_Palm: '已识别张掌',
  Closed_Fist: '已识别握拳',
  None: '等待手势',
}

export default function App() {
  const [round, dispatch] = useReducer(roundReducer, undefined, initialRound)
  const spinButton = useRef(null)
  const { playDraw, playReveal } = useAudio()

  const spin = useCallback(() => dispatch({ type: 'spin' }), [])
  const draw = useCallback(() => dispatch({
    type: 'draw',
    nextDeck: shuffleDeck(),
    reading: {
      fortune: Object.fromEntries(FORTUNE_DIMENSIONS.map(dim => [dim, 3 + Math.floor(Math.random() * 3)])),
      whisper: pick(CRYSTAL_WHISPERS),
      lucky: {
        number: 1 + Math.floor(Math.random() * 9),
        color: pick(['银紫色', '深蓝色', '金橙色', '月白色', '星灰色']),
        direction: pick(['东南', '西北', '正北', '西南', '正东']),
      },
    },
  }), [])
  const reveal = useCallback(() => dispatch({ type: 'reveal' }), [])
  const handleGesture = useCallback(gesture => {
    if (gesture === 'Open_Palm') spin()
    if (gesture === 'Closed_Fist') draw()
  }, [draw, spin])
  const { phase: cameraPhase, gesture, error: cameraError, videoRef, startCamera, stopCamera } = useGesture(handleGesture)

  useEffect(() => {
    try {
      if (round.phase === 'revealing') playDraw()
      if (round.phase === 'reading') playReveal()
    } catch {
      // Audio support is optional.
    }
  }, [round.phase, playDraw, playReveal])

  useEffect(() => {
    if (round.phase !== 'reading') return
    try {
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(round.collection))
    } catch {
      // Drawing is available when storage is disabled.
    }
  }, [round.phase, round.collection])

  function reset() {
    dispatch({ type: 'reset' })
    requestAnimationFrame(() => spinButton.current?.focus())
  }

  const { phase, card, collection, reading } = round
  const cameraOn = cameraPhase === 'active' || cameraPhase === 'loading'

  return (
    <main className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">✧</span>
          <span>CRYSTAL ORACLE</span>
        </div>
        <span className="collected">已收集 <strong>{collection.length}</strong> / {DECK.length}</span>
      </header>

      <section className="experience" aria-labelledby="title">
        <div className="experience-heading">
          <h1 id="title">紫晶谕示</h1>
          <p>78 张塔罗牌 · 12 张原创谕示牌</p>
        </div>

        <div className="stage">
          <Scene3D spinning={phase === 'spinning'} drawnCard={card} onRevealDone={reveal} />
          <div className="camera-corner">
            <div className="camera-preview" hidden={cameraPhase !== 'active'}>
              <video ref={videoRef} autoPlay playsInline muted aria-label="摄像头预览" />
              <span aria-live="polite">{gestureText[gesture]}</span>
            </div>
            <button className="camera-button" type="button" onClick={cameraOn ? stopCamera : startCamera}>
              {cameraPhase === 'loading' ? '取消开启' : cameraOn ? '关闭摄像头' : '开启摄像头'}
            </button>
          </div>
          <p className="stage-error" role="status">
            {cameraPhase === 'loading' ? '正在打开摄像头并载入手势模型…' : cameraError && !cameraOn ? cameraError : ''}
          </p>
        </div>

        <div className="draw-controls">
          <p role="status">{roundText[phase]}</p>
          <div className="actions">
            <button ref={spinButton} type="button" className="action-button" onClick={spin} disabled={phase !== 'ready'}>
              <span aria-hidden="true">✋</span> 转动牌阵
            </button>
            <button type="button" className="action-button" onClick={draw} disabled={phase !== 'spinning'}>
              <span aria-hidden="true">✊</span> 停止并抽牌
            </button>
          </div>
        </div>
      </section>

      <footer className="app-footer">Created by 恋</footer>

      {phase === 'reading' && (
        <FortunePanel card={card} reading={reading} onClose={reset} />
      )}
    </main>
  )
}
