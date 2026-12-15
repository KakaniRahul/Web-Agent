import { RouteCategory } from "./route";

export interface ChoiceItem {
  label: string;
  value: string;
  description?: string;
}

export interface AgentCallbacks {
  onRouteInit: (category: RouteCategory, step: number) => void;
  onStepUpdate: (step: number, thought: string, url: string) => void;
  onFrame: (image: string, url: string, viewerUrl: string) => void;
  onPause: (reason: string, summary: string, choices?: ChoiceItem[]) => void;
  onDone: (summary: string) => void;
  onError: (err: string) => void;
}

export interface HistoryEntry {
  id: string;
  goal: string;
  url: string;
  summary: string;
  timestamp: string;
}

export class AgentSocketClient {
  private ws: WebSocket | null = null;

  start(url: string, goal: string, lang: string, cb: AgentCallbacks) {
    const wsUrl =
      import.meta.env.VITE_BACKEND_WS_URL ||
      "wss://https://onrender.com";

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      this.ws?.send(JSON.stringify({ type: "start", url, goal, lang }));
    };

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "route_init") {
        cb.onRouteInit(msg.category, msg.active_step);
      } else if (msg.type === "step_update") {
        cb.onStepUpdate(msg.route_step, msg.thought, msg.url);
      } else if (msg.type === "frame") {
        cb.onFrame(msg.image, msg.url, msg.viewer_url);
      } else if (msg.type === "pause") {
        cb.onPause(msg.reason, msg.summary, msg.choices || []);
      } else if (msg.type === "done") {
        savePromptHistory({
          id: Date.now().toString(),
          goal,
          url: url || "Auto-Resolved via Search",
          summary: msg.summary,
          timestamp: new Date().toLocaleTimeString(),
        });
        cb.onDone(msg.summary);
      }
    };

    this.ws.onerror = () => cb.onError("WebSocket connection failed. Waking up server—retry in 30s.");
  }

  pause() {
    this.ws?.send(JSON.stringify({ type: "pause" }));
  }

  resume() {
    this.ws?.send(JSON.stringify({ type: "resume" }));
  }

  selectChoice(value: string) {
    this.ws?.send(JSON.stringify({ type: "select_choice", value }));
  }

  stop() {
    this.ws?.close();
  }
}

export function savePromptHistory(entry: HistoryEntry) {
  const existing: HistoryEntry[] = JSON.parse(localStorage.getItem("agent_history") || "[]");
  localStorage.setItem("agent_history", JSON.stringify([entry, ...existing].slice(0, 25)));
}

export function getPromptHistory(): HistoryEntry[] {
  return JSON.parse(localStorage.getItem("agent_history") || "[]");
}
