# WHISTLECODE Component Inventory & Specifications

This inventory establishes the canonical specification for all reusable UI components in WHISTLECODE.
Every component adheres to WCAG 2.2 AA standards, utilizes centralized tokens from `design-tokens.json`, and enforces deterministic state modeling.

---

## Table of Contents
1. [General Design & State Rules](#general-design--state-rules)
2. [Standard UI Components](#standard-ui-components)
   - [Button](#button)
   - [Icon Button](#icon-button)
   - [Input](#input)
   - [Select](#select)
   - [Textarea](#textarea)
   - [Checkbox](#checkbox)
   - [Radio](#radio)
   - [Switch](#switch)
   - [Badge](#badge)
   - [Tag](#tag)
   - [Card](#card)
   - [Modal](#modal)
   - [Drawer](#drawer)
   - [Tooltip](#tooltip)
   - [Toast](#toast)
   - [Table](#table)
   - [Tabs](#tabs)
   - [Breadcrumb](#breadcrumb)
   - [Pagination](#pagination)
   - [Stepper](#stepper)
   - [Progress Bar](#progress-bar)
   - [Skeleton](#skeleton)
   - [Empty State](#empty-state)
   - [Error State](#error-state)
   - [Confirmation Dialog](#confirmation-dialog)
3. [WHISTLECODE AI & Automation Components](#whistlecode-ai--automation-components)
   - [Agent Chat Message](#agent-chat-message)
   - [Agent Status Indicator](#agent-status-indicator)
   - [Execution Timeline](#execution-timeline)
   - [Tool Invocation Card](#tool-invocation-card)
   - [Approval Card](#approval-card)
   - [Integration Card](#integration-card)
   - [Workflow Node](#workflow-node)
   - [Workflow Connector](#workflow-connector)
   - [Execution Result](#execution-result)
   - [Task Activity Panel](#task-activity-panel)
   - [Permission Warning](#permission-warning)

---

## General Design & State Rules

- **Interactive States**: Every clickable or focusable element must support 6 states: `idle`, `hover`, `focus-visible`, `active`, `disabled`, and `loading`.
- **Focus Rings**: Never remove `outline: none` without applying `focus-visible` offset ring (`box-shadow: 0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-brand-primary)`).
- **Hit Target Size**: Minimum 44x44px bounding area on touch, minimum 32x32px desktop target area.
- **Color Independence**: Never convey status by color alone; always pair color with text labels, icons, or status badges.

---

## Standard UI Components

### Button

- **Purpose**: Primary interactive trigger for actions, submissions, workflows, and dialog confirmations.
- **Variants**:
  - `primary`: High-emphasis actions (e.g., Run Agent, Approve, Save).
  - `secondary`: Neutral actions (e.g., Cancel, Back, Export).
  - `outline`: Medium-emphasis actions or secondary toolbar triggers.
  - `ghost`: Low-emphasis actions within dense tables or headers.
  - `danger`: Destructive actions (e.g., Delete Automation, Revoke Access).
- **Sizes**:
  - `sm`: Height 32px, text-xs, padding 6px 12px.
  - `md`: Height 38px, text-sm, padding 8px 16px (default).
  - `lg`: Height 44px, text-base, padding 10px 20px.
- **Interaction States**:
  - `idle`: Solid or outlined per variant.
  - `hover`: Darkened background by 8% or subtle surface tint.
  - `focus-visible`: 2px double focus ring.
  - `active`: Scale 0.98 or darkened by 12%.
  - `disabled`: Opacity 0.5, pointer-events none, `cursor: not-allowed`.
  - `loading`: Spinner replaces leading icon, text remains or becomes "Processing...", `aria-busy="true"`.
- **Accessibility**:
  - Use native `<button type="button|submit">`.
  - Provide `aria-label` when text is not descriptive enough.
  - If loading, announce state via `aria-live="polite"` or `aria-disabled="true"`.
- **Do & Don't**:
  - **Do**: Keep button copy concise and verb-driven ("Run Plan", "Approve Step").
  - **Don't**: Use div or span with click handlers instead of button.
- **Example Usage**:
```tsx
<button
  type="button"
  className="btn btn-primary btn-md"
  disabled={isLoading}
  aria-busy={isLoading}
  onClick={handleApprove}
>
  {isLoading ? <Spinner size="sm" aria-hidden="true" /> : <CheckIcon aria-hidden="true" />}
  <span>Approve Operation</span>
</button>
```

---

### Icon Button

- **Purpose**: Compact button displaying only an icon for toolbars, headers, and quick actions.
- **Variants**: `ghost`, `outline`, `subtle`.
- **Sizes**: `sm` (28x28px, icon 14px), `md` (36x36px, icon 18px), `lg` (44x44px, icon 22px).
- **Accessibility**:
  - **Mandatory**: Must have a meaningful `aria-label` or visually hidden text (`sr-only`).
  - Must display a native or custom Tooltip on hover/focus.
- **Do & Don't**:
  - **Do**: Always provide `aria-label="Refresh run logs"`.
  - **Don't**: Leave icon button without an accessible name.
- **Example Usage**:
```tsx
<button
  type="button"
  className="icon-btn ghost"
  aria-label="Stop agent execution"
  onClick={handleCancel}
>
  <SquareIcon className="w-4 h-4 text-rose-600" aria-hidden="true" />
</button>
```

---

### Input

- **Purpose**: Single-line text entry for prompt fields, parameters, API keys, and filter inputs.
- **Variants**: `default`, `filled`, `monospace` (for code/identifiers/tokens).
- **Sizes**: `sm` (32px), `md` (38px), `lg` (44px).
- **Interaction States**: `idle`, `hover`, `focus` (primary border + ring), `error` (rose border + message), `disabled`.
- **Accessibility**:
  - Explicit `<label for="id">` association.
  - Linked error messages via `aria-describedby="id-error"`.
  - `aria-invalid="true"` when validation fails.
- **Do & Don't**:
  - **Do**: Place labels outside the input, not inside as disappearing placeholders.
  - **Don't**: Use placeholder as the only label.
- **Example Usage**:
```tsx
<div className="input-group">
  <label htmlFor="agent-name" className="input-label">Agent Name</label>
  <input
    id="agent-name"
    type="text"
    className="input-field input-md"
    aria-invalid={!!error}
    aria-describedby={error ? "agent-name-error" : undefined}
    value={name}
    onChange={e => setName(e.target.value)}
  />
  {error && <span id="agent-name-error" className="input-error-msg" role="alert">{error}</span>}
</div>
```

---

### Select

- **Purpose**: Dropdown for picking a single option from a list (e.g., AI Model, Environment, Integration).
- **Variants**: Native `<select>` for standard forms; custom accessible Listbox (Radix UI) for rich options with status badges.
- **Sizes**: `sm` (32px), `md` (38px), `lg` (44px).
- **Accessibility**: Support arrow-key navigation (`Up`/`Down`), `Home`/`End`, `Escape` to close, and `Enter` to select.
- **Example Usage**:
```tsx
<label htmlFor="ai-model-select" className="input-label">Inference Model</label>
<select id="ai-model-select" className="select-field" value={model} onChange={e => setModel(e.target.value)}>
  <option value="gpt-4o">GPT-4o (High Reasoning)</option>
  <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Agentic)</option>
  <option value="ollama-local">Ollama Local (Offline)</option>
</select>
```

---

### Textarea

- **Purpose**: Multi-line input for prompt engineering, workflow specifications, or step notes.
- **Variants**: `fixed`, `auto-resize`.
- **Sizes**: Minimum 3 rows (80px), expandable.
- **Accessibility**: Linked label, character count announced via `aria-live="polite"` if limited.

---

### Checkbox & Radio

- **Purpose**: Checkbox for multi-item selection/toggle permissions; Radio for mutually exclusive options.
- **States**: `unchecked`, `checked`, `indeterminate` (for checkbox hierarchies).
- **Accessibility**: Native input styled with appearance-none or Radix Checkbox, linked via label for whole hit area.

---

### Switch

- **Purpose**: Instant toggle for settings (e.g., "Human Approval Required", "Auto-Heal Errors").
- **Accessibility**: `role="switch"`, `aria-checked="true|false"`, label association.

---

### Badge & Tag

- **Purpose**:
  - `Badge`: Non-interactive status or numerical count (e.g., "Running", "Failed", "3 Pending").
  - `Tag`: Dismissible or filterable metadata chip (e.g., `#salesforce`, `trigger:webhook`).
- **Status Variants**: `neutral`, `info`, `success`, `warning`, `danger`.
- **Example Usage**:
```tsx
<span className="badge badge-success">
  <span className="status-dot success" aria-hidden="true" />
  Active
</span>
```

---

### Card

- **Purpose**: Structural container grouping related information (e.g., Automation summary, Metric, Tool card).
- **Variants**: `flat` (subtle border), `elevated` (subtle shadow), `interactive` (hover border highlight).
- **Tokens**: `background: var(--color-surface)`, `border: 1px solid var(--color-border)`, `border-radius: var(--radius-lg)`.

---

### Modal & Confirmation Dialog

- **Purpose**: Interruptive surface demanding user attention before executing sensitive actions or configuring steps.
- **Accessibility**:
  - `role="dialog"` or `role="alertdialog"`.
  - `aria-modal="true"`.
  - `aria-labelledby` linked to title; `aria-describedby` linked to body.
  - Focus trapped inside dialog while open.
  - `Escape` key closes dialog (unless blocking critical approval).
  - Returning focus to the trigger button upon close.

---

### Drawer

- **Purpose**: Slide-over panel for dense secondary context (e.g., Step Inspection, Node Configuration, Audit Details).
- **Behavior**: Slides from right edge, width 420px - 640px.

---

### Tooltip

- **Purpose**: Contextual helper text revealed on hover or keyboard focus of an element.
- **Rules**:
  - Must never contain essential interactive controls.
  - Must be dismissible via `Escape`.
  - Must remain open while hovering over the tooltip itself.

---

### Toast

- **Purpose**: Non-intrusive transient notification confirming asynchronous actions or background updates.
- **Variants**: `info`, `success`, `warning`, `error`.
- **Accessibility**: `role="status"` (`aria-live="polite"`) for success/info; `role="alert"` (`aria-live="assertive"`) for error.

---

### Table

- **Purpose**: Tabular data display for Run History, Audit Logs, and Automation lists.
- **Rules**:
  - Must use `<table>`, `<thead>`, `<tbody>`, `<th> scope="col"`, `<td>`.
  - Header sorting buttons with `aria-sort="ascending|descending|none"`.
  - Monospace formatting for timestamps, IDs, and execution durations.

---

### Tabs, Breadcrumb & Pagination

- **Tabs**: `role="tablist"`, `role="tab"`, `role="tabpanel"`. Left/Right arrow keys navigate tabs.
- **Breadcrumb**: `<nav aria-label="Breadcrumb">` with `<ol>` and `aria-current="page"` on the current node.
- **Pagination**: Accessible previous/next buttons, explicit page numbers with `aria-current="page"`.

---

### Stepper & Progress Bar

- **Stepper**: Sequential milestone indicator (e.g., Plan -> Approve -> Execute -> Verify). Current step has `aria-current="step"`.
- **Progress Bar**: `role="progressbar"`, `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`.

---

### Skeleton, Empty State & Error State

- **Skeleton**: Visual placeholder matching the exact geometric footprint of incoming content to avoid layout shift.
- **Empty State**: Clear illustration/icon, title, explanation, and primary call-to-action button.
- **Error State**: Non-technical problem explanation, diagnostic error code, and actionable "Retry" or "Recover" button.

---

## WHISTLECODE AI & Automation Components

### Agent Chat Message

- **Purpose**: Displays conversational exchanges between the human operator and the WhistleCode agent.
- **Variants**:
  - `user`: Right-aligned or distinct light-slate container; shows user avatar/initials.
  - `agent`: Left-aligned card; shows WhistleCode icon, model attribution, and structured reasoning collapsible.
  - `system`: Centered pill/callout for session lifecycle events (e.g., "Agent disconnected", "HMAC key rotated").
- **Features**:
  - Markdown message formatting (code blocks with copy button, bold, lists).
  - Attached artifact badges (spreadsheets, logs, screenshots).
  - Action buttons in agent footer: "Copy Response", "Regenerate Plan", "View Execution Trace".
- **Accessibility**:
  - Grouped in an `<ol role="log" aria-label="Conversation history">`.
  - New agent messages appended announce with `aria-live="polite"`.
- **Example Usage**:
```tsx
<article className="chat-msg chat-msg-agent" aria-label="Agent response">
  <div className="msg-header">
    <WhistleCodeIcon className="w-5 h-5 text-blue-600" aria-hidden="true" />
    <span className="msg-author">WhistleCode Assistant</span>
    <span className="msg-timestamp">10:42 AM</span>
  </div>
  <div className="msg-content">
    <p>I have drafted a plan to create the Trello card and notify the Slack channel.</p>
  </div>
</article>
```

---

### Agent Status Indicator

- **Purpose**: Persistent, glanceable indicator of agent cognitive and execution state.
- **States**:
  - `Draft`: Gray dot + "Draft"
  - `Planning`: Pulsing purple dot + "Planning..."
  - `Waiting for Connection`: Amber exclamation + "Connection Required"
  - `Awaiting Approval`: Amber badge + "Awaiting Approval"
  - `Running`: Animated blue spinner + "Running (Step 2/5)"
  - `Completed`: Solid green check + "Completed"
  - `Partially Completed`: Yellow warning icon + "Partially Completed"
  - `Failed`: Red X icon + "Failed"
  - `Cancelled`: Slate pause icon + "Cancelled"
- **Tokens**: Uses `color.agentState` tokens.

---

### Execution Timeline

- **Purpose**: Vertical or horizontal step-by-step trace showing real-time execution progress.
- **Items**:
  - Step index & title.
  - Associated tool/application icon.
  - Status indicator (pending, running, success, failed, skipped).
  - Duration badge (`320ms`, `1.4s`).
  - Expandable inspector for parameters and return values.
- **Accessibility**:
  - `<ol className="timeline" aria-label="Execution steps">`.
  - Active step marked with `aria-current="step"`.

---

### Tool Invocation Card

- **Purpose**: Card embedded in chat or activity panel showing an external tool invocation (e.g., `trello.create_card`, `slack.send_message`).
- **Features**:
  - Tool namespace and method name in monospace.
  - Sanitized inputs (passwords and tokens redacted with `[REDACTED]`).
  - Output summary or payload snippet with collapsible raw JSON viewer.
  - Execution badge: `Success (200 OK)` or `Error (403 Forbidden)`.
- **Do & Don't**:
  - **Do**: Always redact secrets and sensitive tokens.
  - **Don't**: Display unformatted raw JSON dumps by default.

---

### Approval Card

- **Purpose**: High-visibility interactive card requiring explicit human approval before dangerous or irreversible actions execute.
- **Required Fields**:
  - Risk Level Badge (`Low`, `Medium`, `High`, `Critical`).
  - Requested Action description.
  - Application & Scope affected (e.g., "Slack: #general - Post Message").
  - Data payload diff or summary.
  - HMAC Plan Signature verification status.
  - Two primary actions: "Approve & Execute" (green/primary) and "Reject Plan" (danger/ghost).
- **Example Usage**:
```tsx
<div className="approval-card border-amber-300 bg-amber-50" role="region" aria-label="Action Approval Request">
  <div className="flex items-center justify-between">
    <span className="badge badge-warning">High Risk Action</span>
    <span className="text-xs text-slate-500 font-mono">HMAC: Verified</span>
  </div>
  <h4 className="text-sm font-semibold mt-2">Approve external API call: Trello & Slack</h4>
  <p className="text-xs text-slate-600 mt-1">
    The agent will create a card in board <strong>Engineering Tasks</strong> and post a notification to <strong>#eng-team</strong>.
  </p>
  <div className="approval-actions mt-3 flex gap-2">
    <button type="button" className="btn btn-sm btn-primary" onClick={handleApprove}>Approve & Proceed</button>
    <button type="button" className="btn btn-sm btn-outline text-rose-600" onClick={handleReject}>Reject</button>
  </div>
</div>
```

---

### Integration Card

- **Purpose**: Shows connected application status in Connected Applications Hub.
- **Content**:
  - App Icon (Slack, Trello, GitHub, Salesforce, Jira, Google).
  - Application Name.
  - Health Status (`Connected`, `Expired Token`, `Disconnected`, `Error`).
  - Last synced timestamp.
  - Authorized Scopes count.
  - Action button: `Configure`, `Reconnect`, or `Disconnect`.

---

### Workflow Node & Workflow Connector

- **Purpose**: Visual elements on the Workflow Builder canvas.
- **Node Types**:
  - `Trigger Node`: Entry point (webhook, schedule, chat prompt).
  - `Action Node`: Execution step (tool call, HTTP request, script).
  - `Condition Node`: Decision branch (if/else).
  - `Approval Node`: Human-in-the-loop gate.
- **Connector**: Directional bezier curve with status color (neutral idle, active blue, error red).

---

### Execution Result

- **Purpose**: Summarizes task execution postconditions and concrete outcomes.
- **Content**:
  - Verification check: `All 3 postconditions passed`.
  - Artifact links (e.g., "Trello Card #481", "Slack Message Link").
  - Execution summary metrics: Total time, API calls count, tokens consumed.
  - Next actions: "Save as Reusable Automation", "Run Again", "Share Run Log".

---

### Task Activity Panel

- **Purpose**: Collapsible sidebar or drawer showing real-time background logs, tool calls, and state transitions during an active agent session.

---

### Permission Warning

- **Purpose**: Alert banner warning the user of insufficient OAuth scopes, missing environment secrets, or elevated system permissions.
- **Variants**: `warning`, `critical`.
- **Action**: Direct link or button to "Authorize Scopes" or "Set Secret".
