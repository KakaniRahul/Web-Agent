import { useEffect, useRef, useState } from 'react'

type RecognitionEvent = {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}
type Recognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

export function useVoice(onText: (value: string, final: boolean) => void) {
  const Constructor = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition
  const current = useRef<Recognition | null>(null)
  const [listening, setListening] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => () => { current.current?.abort() }, [])

  function toggle() {
    if (current.current) {
      current.current.stop()
      return
    }
    if (!Constructor) {
      setNotice('Voice input is unavailable in this browser. You can type your instruction.')
      return
    }
    const recognition = new Constructor()
    let reportedError = false
    let receivedText = false
    recognition.lang = navigator.language || 'en'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onstart = () => { setListening(true); setNotice('Listening…') }
    recognition.onresult = event => {
      const value = Array.from(event.results).map(result => result[0].transcript).join(' ').trim()
      if (!value) return
      receivedText = true
      onText(value, Array.from(event.results).every(result => result.isFinal))
    }
    recognition.onerror = event => {
      reportedError = true
      const permission = event.error === 'not-allowed' || event.error === 'service-not-allowed'
      setNotice(permission ? 'Microphone access was denied. You can type your instruction.' : 'Voice input could not finish. Try again or type your instruction.')
    }
    recognition.onend = () => {
      current.current = null
      setListening(false)
      if (!reportedError) setNotice(receivedText ? 'Voice input ended. You can edit the transcript.' : 'Voice input ended. You can type or try again.')
    }
    try {
      current.current = recognition
      recognition.start()
      setNotice('Requesting microphone access…')
    } catch {
      current.current = null
      setNotice('Microphone could not start. You can type your instruction.')
    }
  }
  return { toggle, listening, notice, supported: Boolean(Constructor) }
}

export function useSpeaker(rate: number) {
  const supported = 'speechSynthesis' in window
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle')
  const [notice, setNotice] = useState('')
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => () => { if (supported) window.speechSynthesis.cancel() }, [supported])

  function speak(text: string) {
    if (!supported) {
      setNotice('Audio playback is unavailable in this browser. The transcript is available below.')
      return
    }
    const message = new SpeechSynthesisUtterance(text)
    current.current = message
    window.speechSynthesis.cancel()
    message.rate = rate
    message.onend = () => {
      if (current.current === message) setState('idle')
    }
    message.onerror = () => {
      if (current.current !== message) return
      setState('idle')
      setNotice('Audio playback could not start. The transcript remains available.')
    }
    setNotice('')
    setState('speaking')
    window.speechSynthesis.speak(message)
  }

  function pause() {
    if (!supported || state === 'idle') return
    if (state === 'paused') window.speechSynthesis.resume()
    else window.speechSynthesis.pause()
    setState(state === 'paused' ? 'speaking' : 'paused')
  }

  return { speak, pause, state, notice, supported }
}


