import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { Activity, ArrowRight, ArrowUpRight, ClipboardList, FileText, House, Info, Link2, Mic, Search, Settings, UserRoundCheck, X } from 'lucide-react'
import { classify, createRun, examples, stopRun, transition, type AgentEvent, type Run } from './engine'
import { Inspector, Route } from './route'
import { useSpeaker, useVoice } from './speech'
import { defaults, Environment, Modal, readStored, Settings as PreferencesForm, Waymark, writeStored, type Preferences } from './chrome'
import { Access, announcement, Execution, Help, History, terminal, tools, type Tool } from './workspaces'
import './style.css'

type View = 'home' | 'run' | 'activity' | 'help' | 'access'
type DialogState = { key: 'settings' } | { key: 'inspect'; run: Run; eventId: string }
const navItems = [{ label: 'Home', view: 'home', Icon: House }, { label: 'Activity', view: 'activity', Icon: Activity }, { label: 'Help', view: 'help', Icon: Info }] as const
const shortcutIcons = [Search, FileText, UserRoundCheck, ClipboardList]

function App() {
  const [prefs, setPrefs] = useState<Preferences>(() => ({ ...defaults, ...readStored('wayfarer.preferences', defaults) }))
  const [history, setHistory] = useState<Run[]>(() => readStored('wayfarer.history', []))
  const [view, setView] = useState<View>('home')
  const [tool, setTool] = useState<Tool | null>(null)
  const [task, setTask] = useState(examples[2].instruction)
  const [target, setTarget] = useState('')
  const [targetOpen, setTargetOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [run, setRun] = useState<Run | null>(null)
  const [archived, setArchived] = useState<Run | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [reading, setReading] = useState('')
  const taskRef = useRef<HTMLTextAreaElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const dialogTrigger = useRef<HTMLElement | null>(null)
  const changeFocus = useRef(false)
  const voiceAction = useRef<(text: string, final: boolean) => boolean>(() => false)
  const voice = useVoice((text, final) => { if (!voiceAction.current(text, final)) { setTask(text); setFormError('') } })
  const speaker = useSpeaker(prefs.rate)
  const systemStill = useReducedMotion()
  const still = prefs.motion || Boolean(systemStill)
  const shown = archived ?? run
  const route = view === 'run' ? shown : null
  const activeRun = Boolean(run && !terminal(run))
  const latest = announcement(run)
  const inspected = dialog?.key === 'inspect'
    ? (dialog.run.id === run?.id ? run : dialog.run)?.events.find(event => event.id === dialog.eventId) : undefined
  const spring = still ? { duration: 0 } : { type: 'spring' as const, duration: .52, bounce: .06 }

  useEffect(() => { writeStored('wayfarer.preferences', prefs) }, [prefs])
  useEffect(() => { writeStored('wayfarer.history', history) }, [history])
  useEffect(() => {
    if (run?.status !== 'Running') return
    const timer = window.setTimeout(() => setRun(previous => previous === run ? transition(run) : previous), 1200)
    return () => window.clearTimeout(timer)
  }, [run])
  useEffect(() => {
    if (run && terminal(run)) setHistory(previous => previous.some(item => item.id === run.id) ? previous : [run, ...previous].slice(0, 40))
  }, [run])
  const lastSpoken = useRef('')
  useEffect(() => {
    if (!run || !prefs.spoken || lastSpoken.current === latest) return
    lastSpoken.current = latest
    setReading(latest)
    speaker.speak(latest)
  }, [latest, prefs.spoken])
  useEffect(() => {
    if (!changeFocus.current) return
    mainRef.current?.focus()
    changeFocus.current = false
  }, [view])
  useEffect(() => {
    const composer = taskRef.current
    if (!composer) return
    composer.style.height = '0px'
    const minimum = parseFloat(getComputedStyle(composer).lineHeight)
    composer.style.height = Math.max(minimum, composer.scrollHeight) + 'px'
  }, [task, view, prefs.scale])

  function navigate(next: View) {
    if (next === view) return
    changeFocus.current = true
    setView(next)
  }
  function openAccess(selected: Tool | null = null) {
    setTool(selected)
    navigate('access')
  }
  function openDialog(next: DialogState) {
    dialogTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setDialog(next)
  }
  function closeDialog(restoreFocus = true) {
    setDialog(null)
    if (restoreFocus) requestAnimationFrame(() => dialogTrigger.current?.focus())
  }
  function openRun(item?: Run) {
    setArchived(item ?? null)
    navigate('run')
  }
  function selectHome() {
    setArchived(null)
    navigate(activeRun ? 'run' : 'home')
  }
  function pickExample(instruction: string) {
    setTask(instruction)
    setFormError('')
    navigate('home')
    requestAnimationFrame(() => taskRef.current?.focus())
  }
  function start(event?: FormEvent) {
    event?.preventDefault()
    if (activeRun) { openRun(); return }
    const instruction = task.trim()
    if (!instruction) { setFormError('Enter an instruction to start a preview.'); taskRef.current?.focus(); return }
    let destination = ''
    if (target.trim()) {
      try {
        const url = new URL(target.trim())
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error()
        destination = url.href
      } catch {
        setFormError('Enter an HTTP or HTTPS website address, such as https://example.org.')
        setTargetOpen(true)
        requestAnimationFrame(() => document.getElementById('target')?.focus())
        return
      }
    }
    const category = classify(instruction)
    if (!category) {
      setFormError('This instruction is outside the preview. Try Search, Compare, Register, Fill a form or the recovery example in Help.')
      return
    }
    setFormError('')
    setRun(createRun(instruction, category, destination))
    openRun()
  }

  voiceAction.current = (text, final) => {
    const command = text.toLowerCase().trim().replace(/[.!?]+$/, '')
    if (!run || terminal(run)) return false
    if (command === 'pause task' && run.status === 'Running') {
      if (final) setRun({ ...run, status: 'Paused' })
      return true
    }
    if (command === 'resume task' && run.status === 'Paused') {
      if (final) setRun({ ...run, status: 'Running' })
      return true
    }
    if (command === 'stop task') {
      if (final) setRun(stopRun(run))
      return true
    }
    if (command === 'review approval' && run.status === 'Approval required') {
      if (final) {
        openRun()
        requestAnimationFrame(() => document.getElementById('approval')?.focus())
      }
      return true
    }
    return false
  }

  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if (dialog || event.defaultPrevented || !event.altKey || event.ctrlKey || event.metaKey) return
      if (event.code === 'KeyH') { event.preventDefault(); selectHome() }
      if (event.code === 'KeyA') { event.preventDefault(); navigate('activity') }
      if (event.code === 'KeyV') { event.preventDefault(); openAccess('Voice') }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })

  function play(value: string) { setReading(value); speaker.speak(value) }
  function inspect(currentRun: Run, event: AgentEvent) { openDialog({ key: 'inspect', run: currentRun, eventId: event.id }) }
  function updatePref<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    setPrefs(previous => ({ ...previous, [key]: value }))
  }
  function changeRun(update: (taskRun: Run) => Run) {
    if (run && !archived && !terminal(run)) setRun(previous => previous === run ? update(run) : previous)
  }

  return <MotionConfig reducedMotion={still ? 'always' : 'never'} transition={spring}>
    <div className={'app view-' + view + (prefs.contrast ? ' contrast' : '') + (still ? ' still' : '')} style={{ fontSize: prefs.scale + '%' }}>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Environment />
      <header className={'topbar' + (route ? ' route-open' : '')}>
        <button className="wordmark" type="button" onClick={selectHome}><Waymark /><span>Wayfarer</span></button>
        <motion.div className={'nav-shell' + (route ? ' expanded' : '')} layout={!still} transition={spring}>
          <nav className="primary-nav" aria-label="Primary">
            {navItems.map(({ label, view: page, Icon }) => {
              const current = view === page || (page === 'home' && Boolean(route) && !archived) || (page === 'activity' && Boolean(route && archived))
              return <button key={page} type="button" className={current ? 'selected' : ''} aria-current={current ? 'page' : undefined}
                onClick={page === 'home' ? selectHome : () => navigate(page)}><Icon size={19} /><span>{label}</span></button>
            })}
          </nav>
          <AnimatePresence initial={false}>
            {route && <motion.section key={route.id} className="route-deck" aria-label="Adaptive navigation canvas"
              initial={still ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : .3 }}>
              <div className="deck-head"><span className="eyebrow"><Waymark /> Execution route</span><span className="preview-tag"><span /> Simulated preview</span></div>
              <Route run={route} still={still} inspect={event => inspect(route, event)} />
            </motion.section>}
          </AnimatePresence>
        </motion.div>
        <div className="utility">
          <button className="access-control" type="button" aria-label="Accessibility workspace" aria-current={view === 'access' ? 'page' : undefined} title="Accessibility workspace" onClick={() => openAccess()}><Waymark person /></button>
          <span aria-hidden="true" />
          <button className="icon-button settings-control" type="button" aria-label="Preferences" title="Preferences" onClick={() => openDialog({ key: 'settings' })}><Settings size={25} /></button>
        </div>
      </header>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{latest}</p>
      <main id="main" ref={mainRef} tabIndex={-1} className={view === 'home' ? 'home-main' : 'workspace'}>
        {view === 'home' && <section className="hero" aria-labelledby="hero-heading">
          <h1 id="hero-heading">The web, by intention.</h1>
          <p className="eyebrow hero-kicker">Autonomous web task agent</p>
          <p className="hero-intro">Describe what you want to do. Wayfarer navigates, interacts<br className="desktop-break" /> and completes web tasks with you in control.</p>
          <form className="task-form" onSubmit={start} noValidate>
            <div className="composer">
              <span className="composer-tick" aria-hidden="true" />
              <label htmlFor="task" className="sr-only">Task instruction</label>
              <textarea id="task" ref={taskRef} value={task} rows={1} maxLength={1000} placeholder="What would you like to accomplish?"
                aria-describedby={formError ? 'task-error' : undefined} aria-invalid={Boolean(formError && !task.trim())}
                onChange={event => { setTask(event.target.value); setFormError('') }}
                onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); start() } }} />
              <div className="composer-controls">
                {task && <button className="icon-button clear-task" type="button" aria-label="Clear instruction" title="Clear instruction" onClick={() => { setTask(''); setFormError(''); taskRef.current?.focus() }}><X size={18} /></button>}
                <button className={'mic-button' + (voice.listening ? ' listening' : '')} type="button" aria-label={voice.listening ? 'Stop listening' : 'Dictate instruction'} aria-pressed={voice.listening} title="Voice input" onClick={voice.toggle}><Mic size={26} /></button>
                <button className="submit" type="submit" aria-label="Start task preview" title="Start preview"><ArrowRight size={31} strokeWidth={1.65} /></button>
              </div>
            </div>
            <div className="composer-meta">
              <button className="text-button" type="button" aria-expanded={targetOpen} aria-controls="target-field" onClick={() => setTargetOpen(!targetOpen)}><Link2 size={14} /> {target ? 'Target website' : 'Add a website'}</button>
              {activeRun && <button className="text-button" type="button" onClick={() => openRun()}>Return to active task <ArrowUpRight size={14} /></button>}
            </div>
            <div id="target-field" hidden={!targetOpen}><label className="target-label" htmlFor="target">Target website <small>Optional · preview label</small></label><input id="target" type="url" autoComplete="url" value={target} placeholder="https://example.org" onChange={event => { setTarget(event.target.value); setFormError('') }} /></div>
            {formError && <p id="task-error" className="feedback error" role="alert">{formError}</p>}
            {voice.notice && <p className="feedback" role="status">{voice.notice}</p>}
          </form>
          <div className="shortcuts" aria-label="Example tasks">{examples.slice(0, 4).map(({ label, instruction }, i) => {
            const Icon = shortcutIcons[i]
            return <button className="chip" type="button" key={label} onClick={() => pickExample(instruction)}><Icon size={21} />{label}</button>
          })}</div>
        </section>}
        {route && <Execution key={route.id} run={route} archived={Boolean(archived)} notices={prefs.notices}
          pause={() => changeRun(item => ({ ...item, status: item.status === 'Paused' ? 'Running' : 'Paused' }))}
          stop={reject => changeRun(item => stopRun(item, reject))} proceed={input => changeRun(item => transition(item, input))}
          inspect={event => inspect(route, event)} back={() => { setArchived(null); navigate(archived ? 'activity' : 'home') }}
          listen={() => { setReading(announcement(route)); openAccess('Listen') }} />}
        {view === 'activity' && <History history={history} active={activeRun} open={openRun} home={selectHome} />}
        {view === 'help' && <Help example={pickExample} />}
        {view === 'access' && <Access tool={tool} select={setTool} task={task} setTask={setTask} toComposer={pickExample} voice={voice}
          speaker={speaker} rate={prefs.rate} setRate={value => updatePref('rate', value)} reading={reading} latest={latest}
          play={play} run={run} openRun={() => openRun()} settings={() => openDialog({ key: 'settings' })} />}
      </main>
      <footer className="footer">
        <button className="footer-access" type="button" onClick={() => openAccess()}><Waymark person /> <span>Accessible for everyone</span></button>
        <span className="footer-divider" aria-hidden="true" />
        <nav aria-label="Accessibility shortcuts">{tools.map(({ name }) => <button key={name} type="button" onClick={() => openAccess(name)}>{name}</button>)}</nav>
      </footer>
      {dialog?.key === 'settings' && <Modal title="Preferences" close={closeDialog}><PreferencesForm prefs={prefs} change={updatePref} reset={() => setPrefs(defaults)} help={() => { closeDialog(false); navigate('help') }} /></Modal>}
      {inspected && <Modal title={inspected.label} close={closeDialog}><Inspector event={inspected} /></Modal>}
    </div>
  </MotionConfig>
}

createRoot(document.getElementById('root')!).render(<App />)


