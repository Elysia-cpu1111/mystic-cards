import { useEffect, useRef, useState } from 'react'
import { FORTUNE_DIMENSIONS } from '../data/cards'
import { makeCardFace } from '../data/deck'

export default function FortunePanel({ card, reading, onClose }) {
  const dialog = useRef(null)
  const face = useRef(null)
  const [shareMessage, setShareMessage] = useState('')
  const { fortune, lucky, whisper } = reading

  useEffect(() => {
    const panel = dialog.current
    makeCardFace(card, face.current)
    panel.showModal()
    return () => panel.close()
  }, [card])

  async function share() {
    const text = ['紫晶谕示 · ' + card.name, '「' + card.oracle + '」', card.explanation].join('\n')
    try {
      if (navigator.share) {
        await navigator.share({ title: '紫晶谕示', text })
      } else {
        await navigator.clipboard.writeText(text)
        setShareMessage('已复制到剪贴板。')
      }
    } catch (err) {
      if (err.name !== 'AbortError') setShareMessage('分享失败，请重试。')
    }
  }

  return (
    <dialog ref={dialog} className="fortune-panel" aria-labelledby="card-name"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <div className="reading-layout">
        <div className="reading-art">
          <canvas ref={face} role="img" aria-label={card.name + '牌面插画'} />
        </div>
        <div className="reading-content">
          <p className="reading-group">{card.group}</p>
          <h2 id="card-name">{card.name}</h2>
          <blockquote>「{card.oracle}」</blockquote>
          <p className="reading-explanation">{card.explanation}</p>
          <dl className="fortune-dimensions" aria-label="今日运势">
            {FORTUNE_DIMENSIONS.map(dim => (
              <div key={dim}>
                <dt>{dim}</dt>
                <dd aria-label={fortune[dim] + ' 星，共 5 星'}>{'★'.repeat(fortune[dim])}{'☆'.repeat(5 - fortune[dim])}</dd>
              </div>
            ))}
          </dl>
          <p className="reading-whisper">{whisper}</p>
          <p className="reading-lucky">幸运数字 {lucky.number} · {lucky.color} · {lucky.direction}</p>
          <div className="reading-actions">
            <button type="button" className="action-button" onClick={onClose}>再抽一张</button>
            <button type="button" className="camera-button" onClick={share}>分享谕示</button>
          </div>
          <span className="share-message" role="status">{shareMessage}</span>
        </div>
      </div>
    </dialog>
  )
}
