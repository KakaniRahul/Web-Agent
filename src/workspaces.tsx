import { useState, type FormEvent } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ClipboardList, Compass, FileText, Globe2, Headphones, ListChecks, Mic, Pause, Play, RotateCcw, Search, Settings2, Square, X } from 'lucide-react'
import { examples, type AgentEvent, type Run } from './engine'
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
  if (run.status === 'Approval required') return 'Approval required. Review the proposed action before continuing.'
  if (run.status === 'Input required') return 'Input required. Choose a programme to continue.'
  const previous = run.events[run.index - 1]
  return (previous ? previous.label + ' ' + previous.status.toLowerCase() + '. ' + previous.evidence + ' ' : '') + current.label + ' in progress.'
}

export function Execution({ run, archived, notices, pause, stop, proceed, inspect, back, listen }: {
  run: Run; archived: boolean; notices: boolean; pause: () => void; stop: (reject?: boolean) => void; proceed: (input?: string) => void;
  inspect: (event: AgentEvent) => void; back: () => void; listen: () => void;
}) {
  const [panel, setPanel] = useState<'browser' | 'transcript' | 'evidence' | null>(null)
  const [programme, setProgramme] = useState('')
  const current = run.events[run.index]
  const evidence = run.events.filter(event => event.timestamp && event.status !== 'Stopped')
  function acceptInput(event: FormEvent) { event.preventDefault(); if (programme) proceed(programme) }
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
    {run.status === 'Input required' && !archived && <form className="checkpoint" onSubmit={acceptInput}>
      <h2>Choose a programme</h2><p>The sample college registration asks for your preferred programme.</p>
      <label className="field">Programme<select required value={programme} onChange={e => setProgramme(e.target.value)}><option value="">Choose an option</option><option>Arts</option><option>Science</option><option>Commerce</option></select></label>
      <button className="solid" type="submit">Continue <ArrowRight size={16} /></button>
    </form>}
    {run.status === 'Approval required' && !archived && <section className="checkpoint" id="approval" tabIndex={-1} aria-labelledby="approval-title">
      <h2 id="approval-title">Approve this action?</h2>
      <p>{current.category === 'workshop' ? 'Register sample attendee Jordan Example for Practical AI Foundations. The workshop is free and approval records one sample seat.' : 'Submit the sample college registration for Jordan Example in ' + run.field + '. Approval advances the demo to a confirmation receipt.'}</p>
      <p className="address"><Globe2 size={16} /> {run.website}</p>
      <div className="inline-actions"><button className="solid" type="button" onClick={() => proceed()}><Check size={17} /> Approve</button><button className="chip" type="button" onClick={() => stop(true)}>Reject</button></div>
    </section>}
    {run.status === 'Verified' && notices && !archived && <p className="completion-note"><Check size={16} /> Preview completed. Route and evidence saved to Activity.</p>}
    <div className="detail-tools" aria-label="Task details">
      {([{ key: 'browser', label: 'Browser preview', Icon: Globe2 }, { key: 'transcript', label: 'Transcript', Icon: FileText }, { key: 'evidence', label: 'Evidence', Icon: ClipboardList }] as const).map(({ key, label, Icon }) =>
        <button className="text-button" key={key} type="button" aria-expanded={panel === key} onClick={() => setPanel(panel === key ? null : key)}><Icon size={17} />{label}<ChevronDown size={14} /></button>)}
      <button className="text-button" type="button" onClick={listen}><Headphones size={17} /> Listen</button>
    </div>
    {panel === 'browser' && <section className="detail-panel" aria-label="Sample browser preview"><div className="browser-bar"><span /><span /><span /><p>{run.website}</p></div><div className="browser-body"><p className="eyebrow">Sample page</p><h2>{current.label}</h2><Evidence event={current} /></div></section>}
    {panel === 'transcript' && <section className="detail-panel" aria-label="Execution transcript"><ol className="transcript">{run.events.filter(event => event.status !== 'Pending').map(event => <li key={event.id}><strong>{event.label} · {event.status}</strong><p>{['In progress', 'Stopped'].includes(event.status) ? event.reason : event.action + ' ' + event.evidence}</p></li>)}</ol></section>}
    {panel === 'evidence' && <section className="detail-panel" aria-label="Evidence"><ol className="transcript">{evidence.map(event => <li key={event.id}><button className="text-button" type="button" onClick={() => inspect(event)}>{event.label}<ArrowUpRight size={14} /></button><Evidence event={event} /></li>)}</ol>{!evidence.length && <p className="empty-detail">Sample evidence will appear as steps finish.</p>}</section>}
  </section>
}
export function History({ history, active, open, home }: { history: Run[]; active: boolean; open: (item?: Run) => void; home: () => void }) {
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return <section className="page">
    <p className="eyebrow">Task history</p><h1>Activity</h1>
    <p className="page-intro">Revisit your preview routes, results and evidence.</p>
    {active && <button className="chip" type="button" onClick={() => open()}>Return to active task <ArrowRight size={17} /></button>}
    {history.length ? <ol className="history-list">{history.map(item => <li key={item.id}><button type="button" onClick={() => open(item)}><div><span className="history-meta">{dateFormat.format(item.date)} · {item.status}</span><strong>{item.instruction}</strong><span className="address">{item.website}</span><p>{item.summary}</p></div><ArrowUpRight size={21} /></button></li>)}</ol>
      : <div className="empty-state"><p>Your finished tasks will appear here.</p><button className="text-button" type="button" onClick={home}>Go to the task composer <ArrowRight size={16} /></button></div>}
  </section>
}
export function Help({ example }: { example: (task: string) => void }) {
  return <section className="page">
    <p className="eyebrow">Wayfarer guide</p><h1>Help</h1>
    <p className="page-intro">This local preview uses sample pages, routes and results.</p>
    <div className="help-list">
      <details open><summary>How do I start a task?</summary><p>Type or dictate a task, or pick an editable example. Press Enter to start, or Shift+Enter to add a line. The preview recognises the example intentions listed here.</p><div className="inline-actions">{examples.map(item => <button className="chip" key={item.label} type="button" onClick={() => example(item.instruction)}>{item.label} <ArrowUpRight size={14} /></button>)}</div></details>
      <details><summary>How does the route work?</summary><p>Wayfarer shows one node per simulated operation. Select a node to open its reason, destination and sample evidence. The transcript presents the same operations in order.</p></details>
      <details><summary>Can I pause or stop a task?</summary><p>Use Pause to hold the current step and Resume to continue. Stop ends the preview. Activity keeps the route you reached.</p></details>
      <details><summary>When do I need to approve?</summary><p>The route waits at the approval checkpoint. Review the proposed action, destination and consequence. Choose Approve to continue or Reject to end the task.</p></details>
      <details><summary>How do I use voice and audio?</summary><p>Use the composer microphone or the Voice tool and allow microphone access in your browser. In Voice, say “pause task”, “resume task”, “stop task” or “review approval”. Listen can read the current progress or result aloud.</p></details>
      <details><summary>Which keyboard shortcuts are available?</summary><p><kbd>Alt</kbd> + <kbd>H</kbd> opens Home, <kbd>Alt</kbd> + <kbd>A</kbd> opens Activity, and <kbd>Alt</kbd> + <kbd>V</kbd> opens Voice. Use Tab to navigate, Enter or Space to activate buttons, and Escape to close a dialog.</p></details>
    </div>
  </section>
}
const guideSteps = [
  { label: 'Inspect the form', text: 'The sample college form asks for an applicant name and a programme. The preview uses a sample applicant name.' },
  { label: 'Understand the programme field', text: 'Choose the programme the applicant wants to register for. The sample choices are Arts, Science and Commerce.' },
  { label: 'Review what will be sent', text: 'Check the sample applicant and your selected programme. The task pauses so you can approve or decline.' },
]
export function Access({ tool, select, task, setTask, toComposer, voice, speaker, rate, setRate, reading, latest, play, run, openRun, settings }: {
  tool: Tool | null; select: (tool: Tool | null) => void; task: string; setTask: (task: string) => void; toComposer: (text: string) => void;
  voice: ReturnType<typeof useVoice>; speaker: ReturnType<typeof useSpeaker>; rate: number; setRate: (rate: number) => void;
  reading: string; latest: string; play: (text: string) => void; run: Run | null; openRun: () => void; settings: () => void;
}) {
  const [guide, setGuide] = useState(0)
  return <section className="page access-page">
    <p className="eyebrow">Accessibility workspace</p><h1>Make the web work for you.</h1>
    <p className="page-intro">Choose how you would like to interact.</p>
    <div className="access-grid" aria-label="Accessibility tools">{tools.map(({ name, Icon, text, tone }) =>
      <button type="button" className={'access-tile ' + tone} aria-expanded={tool === name} key={name} onClick={() => select(tool === name ? null : name)}><span className="tile-icon"><Icon size={24} /></span><strong>{name}</strong><span>{text}</span><ArrowDownRight className="tile-arrow" size={18} /></button>)}</div>
    {tool && <section className="tool-panel" aria-label={tool}>
      <div className="dialog-head"><h2>{tool}</h2><button className="icon-button" type="button" aria-label={'Close ' + tool} onClick={() => select(null)}><X size={19} /></button></div>
      {tool === 'Voice' && <>
        <p>{voice.supported ? 'Speak an instruction, then edit the transcript below.' : 'Your browser does not offer voice input. Type an instruction to continue.'}</p>
        <label className="field">Editable transcript<textarea rows={3} value={task} onChange={event => setTask(event.target.value)} /></label>
        <div className="inline-actions"><button className="solid" type="button" onClick={voice.toggle}><Mic size={17} /> {voice.listening ? 'Stop listening' : 'Start listening'}</button><button className="chip" type="button" onClick={() => toComposer(task)}>Edit in composer <ArrowRight size={16} /></button></div>
        {voice.notice && <p className="feedback" role="status">{voice.notice}</p>}
        <p className="small-copy">Task commands: “pause task”, “resume task”, “stop task” and “review approval”.</p>
      </>}
      {tool === 'Listen' && <>
        <p>{speaker.supported ? 'Play the latest progress or result. Read the same announcement below.' : 'Audio is unavailable in this browser. Read the transcript below.'}</p>
        <blockquote>{reading || latest}</blockquote>
        <div className="inline-actions"><button className="solid" type="button" onClick={() => play(reading || latest)}><Play size={17} /> {speaker.state === 'idle' ? 'Play' : 'Play again'}</button><button className="chip" type="button" disabled={speaker.state === 'idle'} onClick={speaker.pause}><Pause size={16} />{speaker.state === 'paused' ? 'Resume speech' : 'Pause speech'}</button><button className="text-button" type="button" onClick={() => play(latest)}><RotateCcw size={15} /> Latest announcement</button></div>
        <Range label="Speech speed" value={rate} min={.5} max={2} step={.1} unit="×" change={setRate} />
        {speaker.notice && <p role="status">{speaker.notice}</p>}
      </>}
      {tool === 'Simplify' && <>
        <p><strong>Essential</strong> · {run ? terminal(run) ? run.summary : run.events[run.index].reason : 'Pick a task, review its progress and approve any proposed submission.'}</p>
        <p><strong>Optional</strong> · Inspect a step to see sample evidence and its destination.</p>
        <div className="help-list">{(run?.events.filter(item => item.status !== 'Pending').map(item => ({ label: item.label, text: item.reason })) ?? guideSteps).map(item => <details key={item.label}><summary>{item.label}</summary><p>{item.text}</p></details>)}</div>
      </>}
      {tool === 'Guided Assistance' && <>
        <p className="eyebrow">Step {guide + 1} of {guideSteps.length}</p><h3>{guideSteps[guide].label}</h3><p>{guideSteps[guide].text}</p>
        {guide === 2 && <blockquote>Sample applicant: Jordan Example. The college form asks you to select Arts, Science or Commerce.</blockquote>}
        <div className="inline-actions">{guide > 0 && <button className="chip" type="button" onClick={() => setGuide(guide - 1)}><ArrowLeft size={16} /> Back</button>}{guide < 2
          ? <button className="solid" type="button" onClick={() => setGuide(guide + 1)}>Next <ArrowRight size={17} /></button>
          : <button className="solid" type="button" onClick={() => run && !terminal(run) ? openRun() : toComposer(examples[3].instruction)}>{run && !terminal(run) ? 'Return to task' : 'Try the sample form'} <ArrowRight size={17} /></button>}</div>
      </>}
    </section>}
    <button className="text-button preferences-link" type="button" onClick={settings}><Settings2 size={17} /> Accessibility preferences <ArrowUpRight size={15} /></button>
  </section>
}

