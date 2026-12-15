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
  liveImage?: string
  viewerUrl?: string
  pauseReason?: string
  choices?: { label: string; value: string; description?: string }[]
}

const step = (operation: string, label: string, action: string, reason: string, evidence: string, options?: Partial<Step>): Step =>
  ({ operation, label, action, reason, evidence, ...options })

const understand = step('understand', 'Understand', 'Identified the task and its requirements.', 'The route should reflect the user’s intention.', 'Matched a live execution scenario.')

const recipes: Record<Category, { site: string; summary: string; steps: Step[] }> = {
  workshop: {
    site: 'https://example.org',
    summary: 'Workshop registration workflow completed.',
    steps: [
      step('explore', 'Explore', 'Opened catalog.', 'Look for matching options.', 'Catalog scanned'),
      step('verify', 'Verify', 'Confirmed result.', 'Verify goal completion.', 'Verified', { outcome: 'verified' }),
    ],
  },
  products: {
    site: 'https://example.org',
    summary: 'Product comparison workflow completed.',
    steps: [
      step('search', 'Search', 'Searched product catalog.', 'Find matching options.', 'Listings returned'),
      step('verify', 'Verify', 'Confirmed selection.', 'Verify constraints.', 'Verified', { outcome: 'verified' }),
    ],
  },
  research: {
    site: 'https://example.org',
    summary: 'Research summary completed.',
    steps: [
      step('search', 'Discover', 'Found relevant sources.', 'Gather information.', 'Sources checked'),
      step('verify', 'Verify', 'Summarised findings.', 'Confirm accuracy.', 'Verified', { outcome: 'verified' }),
    ],
  },
  form: {
    site: 'https://example.org',
    summary: 'Form workflow completed.',
    steps: [
      step('form', 'Fill fields', 'Entered required details.', 'Prepare submission.', 'Fields filled'),
      step('verify', 'Verify', 'Confirmed submission.', 'Check confirmation.', 'Verified', { outcome: 'verified' }),
    ],
  },
  recovery: {
    site: 'https://example.org',
    summary: 'Recovery workflow completed.',
    steps: [
      step('branch', 'Fallback', 'Tried alternate route.', 'Recover from page error.', 'Fallback active'),
      step('verify', 'Verify', 'Confirmed outcome.', 'Report result.', 'Verified', { outcome: 'verified' }),
    ],
  },
}

export const examples: { label: string; instruction: string; category: Category }[] = [
  { label: 'Search', instruction: 'Search Wikipedia for MGNREGA Karnataka and open the Implementation section.', category: 'research' },
  { label: 'Compare', instruction: 'Search eBay for wireless mechanical keyboard and show top options.', category: 'products' },
  { label: 'Register', instruction: 'Open https://toscrape.com, go to Travel category, and open the first book.', category: 'workshop' },
  { label: 'Fill a form', instruction: 'Open https://herokuapp.com Form Authentication and log in as tomsmith.', category: 'form' },
]

export function classify(instruction: string): Category {
  const lower = instruction.toLowerCase()
  if (lower.includes('buy') || lower.includes('laptop') || lower.includes('price') || lower.includes('cart') || lower.includes('flight')) return 'products'
  if (lower.includes('form') || lower.includes('register') || lower.includes('apply') || lower.includes('login')) return 'form'
  if (lower.includes('workshop') || lower.includes('event') || lower.includes('book')) return 'workshop'
  return 'research'
}

export function createRun(instruction: string, category: Category, destination = ''): Run {
  const recipe = recipes[category] || recipes.research
  const site = destination || recipe.site
  const id = 'run-' + Date.now()
  const events: AgentEvent[] = [understand, ...recipe.steps].map((s, i) => ({
    ...s,
    id: `${id}-${i}`,
    taskId: id,
    category,
    status: i === 0 ? 'In progress' : 'Pending',
    websiteUrl: site,
    startedAt: i === 0 ? Date.now() : undefined,
  }))
  return {
    id,
    instruction,
    website: site,
    date: Date.now(),
    index: 0,
    status: 'Running',
    events,
    summary: recipe.summary,
  }
}
export function transition(run: Run, input?: string): Run {
  const nextIndex = Math.min(run.index + 1, run.events.length - 1)
  const isDone = nextIndex === run.events.length - 1
  const events = run.events.map((ev, i) => {
    if (i === run.index) return { ...ev, status: 'Completed' as EventStatus, timestamp: Date.now(), evidence: input || ev.evidence }
    if (i === nextIndex) return { ...ev, status: isDone ? 'Verified' as EventStatus : 'In progress' as EventStatus, startedAt: Date.now() }
    return ev
  })
  return {
    ...run,
    index: nextIndex,
    status: isDone ? 'Verified' : 'Running',
    events,
  }
}

export function stopRun(run: Run, rejected = false): Run {
  const events = run.events.map((ev, i) =>
    i === run.index ? { ...ev, status: 'Stopped' as EventStatus, timestamp: Date.now() } : ev
  )
  return {
    ...run,
    status: 'Stopped',
    events,
    summary: rejected ? 'Action rejected by user. Task stopped.' : 'Task stopped by user.',
  }
}

export class LiveAgentController {
  private ws: WebSocket | null = null

  start(
    instruction: string,
    websiteUrl: string,
    lang: string,
    onUpdate: (updater: (prev: Run | null) => Run | null) => void
  ) {
    const host = "autonomous-web-agent-f24s.onrender.com"
    const fallbackWs = "wss://" + host + "/ws"
    const envWs = (import.meta as any).env?.VITE_BACKEND_WS_URL
    const wsUrl = envWs && envWs.includes("autonomous-web-agent-f24s") ? envWs : fallbackWs




    const initialEvent: AgentEvent = {
      id: 'init-' + Date.now(),
      taskId: 'live-' + Date.now(),
      category: classify(instruction),
      operation: 'understand',
      label: 'Understand',
      action: 'Connecting to cloud browser...',
      reason: 'Initializing autonomous execution route.',
      evidence: websiteUrl || 'Auto-resolving destination via search',
      status: 'In progress',
      websiteUrl: websiteUrl || 'Searching...',
      startedAt: Date.now(),
    }

    const initialRun: Run = {
      id: 'run-' + Date.now(),
      instruction,
      website: websiteUrl || 'Auto-resolving...',
      date: Date.now(),
      index: 0,
      status: 'Running',
      events: [initialEvent],
      summary: '',
    }

    onUpdate(() => initialRun)
    this.ws = new WebSocket(wsUrl)

    this.ws.onopen = () => {
      this.ws?.send(
        JSON.stringify({
          type: 'start',
          url: websiteUrl,
          goal: instruction,
          lang,
        })
      )
    }

    this.ws.onmessage = (e) => {
      const msg = JSON.parse(e.data)

      if (msg.type === 'frame') {
        onUpdate((prev) =>
          prev
            ? {
                ...prev,
                website: msg.url || prev.website,
                liveImage: msg.image,
                viewerUrl: msg.viewer_url,
              }
            : null
        )
      } else if (msg.type === 'step_update') {
        onUpdate((prev) => {
          if (!prev) return null
          const updatedEvents = prev.events.map((ev, idx) =>
            idx === prev.index && ev.status === 'In progress'
              ? { ...ev, status: 'Completed' as EventStatus, timestamp: Date.now() }
              : ev
          )
          const nextEvent: AgentEvent = {
            id: 'step-' + Date.now(),
            taskId: prev.id,
            category: prev.events[0]?.category || 'research',
            operation: msg.operation || 'explore',
            label: msg.label || 'Step',
            action: msg.thought || '',
            reason: msg.thought || '',
            evidence: msg.evidence || msg.url || '',
            status: 'In progress',
            websiteUrl: msg.url || prev.website,
            startedAt: Date.now(),
          }
          return {
            ...prev,
            status: 'Running',
            website: msg.url || prev.website,
            events: [...updatedEvents, nextEvent],
            index: updatedEvents.length,
            choices: undefined,
            pauseReason: undefined,
          }
        })
      } else if (msg.type === 'pause') {
        onUpdate((prev) => {
          if (!prev) return null
          const nextStatus: RunStatus =
            msg.reason === 'risky_action' ? 'Approval required' : 'Input required'
          const events = prev.events.map((ev, i) =>
            i === prev.index
              ? { ...ev, status: nextStatus, reason: msg.summary || ev.reason }
              : ev
          )
          return {
            ...prev,
            status: nextStatus,
            events,
            pauseReason: msg.reason,
            choices: msg.choices || [],
          }
        })
      } else if (msg.type === 'done') {
        onUpdate((prev) => {
          if (!prev) return null
          const events = prev.events.map((ev, i) =>
            i === prev.index
              ? { ...ev, status: 'Verified' as EventStatus, timestamp: Date.now() }
              : ev
          )
          return {
            ...prev,
            status: 'Verified',
            events,
            summary: msg.summary || 'Task completed.',
            choices: undefined,
          }
        })
      }
    }

           this.ws.onerror = () => {
      onUpdate((prev) =>
        prev
          ? {
              ...prev,
              status: 'Stopped',
              summary: 'Connection error. Render server may be waking up—wait 30 seconds and try again.',
            }
          : null
      )
    }
  }

  pause() {
    this.ws?.send(JSON.stringify({ type: 'pause' }))
  }

  resume() {
    this.ws?.send(JSON.stringify({ type: 'resume' }))
  }

  selectChoice(value: string) {
    this.ws?.send(JSON.stringify({ type: 'select_choice', value }))
  }

  stop() {
    this.ws?.send(JSON.stringify({ type: 'stop' }))
    this.ws?.close()
  }
}
