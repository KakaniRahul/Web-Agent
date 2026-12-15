export type Category = 'workshop' | 'products' | 'research' | 'form' | 'recovery'
export type EventStatus = 'Pending' | 'In progress' | 'Completed' | 'Approval required' | 'Input required' | 'Failed' | 'Verified' | 'Stopped'
export type RunStatus = 'Running' | 'Paused' | 'Approval required' | 'Input required' | 'Verified' | 'Stopped'
type Step = {
  operation: string
  label: string
  action: string
  reason: string
  evidence: string
  gate?: 'approval' | 'input'
  outcome?: 'failed' | 'verified'
  branch?: boolean
}
export type AgentEvent = Step & {
  id: string
  taskId: string
  category: Category
  timestamp?: number
  duration?: number
  startedAt?: number
  status: EventStatus
  websiteUrl: string
}
export type Run = {
  id: string
  instruction: string
  website: string
  date: number
  index: number
  status: RunStatus
  events: AgentEvent[]
  summary: string
  field?: string
  fields?: Record<string, string>
}
const step = (operation: string, label: string, action: string, reason: string, evidence: string, options?: Partial<Step>): Step =>
  ({ operation, label, action, reason, evidence, ...options })
const understand = step('understand', 'Understand', 'Identified the task and its requirements.', 'The route should reflect the user’s intention.', 'Matched a supported demonstration scenario.')
const recipes: Record<Category, { site: string; summary: string; steps: Step[] }> = {
  workshop: {
    site: 'https://events.example.org',
    summary: 'The demo registration for Practical AI Foundations was confirmed. The workshop is free, online, and beginner-friendly. Demo reference WF-1042.',
    steps: [
      step('explore', 'Explore', 'Opened the sample workshop catalog.', 'Look for a free beginner-friendly workshop.', 'Sample catalog · Online learning'),
      step('calendar', 'Find events', 'Found three sample AI workshops.', 'Check cost, format and availability.', 'Practical AI Foundations · Free · Online · Seats available'),
      step('compare', 'Compare', 'Selected Practical AI Foundations.', 'It meets the cost and availability requirements.', 'Two alternatives were paid or full.'),
      step('choose', 'Choose workshop', 'Recorded the workshop selection.', 'Compare cost and availability before choosing.', 'Practical AI Foundations is the only free workshop with a seat.', { gate: 'input' }),
      step('input', 'Reminder preference', 'Recorded a reminder preference.', 'Review what the demo form would send.', 'The sample attendee email is jordan@example.org.', { gate: 'input' }),
      step('form', 'Fill form', 'Prepared a registration using sample attendee details.', 'Make the proposed registration available for review.', 'Sample attendee · Jordan Example · jordan@example.org'),
      step('approve', 'Approve', 'Reviewed the proposed workshop registration.', 'Registration requires explicit consent.', 'Practical AI Foundations · ₹0 · One sample seat', { gate: 'approval' }),
      step('verify', 'Verify', 'Checked the sample registration receipt.', 'Confirm the preview reached the expected result.', 'Demo reference WF-1042', { outcome: 'verified' }),
    ],
  },
  products: {
    site: 'https://shop.example.org',
    summary: 'The sample Fieldbook 14 matched both requirements at ₹54,990 with 16 GB RAM. A second qualifying sample was ₹58,490.',
    steps: [
      step('search', 'Search', 'Searched the sample laptop catalog.', 'Find options within ₹60,000.', 'Four sample listings returned.'),
      step('filter', 'Filter', 'Filtered listings by price and memory.', 'Both constraints are required.', 'Two listings matched both filters.'),
      step('package', 'Inspect products', 'Inspected a listing with conflicting specifications.', 'The listing title and specification table should agree.', 'The specification table showed 8 GB RAM.', { outcome: 'failed', branch: true }),
      step('compare', 'Compare', 'Compared the two qualifying sample laptops.', 'Check the lowest price against the second option.', 'Fieldbook 14 · ₹54,990 · 16 GB. Studio 15 · ₹58,490 · 16 GB.'),
      step('verify', 'Verify', 'Checked the selected sample specification and price.', 'Confirm both requested constraints are met.', 'Sample listing SKU FB14-16 · 16 GB · ₹54,990', { outcome: 'verified' }),
    ],
  },
  research: {
    site: 'https://research.example.org',
    summary: 'The sample sources describe solar and wind as variable generators. Storage, transmission and flexible demand can help balance supply and demand.',
    steps: [
      step('search', 'Discover sources', 'Found two sample briefing documents.', 'Compare perspectives across the topic.', 'Sample briefings · Renewable generation and Grid flexibility'),
      step('fileSearch', 'Inspect documents', 'Reviewed the authorship and scope of each briefing.', 'Keep claims tied to the relevant sample source.', 'Each briefing includes a publisher and publication date.'),
      step('form', 'Extract', 'Extracted sample findings about generation and storage.', 'Capture relevant ideas before summarising.', 'Solar and wind output varies. Storage shifts energy availability.'),
      step('summary', 'Summarise', 'Grouped related findings into a concise summary.', 'Make the result easy to read or listen to.', 'Generation variability · Grid flexibility'),
      step('verify', 'Verify', 'Matched the summary statements to the sample briefings.', 'Confirm the claims are represented in the fixtures.', 'Sample briefing excerpts checked', { outcome: 'verified' }),
    ],
  },
  form: {
    site: 'https://admissions.example.org',
    summary: 'The sample college registration reached its confirmation screen. The demo submission reference is WF-2048.',
    steps: [
      step('fileSearch', 'Inspect form', 'Reviewed the fields in the sample college form.', 'Identify which information the form requires.', 'Sample fields · Applicant name and programme'),
      step('input', 'Collect information', 'Requested a sample programme selection.', 'The applicant needs to choose their programme.', 'Available programmes · Arts, Science, Commerce', { gate: 'input' }),
      step('form', 'Fill fields', 'Prepared the form with sample applicant information.', 'Assemble the proposed submission for review.', 'Applicant · Jordan Example'),
      step('approve', 'Approve', 'Reviewed the sample college registration.', 'Submitting a registration requires your permission.', 'Sample college application', { gate: 'approval' }),
      step('send', 'Submit', 'Advanced the local form simulation to submission.', 'Produce a sample confirmation after approval.', 'Demo submission only'),
      step('verify', 'Verify', 'Checked the sample confirmation screen.', 'Confirm the expected outcome in the preview.', 'Demo submission WF-2048', { outcome: 'verified' }),
    ],
  },
  recovery: {
    site: 'https://archive.example.org',
    summary: 'The sample main page was unavailable. The alternate sample archive contained a cached summary, with some details missing.',
    steps: [
      step('explore', 'Open page', 'Tried the primary sample page.', 'Start with the requested destination.', 'Mock response · Page unavailable', { outcome: 'failed', branch: true }),
      step('branch', 'Try archive', 'Opened the fallback sample archive.', 'Recover available information from an alternate route.', 'Mock archive · Cached summary available'),
      step('fileSearch', 'Inspect result', 'Reviewed the available cached summary.', 'Distinguish available details from missing material.', 'Summary available · Attachments unavailable'),
      step('verify', 'Verify', 'Confirmed which sample information was recovered.', 'Report the partial outcome clearly.', 'Cached summary only', { outcome: 'verified' }),
    ],
  },
}

export const examples: { label: string; instruction: string; category: Category }[] = [
  { label: 'Search', instruction: 'Find and summarise information about renewable energy.', category: 'research' },
  { label: 'Compare', instruction: 'Find a laptop under ₹60,000 with 16 GB RAM.', category: 'products' },
  { label: 'Register', instruction: 'Find and register for a free AI workshop.', category: 'workshop' },
  { label: 'Fill a form', instruction: 'Help me complete a college registration form.', category: 'form' },
  { label: 'Try recovery', instruction: 'Recover information from an unavailable sample page.', category: 'recovery' },
]

export function classify(value: string): Category | undefined {
  const task = value.toLowerCase().replace(/[.!?]+$/, '').trim()
  const exact = examples.find(example => example.instruction.toLowerCase().replace(/\.$/, '') === task)
  if (exact) return exact.category
  if (/^(find|look for|search for) (?:a |one )?free (?:beginner[- ]friendly )?(?:ai|artificial intelligence) workshop(?: and register me)?$/.test(task)) return 'workshop'
  if (/^(find|compare|look for) (?:a |some )?laptops? under (?:₹|rs\.?\s*)?60,?000 with (?:at least )?16\s*gb(?: of)? ram$/.test(task)) return 'products'
  if (/^(research|summari[sz]e|find and summari[sz]e(?: information about)?) renewable energy$/.test(task)) return 'research'
  if (/^(?:help me )?(?:fill(?: out)?|complete) (?:a |the )?(?:college|university) (?:registration|application) form$/.test(task)) return 'form'
  return undefined
}

export function createRun(instruction: string, category: Category, target: string): Run {
  const recipe = recipes[category]
  const website = target || recipe.site
  const id = crypto.randomUUID()
  const date = Date.now()
  return {
    id, instruction, website, date, index: 0, status: 'Running', summary: recipe.summary,
    events: [understand, ...recipe.steps].map((data, index) => ({
      ...data, id: id + '-' + index, taskId: id, category, websiteUrl: website,
      status: index === 0 ? 'In progress' : 'Pending',
      startedAt: index === 0 ? date : undefined,
    })),
  }
}

export function transition(run: Run, input?: string): Run {
  const event = run.events[run.index]
  if (run.status === 'Running' && event.gate) {
    const gate = event.gate === 'approval' ? 'Approval required' : 'Input required'
    return { ...run, status: gate, events: run.events.map(item => item === event ? { ...item, status: gate } : item) }
  }
  if (run.status === 'Approval required' && input !== 'approve') return run
  if (run.status === 'Input required' && !input) return run
  if (!['Running', 'Input required', 'Approval required'].includes(run.status)) return run
  const answer = run.status === 'Input required' ? input : undefined
  const now = Date.now()
  const status = event.outcome === 'failed' ? 'Failed' : event.outcome === 'verified' ? 'Verified' : 'Completed'
  const last = run.index === run.events.length - 1
  return {
    ...run, index: last ? run.index : run.index + 1, status: last ? 'Verified' : 'Running', field: answer || run.field,
    fields: answer ? { ...run.fields, [event.operation]: answer } : run.fields,
    events: run.events.map((item, index) => index === run.index
      ? { ...item, status, timestamp: now, duration: now - (item.startedAt ?? now), evidence: item.evidence }
      : index === run.index + 1 ? { ...item, status: 'In progress', startedAt: now } : item),
  }
}

export function stopRun(run: Run, rejected = false): Run {
  return {
    ...run, status: 'Stopped',
    summary: rejected ? 'You declined the proposed action. The preview stopped before submission.' : 'You stopped the preview. Any remaining steps were skipped.',
    events: run.events.map((item, index) => index === run.index ? { ...item, status: 'Stopped', timestamp: Date.now() } : item),
  }
}

