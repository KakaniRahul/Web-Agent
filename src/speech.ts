import { useEffect, useRef, useState } from 'react'

type Result = { isFinal: boolean; 0: { transcript: string; confidence?: number } }
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onresult: ((event: { resultIndex: number; results: ArrayLike<Result> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  start: () => void; abort: () => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

export function useVoice(onText: (text: string, final: boolean, confidence: number | undefined, commands: boolean) => void, suspended: boolean) {
  const Constructor = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition
  const callback = useRef(onText)
  callback.current = onText
  const current = useRef<Recognition | null>(null)
  const [mode, setMode] = useState<'dictation' | 'commands' | null>(null)
  const [notice, setNotice] = useState('')
  const [transcript, setTranscript] = useState('')
  const [retry, setRetry] = useState(0)
  const [confidence, setConfidence] = useState<number>()

  function suspend() {
    const recognition = current.current
    current.current = null
    recognition?.abort()
  }
  function toggle(commands = false) {
    if (mode) { suspend(); setMode(null); setNotice('Microphone off.'); return }
    if (!Constructor) { setNotice('Voice input is unavailable here. Run commands with the text field instead.'); return }
    setMode(commands ? 'commands' : 'dictation')
    setNotice('Requesting microphone access…')
  }

  useEffect(() => {
    if (!mode || !Constructor) return
    if (suspended) { setNotice('Listening paused while the agent speaks.'); return }
    const timer = window.setTimeout(() => {
      const recognition = new Constructor()
      current.current = recognition
      recognition.lang = 'en'
      recognition.interimResults = true
      recognition.continuous = mode === 'commands'
      recognition.onstart = () => { if (current.current === recognition) setNotice('Listening…') }
      recognition.onresult = event => {
        for (const result of Array.from(event.results).slice(event.resultIndex)) {
          if (current.current !== recognition) break
          const { transcript: spoken, confidence: score } = result[0]
          const value = spoken.trim()
          if (!value) continue
          setTranscript(value)
          setConfidence(result.isFinal ? score : undefined)
          callback.current(value, result.isFinal, score, mode === 'commands')
        }
      }
      recognition.onerror = event => {
        if (current.current !== recognition) return
        current.current = null
        setMode(null)
        const permission = ['not-allowed', 'service-not-allowed'].includes(event.error)
        setNotice(permission ? 'Microphone permission denied. Enable it in your browser or use the text command.' : 'Voice input stopped. Try the microphone again or use the text command.')
      }
      recognition.onend = () => {
        if (current.current !== recognition) return
        current.current = null
        if (mode === 'commands') setRetry(value => value + 1)
        else { setMode(null); setNotice('Dictation ended. You can edit your instruction.') }
      }
      try { recognition.start() } catch { setMode(null); setNotice('Microphone could not start. Use the text command or try again.') }
    }, 220)
    return () => { window.clearTimeout(timer); suspend() }
  }, [mode, suspended, retry, Constructor])

  return { toggle, suspend, listening: Boolean(mode), supported: Boolean(Constructor), notice, transcript, confidence }
}

export function useSpeaker(rate: number, voiceURI: string) {
  const supported = 'speechSynthesis' in window
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle')
  const [notice, setNotice] = useState('')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    if (!supported) return
    const refresh = () => setVoices(window.speechSynthesis.getVoices())
    refresh()
    window.speechSynthesis.addEventListener('voiceschanged', refresh)
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', refresh); window.speechSynthesis.cancel() }
  }, [supported])

  function speak(text: string) {
    if (!supported) { setNotice('Audio playback is unavailable here. The transcript is still available.'); return }
    const message = new SpeechSynthesisUtterance(text)
    current.current = message
    window.speechSynthesis.cancel()
    window.speechSynthesis.resume()
    message.rate = rate
    message.voice = voices.find(item => item.voiceURI === voiceURI) ?? null
    message.onend = () => { if (current.current === message) setState('idle') }
    message.onerror = () => {
      if (current.current !== message) return
      setState('idle')
      setNotice('Audio playback could not finish. The transcript remains available.')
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
  function stop() {
    current.current = null
    if (supported) window.speechSynthesis.cancel()
    setState('idle')
  }

  return { speak, pause, stop, state, notice, supported, voices }
}

