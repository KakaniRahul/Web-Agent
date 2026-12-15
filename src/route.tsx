import React from "react";

export type RouteCategory =
  | "research_lookup"
  | "shopping_booking"
  | "portal_forms"
  | "account_messaging"
  | "general_navigation";

export interface RouteStepDef {
  step: number;
  icon: string;
  title: string;
  desc: string;
}

export const ROUTE_CATEGORIES: Record<RouteCategory, RouteStepDef[]> = {
  research_lookup: [
    { step: 1, icon: "🎯", title: "Intent Parsed", desc: "Understanding query" },
    { step: 2, icon: "🔍", title: "Querying Web", desc: "Searching sources" },
    { step: 3, icon: "📄", title: "Scanning Page", desc: "Reading content" },
    { step: 4, icon: "✅", title: "Verifying Data", desc: "Checking accuracy" },
    { step: 5, icon: "📋", title: "Summary Ready", desc: "Task completed" },
  ],
  shopping_booking: [
    { step: 1, icon: "🎯", title: "Intent Parsed", desc: "Analyzing request" },
    { step: 2, icon: "🏪", title: "Finding Store", desc: "Opening catalog" },
    { step: 3, icon: "🎛️", title: "Filtering Options", desc: "Matching criteria" },
    { step: 4, icon: "🛒", title: "Option Review", desc: "Awaiting selection" },
    { step: 5, icon: "🎉", title: "Completed", desc: "Action confirmed" },
  ],
  portal_forms: [
    { step: 1, icon: "🎯", title: "Intent Parsed", desc: "Identifying portal" },
    { step: 2, icon: "🌐", title: "Opening Portal", desc: "Navigating sections" },
    { step: 3, icon: "✍️", title: "Filling Fields", desc: "Entering details" },
    { step: 4, icon: "🛡️", title: "Safety Check", desc: "User verification" },
    { step: 5, icon: "📨", title: "Submitted", desc: "Workflow finished" },
  ],
  account_messaging: [
    { step: 1, icon: "🎯", title: "Intent Parsed", desc: "Reading command" },
    { step: 2, icon: "📱", title: "Loading App", desc: "Connecting workspace" },
    { step: 3, icon: "🔐", title: "Auth Check", desc: "Verifying session" },
    { step: 4, icon: "⚡", title: "Executing Action", desc: "Performing task" },
    { step: 5, icon: "✅", title: "Confirmed", desc: "Done" },
  ],
  general_navigation: [
    { step: 1, icon: "🎯", title: "Intent Parsed", desc: "Planning route" },
    { step: 2, icon: "🧭", title: "Resolving Site", desc: "Locating webpage" },
    { step: 3, icon: "🖱️", title: "Navigating UI", desc: "Interacting with page" },
    { step: 4, icon: "🔎", title: "Checking Goal", desc: "Validating state" },
    { step: 5, icon: "🏁", title: "Done", desc: "Execution complete" },
  ],
};

interface ExecutionRouteProps {
  category: RouteCategory;
  activeStep: number;
  isRunning: boolean;
}

export const ExecutionRoute: React.FC<ExecutionRouteProps> = ({
  category,
  activeStep,
  isRunning,
}) => {
  const steps = ROUTE_CATEGORIES[category] || ROUTE_CATEGORIES.general_navigation;

  return (
    <div className="execution-route-bar" style={{ display: "flex", gap: "10px", overflowX: "auto", padding: "12px" }}>
      {steps.map((s) => {
        const isActive = s.step === activeStep && isRunning;
        const isDone = s.step < activeStep || (!isRunning && activeStep === 5);

        return (
          <div
            key={s.step}
            className={`route-node ${isActive ? "route-active-green" : ""} ${isDone ? "route-done" : ""}`}
            style={{
              flex: 1,
              minWidth: "120px",
              padding: "10px",
              borderRadius: "10px",
              border: isActive ? "2px solid #10b981" : isDone ? "1px solid #059669" : "1px solid #334155",
              background: isActive ? "rgba(16, 185, 129, 0.18)" : isDone ? "rgba(5, 150, 105, 0.1)" : "#0f172a",
              boxShadow: isActive ? "0 0 14px rgba(16, 185, 129, 0.45)" : "none",
              transition: "all 0.3s ease",
            }}
          >
            <div style={{ fontSize: "20px" }}>{s.icon}</div>
            <div style={{ fontWeight: 600, fontSize: "13px", color: isActive ? "#34d399" : "#f8fafc" }}>
              {s.title}
            </div>
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>{s.desc}</div>
          </div>
        );
      })}
    </div>
  );
};
