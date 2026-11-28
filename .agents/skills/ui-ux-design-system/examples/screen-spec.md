# Screen Specification: WHISTLECODE AI Agent Chat ("Ask AI")

This document provides the canonical screen specification for the core WHISTLECODE AI Agent Chat experience.
It defines layout structure, state transitions, responsive behavior, component mapping, and accessibility guarantees.

---

## 1. User Objective

Enable human operators to converse naturally with the WhistleCode autonomous agent to:
1. Express automation goals in plain English (e.g., *"Check customer churn in Stripe and notify the team on Slack"*).
2. Review the agent's planned steps and target applications before execution.
3. Explicitly approve or modify high-risk actions through an HMAC-secured gate.
4. Monitor live progress, tool execution payloads, and postcondition verification.
5. Review the final execution artifacts and optionally convert the session into a reusable automation.

---

## 2. Screen Hierarchy & Information Architecture

```
+--------------------------------------------------------------------------------------------------+
| Top Ribbon Header: Breadcrumb ("Automations > Ask AI") | Agent State Badge | Stop Execution Btn   |
+--------------------------------------------------------------------+-----------------------------+
|                                                                    |                             |
| Main Conversational Viewport (Left / Center, 65% width)            | Process & Details Inspector |
|                                                                    | (Right Panel, 35% width)    |
| - Session Header & Model Selector (Claude 3.5 Sonnet / Ollama)     |                             |
| - Chat Message Stream (<ol role="log">)                            | - Live Execution Stepper    |
|   - User Prompts                                                   | - Active Tool Calls         |
|   - Agent Reasoning Collapsible                                    | - Parameter Inspection      |
|   - Execution Plan Preview Card                                    | - Postcondition Verification|
|   - In-Line Human Approval Gate                                    | - Raw Logs / Terminal Tab   |
|   - Step Outcome Artifacts                                         |                             |
|                                                                    |                             |
| - Persistent Bottom Composer                                       |                             |
|   - Multi-line Prompt Textarea                                     |                             |
|   - Attachment & Integration Quick-Pills (@slack, @trello)        |                             |
|   - Send Button (with Cmd+Enter accelerator)                       |                             |
+--------------------------------------------------------------------+-----------------------------+
```

---

## 3. Layout Structure & Wireframe

### Grid & Dimensions:
- **Global Container**: 100vw, 100vh viewport lock (no outer window scrollbar).
- **Left/Center Chat Area**: `flex: 1`, min-width 0, max-width 900px centered when inspector is closed; scrollable message list with auto-scroll lock on new incoming tokens.
- **Right Details Panel**: Width 420px (resizable up to 560px on wide screens; collapsible to 0px).
- **Composer Dock**: Fixed at bottom of chat column, padded 16px 24px, with subtle backdrop blur (`backdrop-filter: blur(8px)`).

---

## 4. Main Components Used

| Component | Variant / Token | Purpose |
| :--- | :--- | :--- |
| `AgentStatusIndicator` | Planning / Running / Awaiting Approval | Displays real-time cognitive state in header & chat. |
| `AgentChatMessage` | Agent / User / System | Primary conversation bubble with markdown rendering. |
| `ApprovalCard` | Warning / High-Risk | Interactive HMAC gate for confirming external API calls. |
| `ExecutionTimeline` | Vertical Stepper with active spinner | Live tracking of multi-step tool calls. |
| `ToolInvocationCard` | Monospace input/output drawer | Inspects sanitized payloads sent to third-party APIs. |
| `Button` | Primary, Ghost, Danger | Primary triggers (Send, Stop, Approve, Reject). |
| `Badge` | Neutral, Success, Warning | Integration tags and status badges. |

---

## 5. Screen States

### A. Empty State (Initial Visit / New Thread)
- **Visuals**: Centered hero layout. Subtle WhistleCode glyph (32x32px), title *"What would you like to automate today?"*.
- **Helper Cards (Prompt Starters)**:
  - ⚡ *"Create a Trello task and notify our team on Slack"*
  - 📊 *"Sync unassigned GitHub issues into Notion sprint board"*
  - 🔄 *"Schedule daily backup of customer CRM records to S3"*
- **Status Indicator**: `Draft` (Slate dot).
- **Composer**: Focused with placeholder *"Describe a task, workflow, or connect tools with @..."*.

### B. Planning State
- **Trigger**: User sends prompt.
- **Visuals**:
  - Chat stream appends user message immediately.
  - Agent message placeholder appears with a gentle pulsing blue aura: *"Analyzing request and evaluating tool capabilities..."*.
  - Status indicator transitions to `Planning` (indigo pulse).
  - Stop button becomes active in the top ribbon.
- **Inspector**: Displays "Synthesizing execution plan (Step 0/3)".

### C. Approval State (Human-in-the-Loop Gate)
- **Trigger**: Agent synthesizes a plan that requires external writes or sensitive data access.
- **Visuals**:
  - The chat stream displays an `ApprovalCard` with an amber border (`border-amber-400`) and subtle light amber background (`bg-amber-50`).
  - Clear breakdown:
    - **Risk Level**: `High Risk` (write operations to external production services).
    - **Action**: `Trello.create_card` (Board: "Sprint Backlog", Title: "Fix Auth Timeout") & `Slack.post_message` (Channel: "#eng-alerts").
    - **HMAC Signature**: Validated `sha256:7f4c9...`.
  - **Action Buttons**:
    - `Approve & Execute` (Primary Blue / Green, autofocus).
    - `Reject Plan` (Ghost Outline).
    - `Modify Parameters` (Secondary).
  - Status indicator shifts to `Awaiting Approval` (Amber badge).
  - Composer is disabled with message: *"Please approve or reject the plan above to continue"*.

### D. Running / Execution State
- **Trigger**: User clicks "Approve & Execute".
- **Visuals**:
  - Approval card transitions to a confirmed state with a green checkmark: *"Approved by operator at 10:44:12"*.
  - Execution timeline in the right panel springs to life:
    - Step 1: `Trello.verify_auth` -> Completed (140ms).
    - Step 2: `Trello.create_card` -> Running (spinner, elapsed 850ms).
    - Step 3: `Slack.post_message` -> Pending.
  - Status indicator in header displays: `Running (Step 2/3)` with active spinner.
  - "Stop Execution" button is highlighted in red outline.

### E. Success State
- **Trigger**: All steps completed and postconditions verified.
- **Visuals**:
  - Agent appends final summary message in chat:
    - *"Task executed successfully. Created Trello Card #104 and sent confirmation to Slack #eng-alerts."*
  - Attached Artifact Cards:
    - Link to Trello Card with live external badge.
    - Slack message permalink preview.
  - Verification Badge: `✓ 2/2 Postconditions verified`.
  - Action button: *"Save as reusable automation"* and *"Export audit log"*.
  - Status indicator changes to `Completed` (Emerald checkmark).

### F. Error & Recovery State
- **Trigger**: Network failure, rate limit, or invalid postcondition (e.g., Slack channel archived).
- **Visuals**:
  - Execution timeline highlights the failed step in red (`rose-600`).
  - Error Card displayed in chat:
    - **Error**: `Slack API Error: channel_not_found`.
    - **Cause**: Channel `#eng-alerts` was renamed or archived.
    - **Diagnostic**: Step 1 (Trello) succeeded, Step 2 (Slack) failed.
  - **Recovery Options**:
    - 🔄 `Pick another channel & Retry` (Dropdown input directly in chat).
    - ⏭️ `Skip this step and complete`.
    - 🛑 `Abort and Rollback Step 1`.

---

## 6. Responsive Behavior Across Breakpoints

| Breakpoint | Width | Layout Adjustments |
| :--- | :--- | :--- |
| **Mobile** | `375px` | Single-column stack. Right inspector panel collapses into a bottom sheet / drawer accessible via a top "Steps (2/3)" pill button. Composer inputs adjust to 100% width with touch-friendly 44px buttons. |
| **Tablet** | `768px` | Single-column chat default; inspector opens as an overlay drawer (sliding from right, width 380px) on user demand or automatically during active approvals. |
| **Laptop** | `1280px` | 2-column split layout (60% chat, 40% inspector). Both panels visible simultaneously without overlapping. |
| **Desktop** | `1440px+`| 2-column centered layout with max-width 1600px container. Generous margins, comfortable typography density, full monospace tool inspector visible. |

---

## 7. Accessibility Guarantees (WCAG 2.2 AA)

1. **Screen Reader Live Announcements**:
   - The message list is wrapped in `<ol role="log" aria-label="Conversation stream" aria-live="polite">`.
   - Critical approval gates trigger an assertive alert: `<div role="alert" aria-label="Human approval required">`.
2. **Keyboard Traps & Shortcuts**:
   - `Cmd/Ctrl + Enter`: Submit prompt.
   - `Escape`: Close right-hand inspector drawer or dismiss modals.
   - `Tab`: Navigates cleanly from composer to approval buttons without getting trapped in code blocks.
3. **Contrast Compliance**:
   - Primary text `#0f172a` on `#ffffff` (Contrast 15.8:1).
   - Secondary text `#475569` on `#ffffff` (Contrast 6.8:1).
   - Amber approval badge `#b45309` on `#fef3c7` (Contrast 5.1:1).
4. **Touch Target**:
   - Send button, stop button, approval buttons all have a minimum bounding box of 44x44px on touch viewports.
