import { useCallback, useEffect, useRef, useState } from 'react'

const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task'
const NONE = 'None'

export default function useGesture(onGesture) {
  const videoRef = useRef(null)
  const sessionRef = useRef(null)
  const [gesture, setGesture] = useState(NONE)
  const [phase, setPhase] = useState('off')
  const [error, setError] = useState('')

  const releaseCamera = useCallback(() => {
    const session = sessionRef.current
    if (!session) return
    sessionRef.current = null
    cancelAnimationFrame(session.frame)
    session.stream?.getTracks().forEach(track => track.stop())
    session.recognizer?.close()
    session.video.srcObject = null
  }, [])

  const stopCamera = useCallback(() => {
    releaseCamera()
    setGesture(NONE)
    setPhase('off')
  }, [releaseCamera])

  const startCamera = useCallback(async () => {
    if (sessionRef.current || !videoRef.current) return
    setPhase('loading')
    setError('')
    const session = { video: videoRef.current }
    sessionRef.current = session
    const isCurrent = () => sessionRef.current === session

    function fail(message) {
      if (!isCurrent()) return
      releaseCamera()
      setGesture(NONE)
      setError(message)
      setPhase('error')
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        fail('请在 HTTPS 页面或 localhost 上开启摄像头。')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      })
      if (!isCurrent()) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      session.stream = stream
      stream.getVideoTracks().forEach(track => {
        track.addEventListener('ended', () => fail('摄像头连接已中断，可以重新开启。'), { once: true })
      })
      session.video.srcObject = stream
      await session.video.play()
      if (!isCurrent()) return

      const { createRecognizer } = await import('./gestureModel.js')
      const recognizer = await createRecognizer(MODEL_URL)
      if (!isCurrent()) {
        recognizer.close()
        return
      }
      session.recognizer = recognizer

      let lastTick = -Infinity
      let lastVideoTime = -1
      let candidate = NONE
      let matches = 0
      let stable = NONE

      function recognize(now) {
        if (!isCurrent()) return
        session.frame = requestAnimationFrame(recognize)
        const { video } = session
        if (now - lastTick < 55 || video.readyState < 2 || video.currentTime === lastVideoTime) return
        lastTick = now
        lastVideoTime = video.currentTime

        try {
          const result = recognizer.recognizeForVideo(video, now).gestures[0]?.[0]
          const label = result?.categoryName
          const supported = label === 'Open_Palm' || label === 'Closed_Fist'
          const next = supported && result.score >= 0.65 ? label : NONE

          matches = next === candidate ? matches + 1 : 1
          candidate = next
          if (matches < 3 || stable === candidate) return
          stable = candidate
          setGesture(stable)
          onGesture(stable)
        } catch {
          fail('手势识别已中断，可以重新开启摄像头。')
        }
      }

      setPhase('active')
      session.frame = requestAnimationFrame(recognize)
    } catch (err) {
      const message = err.name === 'NotAllowedError'
        ? '请在浏览器中允许本站使用摄像头。'
        : err.name === 'NotFoundError'
          ? '没有找到可用的摄像头。'
          : session.stream ? '手势识别模型加载失败，请重试。' : '摄像头无法启动，请检查设备是否被占用。'
      fail(message)
    }
  }, [onGesture, releaseCamera])

  useEffect(() => releaseCamera, [releaseCamera])
  return { gesture, phase, error, videoRef, startCamera, stopCamera }
}
