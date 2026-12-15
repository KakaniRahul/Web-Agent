import type { Run } from './engine'

export type Detail = 'Essential' | 'Standard' | 'Detailed'
export const detailLevels: Detail[] = ['Essential', 'Standard', 'Detailed']
export const workshops = [
  { value: 'practical', title: 'Practical AI Foundations', detail: 'Free, online on Saturday, and open for registration.' },
  { value: 'applied', title: 'Applied AI Lab', detail: '₹1,200. Outside the free-workshop requirement.' },
  { value: 'intro', title: 'Introduction to Automation', detail: 'Free. There are no remaining seats.' },
]
export const inputOptions = (run: Run) => run.events[run.index]?.operation === 'choose'
  ? workshops.map(item => ({ value: item.value, label: item.title }))
  : run.events[0].category === 'workshop'
    ? ['Email reminders', 'No reminders'].map(label => ({ value: label, label }))
    : ['Arts', 'Science', 'Commerce'].map(label => ({ value: label, label }))

export function review(run: Run) {
  const registered = run.events[0].category === 'workshop'
  const proposed = registered
    ? 'Reserve one seat for Practical AI Foundations. Cost: ₹0. Sample attendee: Jordan Example (jordan@example.org). Reminder preference: ' + (run.fields?.input ?? 'No reminders')
    : 'Submit a college registration for sample applicant Jordan Example. Programme: ' + (run.fields?.input ?? run.field ?? 'chosen programme') + '. This demo charges no fee.'
  return proposed + ' Destination: ' + run.website + '. This is a simulation. No information is transmitted to the website.'
}

export function context(run: Run | null, action: string) {
  if (!run) return 'No task is running. Choose a sample task on Home to begin.'
  const event = run.events[run.index]
  const next = run.events[run.index + 1]
  switch (action) {
    case 'Where am I?': return run.instruction + ' Step ' + (run.index + 1) + ' of ' + run.events.length + '. ' + event.label + '. ' + run.status + '. Simulated destination: ' + event.websiteUrl + '.'
    case 'What happens next?': return event.gate && ['Approval required', 'Input required'].includes(run.status) ? 'The task waits for your ' + (event.gate === 'approval' ? 'decision.' : 'answer.') : next ? next.label + '. ' + next.reason : run.summary
    case 'Explain choices': return run.status === 'Approval required' ? review(run) + ' Choose Approve or Reject.' : run.status === 'Input required' && event.operation !== 'choose' ? inputOptions(run).map(item => item.label).join('. ') : event.category === 'workshop' ? workshops.map((item, index) => 'Option ' + (index + 1) + '. ' + item.title + '. ' + item.detail).join(' ') : 'Review the available sample evidence for ' + event.label + '.'
    case 'Describe page': return 'Sample page at ' + event.websiteUrl + '. Heading: ' + event.label + '. ' + (event.gate === 'approval' ? 'Buttons: Approve and Reject. ' + review(run) : event.gate === 'input' ? 'One required field. Choices: ' + inputOptions(run).map(option => option.label).join(', ') : event.reason)
    case 'Review before submitting': return run.status === 'Approval required' ? review(run) : 'A submission is available for review when the route reaches the approval checkpoint.'
    case 'Error recovery': {
      const failed = run.events.find(item => item.status === 'Failed')
      return run.status === 'Stopped' ? run.summary + ' You can start a new preview from Home.' : failed ? failed.action + ' ' + failed.evidence + ' The route checks remaining sample alternatives.' : 'No failed step has been recorded in this preview.'
    }
    default: return event.reason
  }
}

export const contextActions = ['Where am I?', 'What happens next?', 'Explain choices', 'Describe page', 'Review before submitting', 'Error recovery']
export function sections(run: Run | null, level: Detail, latest: string) {
  if (!run) return [latest]
  const current = run.events[run.index]
  const important = run.status === 'Approval required' ? review(run) : run.status === 'Input required' ? context(run, 'Explain choices') : ''
  const blocks = [{ title: 'Current status', text: latest }, ...(important ? [{ title: 'Decision', text: important }] : [])]
  if (level !== 'Essential') blocks.push({ title: 'Next step', text: context(run, 'What happens next?') }, { title: 'Sample page', text: context(run, 'Describe page') })
  if (level === 'Detailed') {
    for (const event of run.events.filter(item => ['Completed', 'Failed', 'Verified'].includes(item.status))) {
      blocks.push({ title: event.label, text: event.status + '. ' + event.action + ' ' + event.evidence + ' Sample source: ' + event.websiteUrl })
    }
  }
  if (current.category === 'workshop' && current.operation === 'choose' && level === 'Essential' && !important) blocks.push({ title: 'Conditions', text: 'The chosen workshop must be free and have an open seat.' })
  return blocks.map(block => block.title + '. ' + block.text)
}

export function commandFor(input: string) {
  const phrase = input.toLowerCase().trim().replace(/[.!?]+$/, '').replace(/\s+/g, ' ')
  const aliases: Record<string, string[]> = {
    start: ['start', 'start task', 'start the task', 'start preview'],
    pause: ['pause', 'pause task', 'pause the task'],
    resume: ['resume', 'resume task', 'resume the task', 'continue'],
    stop: ['stop task', 'stop the task', 'stop everything', 'cancel task'],
    options: ['read my options', 'read options', 'explain choices', 'explain this option'],
    location: ['where am i'], next: ['what happens next'], repeat: ['repeat that', 'repeat'],
    inspect: ['inspect', 'inspect current operation', 'explain this step', 'request an explanation'],
    review: ['review approval', 'review before submitting'], approval: ['approve', 'approve this action'],
    confirm: ['confirm simulated submission'], reject: ['reject', 'reject this action', 'decline'],
    home: ['home', 'go home', 'return home', 'return to home'], page: ['describe page', 'describe the page'],
    errors: ['error recovery', 'what went wrong'], silent: ['stop reading', 'stop speaking'],
  }
  const match = Object.keys(aliases).find(key => aliases[key].includes(phrase))
  const selection = phrase.match(/^select (?:the )?(first|second|third|option [123])(?: option)?$/)?.[1]
  if (selection) return { key: 'select', index: ['first', 'second', 'third'].includes(selection) ? ['first', 'second', 'third'].indexOf(selection) : Number(selection.at(-1)) - 1 }
  return { key: match, index: -1 }
}

