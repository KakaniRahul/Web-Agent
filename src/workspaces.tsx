import { useState, type FormEvent } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ClipboardList, Compass, FileText, Globe2, Headphones, ListChecks, Mic, Pause, Play, RotateCcw, Search, Settings2, Square, X } from 'lucide-react'
import { examples, type AgentEvent, type Run } from './engine'
import { context, contextActions, detailLevels, review, sections, type Detail } from './agent-assist'
import { Evidence } from './route'
import { Range } from './chrome'
import type { useSpeaker, useVoice } from './speech'

export const tools = [
  { name: 'Voice', Icon: Mic, text: 'Speak an instruction or guide a task.', tone: 'peach' },
  { name: 'Listen', Icon: Headphones, text: 'Hear your progress and results.', tone: 'lilac' },
  { name: 'Simplify', Icon: ListChecks, text: 'See the essential steps first.', tone: 'sage' },
  { name: 'Guided Assistance', Icon: Compass, text: 'Work through a task one step at a time.', tone: 'ochre' },
] as const
export type Tool = typeof tools[number]['name']
export function terminal(run: Run) { return run.status === 'Verified' || run.status === 'Stopped' }
export function announcement(run: Run | null) {
  if (!run) return 'Your task progress and results will appear here when a preview starts.'
  const current = run.events[run.index]
  if (terminal(run)) return run.status + '. ' + run.summary
  if (run.status === 'Paused') return 'Paused at ' + current.label + '.'
  if (run.status === 'Approval required') return 'Approval required. ' + review(run)
  if (run.status === 'Input required') return 'Input required. ' + current.label + '. ' + current.reason
  const previous = run.events[run.index - 1]
  return (previous ? previous.label + ' ' + previous.status.toLowerCase() + '. ' + previous.evidence + ' ' : '') + current.label + ' in progress.'
}

export function Execution({ run, archived, notices, pause, stop, proceed, inspect, back, listen, read, edit }: {
  run: Run; archived: boolean; notices: boolean; pause: () => void; stop: (reject?: boolean) => void; proceed: (input?: string) => void;
  inspect: (event: AgentEvent) => void; back: () => void; listen: () => void; read: (text: string) => void; edit: () => void;
}) {
  const [panel, setPanel] = useState<'browser' | 'transcript' | 'evidence' | null>('browser')
  const [description, setDescription] = useState('')
  const current = run.events[run.index]
  const evidence = run.events.filter(event => event.timestamp && event.status !== 'Stopped')
  return <section className="execution">
    <div className="execution-lead">
      <div><p className="eyebrow">{archived ? 'Task history' : 'Your task'}</p><h1>{run.instruction}</h1></div>
      <span className="status-pill"><span />{run.status}</span>
    </div>
    <div className="execution-line">
      <p>{terminal(run) ? run.summary : run.status === 'Paused' ? 'Paused at ' + current.label + '.' : current.reason}</p>
      <div className="inline-actions">
        {!archived && !terminal(run) && <>
          {['Running', 'Paused'].includes(run.status) && <button className="chip" type="button" onClick={pause}>{run.status === 'Paused' ? <><Play size={16} /> Resume</> : <><Pause size={16} /> Pause</>}</button>}
          <button className="chip" type="button" onClick={() => stop()}><Square size={14} /> Stop</button>
        </>}
        <button className="chip" type="button" onClick={() => inspect(current)}><Search size={16} /> Inspect</button>
        {terminal(run) && <button className="chip" type="button" onClick={back}><ArrowLeft size={16} />{archived ? 'Back to activity' : 'New task'}</button>}
      </div>
    </div>
    {(!archived && ['Input required', 'Approval required'].includes(run.status)) && <Checkpoint key={current.id} run={run} proceed={proceed} reject={() => stop(true)} play={read} edit={edit} />}
    <details className="context-help"><summary>Task assistance</summary>
      <div className="inline-actions">{contextActions.map(action => <button key={action} className="chip" type="button" onClick={() => setDescription(context(run, action))}>{action}</button>)}</div>
      {description && <><p role="status">{description}</p><button className="text-button" type="button" onClick={() => read(description)}>Read explanation aloud</button></>}
    </details>
    {run.status === 'Verified' && notices && !archived && <p className="completion-note"><Check size={16} /> Task completed. Route and evidence saved to Activity.</p>}
    <details className="context-help"><summary>Text route</summary><ol className="transcript">{run.events.map(event => <li key={event.id}><button type="button" className="text-button" onClick={() => inspect(event)}>{event.label} · {event.status}</button><p>{event.reason}</p></li>)}</ol></details>
    <div className="detail-tools" aria-label="Task details">
      {([{ key: 'browser', label: 'Live browser', Icon: Globe2 }, { key: 'transcript', label: 'Transcript', Icon: FileText }, { key: 'evidence', label: 'Evidence', Icon: ClipboardList }] as const).map(({ key, label, Icon }) =>
        <button className="text-button" key={key} type="button" aria-expanded={panel === key} onClick={() => setPanel(panel === key ? null : key)}><Icon size={17} />{label}<ChevronDown size={14} /></button>)}
      <button className="text-button" type="button" onClick={listen}><Headphones size={17} /> Listen</button>
    </div>
    {panel === 'browser' && <section className="detail-panel" aria-label="Live browser preview">
      <div className="browser-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}><span /><span /><span /><p>{run.website}</p></div>
        {run.viewerUrl && <a href={run.viewerUrl} target="_blank" rel="noreferrer" className="chip" style={{ fontSize: '12px' }}>Open Interactive Tab <ArrowUpRight size={14} /></a>}
      </div>
      <div className="browser-body">
        {run.liveImage ? <img src={run.liveImage} alt="Live browser view" style={{ width: '100%', borderRadius: '8px', border: '1px solid #334155' }} />
          : <><p className="eyebrow">Live session</p><h2>{current.label}</h2><Evidence event={current} /></>}
      </div>
    </section>}
    {panel === 'transcript' && <section className="detail-panel" aria-label="Execution transcript"><ol className="transcript">{run.events.filter(event => event.status !== 'Pending').map(event => <li key={event.id}><strong>{event.label} · {event.status}</strong><p>{['In progress', 'Stopped'].includes(event.status) ? event.reason : event.action + ' ' + event.evidence}</p></li>)}</ol></section>}
    {panel === 'evidence' && <section className="detail-panel" aria-label="Evidence"><ol className="transcript">{evidence.map(event => <li key={event.id}><button className="text-button" type="button" onClick={() => inspect(event)}>{event.label}<ArrowUpRight size={14} /></button><Evidence event={event} /></li>)}</ol>{!evidence.length && <p className="empty-detail">Evidence will appear as steps finish.</p>}</section>}
  </section>
}
export function History({ history, active, open, home }: { history: Run[]; active: boolean; open: (item?: Run) => void; home: () => void }) {
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return <section className="page">
    <p className="eyebrow">Task history</p><h1>Activity</h1>
    <p className="page-intro">Revisit your execution routes, results and evidence.</p>
    {active && <button className="chip" type="button" onClick={() => open()}>Return to active task <ArrowRight size={17} /></button>}
    {history.length ? <ol className="history-list">{history.map(item => <li key={item.id}><button type="button" onClick={() => open(item)}><div><span className="history-meta">{dateFormat.format(item.date)} · {item.status}</span><strong>{item.instruction}</strong><span className="address">{item.website}</span><p>{item.summary}</p></div><ArrowUpRight size={21} /></button></li>)}</ol>
      : <div className="empty-state"><p>Your finished tasks will appear here.</p><button className="text-button" type="button" onClick={home}>Go to the task composer <ArrowRight size={16} /></button></div>}
  </section>
}

export function Help({ example }: { example: (task: string) => void }) {
  return <section className="page">
    <p className="eyebrow">Web Agent guide</p><h1>Help</h1>
    <p className="page-intro">Delegate multi-step web tasks with live browser visibility and human-in-the-loop safety controls.</p>
    <div className="help-list">
      <details open><summary>How do I start a task?</summary><p>Type or dictate a task, or pick an editable example. Press Enter to start.</p><div className="inline-actions">{examples.map(item => <button className="chip" key={item.label} type="button" onClick={() => example(item.instruction)}>{item.label} <ArrowUpRight size={14} /></button>)}</div></details>
      <details><summary>How do CAPTCHAs, sign-ins, and choices work?</summary><p>Whenever the agent hits a CAPTCHA, mandatory login, or multiple product/website choices, it pauses automatically. Use the right-side summary options or click Open Interactive Tab to complete verification and hit Done / Resume.</p></details>
    </div>
  </section>
}

function DetailPicker({ value, change }: { value: Detail; change: (value: Detail) => void }) {
  return <label className="field">Information detail<select value={value} onChange={event => change(event.target.value as Detail)}>{detailLevels.map(item => <option key={item}>{item}</option>)}</select></label>
}

function Checkpoint({ run, proceed, reject, play, edit }: { run: Run; proceed: (input?: string) => void; reject: () => void; play: (text: string) => void; edit: () => void }) {
  const event = run.events[run.index]

  if (run.status === 'Approval required') {
    return <section className="checkpoint" id="approval" tabIndex={-1} aria-labelledby="approval-title">
      <h2 id="approval-title">Safety confirmation required</h2>
      <p>{event.reason}</p>
      <div className="inline-actions">
        <button className="solid" type="button" onClick={() => proceed('approve')}><Check size={17} /> Approve</button>
        <button className="chip" type="button" onClick={reject}>Reject & Stop</button>
        <button className="chip" type="button" onClick={() => play(event.reason)}>Read aloud</button>
      </div>
    </section>
  }

  if (run.choices && run.choices.length > 0) {
    return <section className="checkpoint">
      <h2>Select an option</h2>
      <p>{event.reason}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
        {run.choices.map((item, i) => (
          <button key={i} type="button" className="chip" style={{ justifyContent: 'space-between', textAlign: 'left' }} onClick={() => proceed(item.value)}>
            <span><strong>{item.label}</strong>{item.description ? ` — ${item.description}` : ''}</span>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
    </section>
  }

  return <section className="checkpoint">
    <h2>Human intervention needed</h2>
    <p>{event.reason}</p>
    <div className="inline-actions">
      {run.viewerUrl && <a href={run.viewerUrl} target="_blank" rel="noreferrer" className="chip">Open Interactive Tab <ArrowUpRight size={15} /></a>}
      <button className="solid" type="button" onClick={() => proceed('resume')}><Play size={16} /> Done / Resume Agent</button>
      <button className="chip" type="button" onClick={reject}>Stop</button>
    </div>
  </section>
}

export function Access({ tool, select, task, setTask, toComposer, voice, speaker, rate, setRate, reading, latest, play, run, openRun, settings, runCommand, commandNotice, level, setLevel, voiceURI, setVoice, launch, proceed, stop, edit }: {
  tool: Tool | null; select: (tool: Tool | null) => void; task: string; setTask: (task: string) => void; toComposer: (text: string) => void;
  voice: ReturnType<typeof useVoice>; speaker: ReturnType<typeof useSpeaker>; rate: number; setRate: (rate: number) => void;
  reading: string; latest: string; play: (text: string) => void; run: Run | null; openRun: () => void; settings: () => void;
  runCommand: (text: string) => void; commandNotice: string; level: Detail; setLevel: (value: Detail) => void; voiceURI: string; setVoice: (value: string) => void;
  launch: (instruction: string) => void; proceed: (input?: string) => void; stop: (reject?: boolean) => void; edit: () => void;
}) {
  const [guidedIndex, setGuide] = useState<number | null>(null)
  const [sectionIndex, setSection] = useState(0)
  const narration = sections(run, level, latest)
  const section = Math.min(sectionIndex, narration.length - 1)
  const current = run?.events[run.index]
  const guide = Math.min(guidedIndex ?? run?.index ?? 0, run?.index ?? 0)
  const guideEvent = run?.events[guide]
  return <section className="page access-page">
    <p className="eyebrow">Accessibility</p><h1>Assist</h1>
    <p className="page-intro">Choose how you would like to interact.</p>
    <div className="access-grid" aria-label="Accessibility tools">{tools.map(({ name, Icon, text, tone }) =>
      <button type="button" className={'access-tile ' + tone} aria-expanded={tool === name} key={name} onClick={() => select(tool === name ? null : name)}><span className="tile-icon"><Icon size={24} /></span><strong>{name}</strong><span>{text}</span><ArrowDownRight className="tile-arrow" size={18} /></button>)}</div>
    {tool && <section className="tool-panel" aria-label={tool}>
      <div className="dialog-head"><h2>{tool}</h2><button className="icon-button" type="button" aria-label={'Close ' + tool} onClick={() => select(null)}><X size={19} /></button></div>
      {tool === 'Voice' && <>
        <p>{voice.supported ? 'Start the microphone to speak commands and task instructions.' : 'Your browser does not offer voice input.'}</p>
        <p className="feedback" aria-live="off">{voice.transcript}</p>
        <label className="field">Command or edited transcript<textarea rows={3} value={task} onChange={event => setTask(event.target.value)} /></label>
        <div className="inline-actions"><button className="solid" type="button" onClick={() => voice.toggle(true)}><Mic size={17} /> {voice.listening ? 'Stop listening' : 'Start listening'}</button><button className="chip" type="button" onClick={() => toComposer(task)}>Edit in composer <ArrowRight size={16} /></button></div>
        <button className="chip" type="button" onClick={() => runCommand(task)}>Run text command</button>
      </>}
      {tool === 'Listen' && <>
        <DetailPicker value={level} change={value => { setLevel(value); setSection(0) }} />
        <blockquote>{narration[section]}</blockquote>
        <div className="inline-actions"><button className="solid" type="button" onClick={() => play(narration[section])}><Play size={17} /> Play</button><button className="chip" type="button" onClick={speaker.stop}>Stop speech</button></div>
        <Range label="Speech speed" value={rate} min={.5} max={2} step={.1} unit="×" change={setRate} />
      </>}
      {tool === 'Simplify' && <>
        <DetailPicker value={level} change={setLevel} />
        <ol className="transcript">{narration.map((text, index) => <li key={index}>{text}</li>)}</ol>
      </>}
      {tool === 'Guided Assistance' && <>
        {run && guideEvent && <><p className="eyebrow">Step {guide + 1} of {run.events.length} · {run.status}</p><h3>{guideEvent.label}</h3><p>{guideEvent.reason}</p>
          {guide === run.index && ['Input required', 'Approval required'].includes(run.status) && <Checkpoint key={current?.id} run={run} proceed={proceed} reject={() => stop(true)} play={play} edit={edit} />}
        </>}
        {(!run || terminal(run)) && <div className="inline-actions"><button className="solid" type="button" onClick={() => { setGuide(null); launch(examples[0].instruction) }}>Run sample search</button></div>}
      </>}
    </section>}
    <button className="text-button preferences-link" type="button" onClick={settings}><Settings2 size={17} /> Accessibility preferences <ArrowUpRight size={15} /></button>
  </section>
}
