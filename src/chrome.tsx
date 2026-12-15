import { useEffect, useRef, type ReactNode } from 'react'
import { CircleHelp, RotateCcw, X } from 'lucide-react'
import { detailLevels, type Detail } from './agent-assist'

export type Preferences = { contrast: boolean; scale: number; rate: number; motion: boolean; spoken: boolean; notices: boolean; line: number; letter: number; readable: boolean; targets: boolean; opaque: boolean; voiceURI: string; detail: Detail; keyboard: boolean }
export const defaults: Preferences = { contrast: false, scale: 100, rate: 1, motion: false, spoken: false, notices: true, line: 1.55, letter: 0, readable: false, targets: false, opaque: false, voiceURI: '', detail: 'Standard', keyboard: true }

export function readStored<T,>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
export function writeStored(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage is optional in a preview. */ }
}
export function Waymark({ person = false }: { person?: boolean }) {
  if (person) return <svg width="27" height="32" viewBox="0 0 28 32" aria-hidden="true"><circle cx="14" cy="5" r="2.7" fill="currentColor" /><path d="M3 12h22M14 12v8m0-2-6 11m6-11 6 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  return <svg width="45" height="25" viewBox="0 0 50 27" aria-hidden="true"><path d="M2 23C11 22 16 3 25 3s14 19 23 20" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" /></svg>
}
export function Environment() {
  return <div className="environment" aria-hidden="true">
    <svg className="cartography" viewBox="0 0 1440 810" preserveAspectRatio="none">
      <defs>
        <linearGradient id="orbit-ink" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#9d7d58" stopOpacity=".76" /><stop offset="1" stopColor="#bca58b" stopOpacity="0" /></linearGradient>
        <radialGradient id="waypoint"><stop stopColor="#f4cd8f" /><stop offset="1" stopColor="#d9a969" /></radialGradient>
      </defs>
      <path d="M42 635C130 323 390 115 685 115c296 0 562 210 635 505" stroke="url(#orbit-ink)" />
      <path d="M966 815c122-157 291-232 478-228" stroke="#ae9578" strokeOpacity=".46" />
      <path d="M32 0v194M1407 0v193M0 115h180M1440 128h-165M1407 703v107M1340 751h100" stroke="#aa8d70" strokeOpacity=".28" />
      <path d="M25 115h14m-7-7v14m1368 629h14m-7-7v14" stroke="#aa8d70" strokeOpacity=".4" />
      <circle className="orb-point" cx="977" cy="182" r="6.8" fill="url(#waypoint)" stroke="#fff4dc" strokeWidth="1.4" />
    </svg>
  </div>
}
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === ref.current) close() }}>
    <section className="dialog-body">
      <div className="dialog-head"><h2 id="dialog-title">{title}</h2><button autoFocus className="icon-button" type="button" aria-label="Close dialog" onClick={close}><X size={21} /></button></div>
      {children}
    </section>
  </dialog>
}
export function Range({ label, value, min, max, step, unit, change }: { label: string; value: number; min: number; max: number; step: number; unit: string; change: (value: number) => void }) {
  const id = 'range-' + label.toLowerCase().replaceAll(' ', '-')
  return <div className="setting range"><label htmlFor={id}>{label}</label><input id={id} type="range" min={min} max={max} step={step} value={value} onChange={event => change(event.target.valueAsNumber)} /><output htmlFor={id}>{value}{unit}</output></div>
}
export function Settings({ prefs, change, reset, help, voices }: { prefs: Preferences; change: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void; reset: () => void; help: () => void; voices: SpeechSynthesisVoice[] }) {
  return <>
    <fieldset><legend>Appearance</legend><label className="setting"><span>High contrast</span><input type="checkbox" checked={prefs.contrast} onChange={e => change('contrast', e.target.checked)} /></label><Range label="Text size" value={prefs.scale} min={100} max={150} step={10} unit="%" change={value => change('scale', value)} /></fieldset>
    <fieldset><legend>Motion and audio</legend><label className="setting"><span>Reduce motion</span><input type="checkbox" checked={prefs.motion} onChange={e => change('motion', e.target.checked)} /></label><label className="setting"><span>Spoken progress announcements</span><input type="checkbox" checked={prefs.spoken} onChange={e => change('spoken', e.target.checked)} /></label><Range label="Speaking rate" value={prefs.rate} min={.5} max={2} step={.1} unit="×" change={value => change('rate', value)} /></fieldset>
    <fieldset><legend>Reading and interaction</legend>
      <Range label="Line spacing" value={prefs.line} min={1.35} max={2.15} step={.2} unit="×" change={value => change('line', value)} />
      <Range label="Letter spacing" value={prefs.letter} min={0} max={.12} step={.03} unit=" em" change={value => change('letter', value)} />
      {([{ key: 'readable', label: 'Readable sans serif' }, { key: 'targets', label: 'Larger interaction targets' }, { key: 'opaque', label: 'Reduce transparency' }, { key: 'keyboard', label: 'Enable keyboard shortcuts' }] as const).map(({ key, label }) => <label key={key} className="setting"><span>{label}</span><input type="checkbox" checked={prefs[key]} onChange={event => change(key, event.target.checked)} /></label>)}
      <label className="field">Default information detail<select value={prefs.detail} onChange={event => change('detail', event.target.value as Detail)}>{detailLevels.map(item => <option key={item}>{item}</option>)}</select></label>
      <label className="field">Spoken voice<select value={prefs.voiceURI} onChange={event => change('voiceURI', event.target.value)}><option value="">Browser default</option>{voices.map(item => <option key={item.voiceURI} value={item.voiceURI}>{item.name} · {item.lang}</option>)}</select></label>
    </fieldset>
    <fieldset><legend>Notifications</legend><label className="setting"><span>In-app completion notice</span><input type="checkbox" checked={prefs.notices} onChange={e => change('notices', e.target.checked)} /></label></fieldset>
    <div className="inline-actions"><button className="text-button" type="button" onClick={reset}><RotateCcw size={16} /> Reset preferences</button><button className="text-button" type="button" onClick={help}><CircleHelp size={16} /> Keyboard shortcuts</button></div>
  </>
}

