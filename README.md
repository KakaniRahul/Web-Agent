# Autonomous Web Task Agent

Web Agent is a local frontend preview for an accessible web task agent. The home screen follows the supplied reference, with a task composer and an expandable execution route.

## Run locally

From this folder, using Node.js 20.19 or newer:

```sh
npm ci
npm run dev
```

Vite prints the local address, normally http://127.0.0.1:5173. To build and serve the production version:

```sh
npm run build
npm run preview
```

## Try the preview

- **Register** finds a free AI workshop, compares sample events, asks for a workshop and reminder preference, and waits for approval before verifying a demo receipt.
- **Compare** filters sample laptops by price and memory and shows a rejected branch.
- **Search** summarises sample renewable-energy briefings.
- **Fill a form** asks for a programme, then waits for approval before simulating submission.
- **Help → Try recovery** shows an unavailable page and a partial result from an alternate archive.

Choose a shortcut to fill the composer, then press Enter or select the arrow. Use Shift+Enter for a new line. Select a route node to inspect its reasoning and evidence. Activity keeps finished and stopped routes in the current browser.

The Assist accessibility workspace offers Voice, Listen, Simplify and Guided Assistance. Voice and playback use browser speech capabilities. Availability depends on browser support, device permissions and installed voices. The editable transcript and visible announcements remain available throughout. Preferences store high contrast, text size, reduced motion, speech speed, spoken progress and the completion notice locally.

## Assist and hands-free controls

Open **Assist · Accessibility** to use Voice, Listen, Simplify or Guided Assistance. Voice commands also have a text fallback. Try “Find a free AI workshop”, “Read my options”, “Select the first option”, “Where am I?”, “What happens next?”, “Describe page”, “Inspect”, “Repeat that”, “Pause the task”, “Continue”, “Stop everything”, and “Go home”.

During review, choose Approve or Reject on the screen. For voice, “Approve” reads the proposed action. A separate, confidently recognised “Confirm simulated submission” is required to proceed. If your browser does not report sufficient confidence, use the text command or keyboard confirmation. Recognition is suspended while the agent speaks.

Listen and Simplify offer three information levels. Guided Assistance uses actual task checkpoints in the workshop and college registration simulations. The route also has a static text view. Preferences are saved locally.

## Simulation and integration

The fixtures in `src/engine.ts` simulate page exploration, searches, form preparation, alternate routes, evidence and verification. The browser panel displays sample content. A supplied website address labels the route without being opened. Unsupported instructions produce an explanation.

The route chart, transcript, inspector and history use the same `AgentEvent` records. A production integration would replace the timed transitions with an API or event stream, connect browser previews and evidence to the engine, and send input, pause, stop and approval actions through the same task lifecycle. History and preferences currently use browser storage.

