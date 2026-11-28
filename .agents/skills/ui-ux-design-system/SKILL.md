---
name: ui-ux-design-system
description: Designs, reviews, and implements accessible, responsive, production-ready user interfaces for AI agentic automation products. Use when creating new screens, user flows, dashboards, forms, component libraries, design systems, UI refactors, accessibility fixes, or converting designs into frontend code.
---

# WHISTLECODE UI/UX Design System Skill

This skill is the definitive guide and operational engine for designing, reviewing, improving, and implementing production-grade user interfaces for **WHISTLECODE**—an autonomous, AI-powered agentic automation platform.

WHISTLECODE empowers users to command AI agents in natural language, integrate external enterprise applications, record and synthesize workflows, monitor deterministic execution, and enforce cryptographic human-in-the-loop approvals.

The UI must reflect a **modern AI developer and automation tool**, communicating reliability, control, intelligence, and transparency—never a generic SaaS dashboard.

---

## 1. Skill Resources & References

Before proposing or implementing any UI changes, consult the companion resources in this skill:
- **Design Tokens**: [design-tokens.json](resources/design-tokens.json) — Centralized colors, typography, 4px spacing scale, elevation, motion, and breakpoints.
- **Component Inventory**: [component-inventory.md](resources/component-inventory.md) — Exact specifications for standard and agentic components.
- **Accessibility Checklist**: [accessibility-checklist.md](resources/accessibility-checklist.md) — WCAG 2.2 AA audit items, focus rules, and ARIA guidelines.
- **UX Heuristics**: [ux-heuristics.md](resources/ux-heuristics.md) — Nielsen's 10 heuristics adapted for autonomous agent systems.
- **Screen Specification Example**: [screen-spec.md](examples/screen-spec.md) — Comprehensive specification for the AI Agent Chat view.
- **Agent Workflow UI Example**: [agent-workflow-ui.md](examples/agent-workflow-ui.md) — 10-stage end-to-end interactive lifecycle for multi-app automation.

---

## 2. Mandatory 6-Phase Design Workflow

Whenever Antigravity is asked to create or modify UI/UX for WHISTLECODE, it must strictly execute these 6 phases:

```
+-------------------------------------------------------------------------------------------------------+
|  Phase 1: Understand  ->  Phase 2: Journey  ->  Phase 3: Wireframes  ->  Phase 4: Tokens & Components |
|                                                                                       |               |
|  Phase 6: Verification (Browser & A11y)  <---------------------  Phase 5: Implementation <------------+
+-------------------------------------------------------------------------------------------------------+
```

### Phase 1: Understand the Product
- **Inspect Existing Architecture**: Examine `src/` (React 19 + TypeScript + Vite), `backend/app/` (FastAPI + Pydantic), and existing CSS (`styles.css`, `workspace.css`, `ui-polish.css`).
- **Target Users & Jobs-to-be-Done**: Engineers, operations leads, and automation specialists seeking dependable task execution without security blindspots.
- **Primary Success Metric**: Zero unintended mutations; 100% clarity on what external actions an agent will perform.
- **Constraints**: Sensitive operations require HMAC plan signing; credentials never touch the frontend; never redesign or replace working functionality without an explicit reason.

### Phase 2: Map the User Journey
Map out:
1. **Entry Point**: Where the user initiates the task (Global ribbon, Ask AI chat, Workflow library, Dashboard quick-action).
2. **Main Journey**: The happy path from intent formulation to task verification.
3. **Decision & Gate Points**: Required OAuth permissions, credential setups, and human approval checkpoints.
4. **Edge Cases**: Rate limits, missing parameters, offline agents, expired OAuth tokens, and network timeouts.
5. **UI States**: Plan for 6 states on every view: `Empty`, `Loading`, `Draft/Planning`, `Awaiting Approval`, `Success`, and `Error/Recovery`.

### Phase 3: Wireframes & Information Hierarchy
- Draft a low-fidelity structural breakdown before touching code.
- Define layout structure, primary vs. secondary action placement, and responsive shifts.
- Establish visual priority: High-risk gates and agent status indicators take visual precedence over passive logs.
- Obtain alignment on screen structure before generating CSS or JSX.

### Phase 4: Design System Alignment
- Read and adhere to [design-tokens.json](resources/design-tokens.json).
- Choose components from [component-inventory.md](resources/component-inventory.md).
- Avoid arbitrary CSS values (no one-off `margin-top: 17px`, `background: #394823`). Use design tokens.
- Maintain consistent visual weight across light and dark themes.

### Phase 5: Production Implementation
- Write real, functional React 19 + TypeScript code with semantic HTML.
- Integrate with live backend APIs (`src/api/client.ts`, `src/services/`).
- Implement all state variants (`loading`, `empty`, `partial-success`, `error`, `permission-denied`).
- **Never simulate completed functionality with fake static mocks or mock timeouts.**

### Phase 6: Verification & Polish
- Run the local application and execute real user journeys.
- Verify full keyboard navigability (`Tab`, `Shift+Tab`, `Enter`, `Escape`).
- Check responsive behavior at **375px**, **768px**, **1280px**, and **1440px**.
- Inspect browser console for React warnings or unhandled exceptions.
- Inspect network requests for failed API calls or schema mismatches.
- Classify any lingering issues as **Blocker**, **Major**, **Minor**, or **Polish**.

---

## 3. WHISTLECODE Visual Identity

WHISTLECODE's aesthetic communicates **reliability, control, intelligence, and transparency**.

### Core Visual Principles:
- **Modern AI Developer Tool**: Functional, crisp, precision-engineered.
- **Neutral Foundation**: Slate/zinc background (`#f8fafc` light, `#0b0f19` dark) with high-contrast text (`#0f172a` / `#f8fafc`).
- **Single Primary Accent**: Electric Cobalt Blue (`#2563eb` light, `#3b82f6` dark) for interactive primary actions and active focus rings.
- **Restrained Semantic Accents**: Emerald (`#059669`) for verified success, Amber (`#d97706`) for human approval gates, Rose (`#e11d48`) for errors, and Indigo (`#4f46e5`) for cognitive planning.
- **Subtle Borders & Elevation**: 1px structural borders (`#e2e8f0` / `#2e384d`) paired with soft layered shadows.
- **Information-Dense without Visual Clutter**: Clean monospace chips for IDs and code snippets, tabular layouts for runs, progressive disclosure for deep payloads.

### What to Avoid:
- ❌ Generic SaaS templates with oversized cartoon illustrations.
- ❌ Loud multi-colored neon gradients or glowing backgrounds.
- ❌ Aggressive rounded pill cards on everything.
- ❌ Fake metrics, vanity charts, or simulated progress spinners.
- ❌ Overwhelming sidebars with 20 redundant navigation links.

---

## 4. Mandatory Agent Transparency Design

Users must **always** understand what their AI agent is doing. WHISTLECODE strictly enforces the **10 Transparency Checkpoints** for every agent run:

1. **Task Requested**: Exact original human prompt displayed and preserved.
2. **Intent Understood**: Plain-English synthesis of the agent's interpretation and extracted parameters.
3. **Applications Involved**: Explicit icons and badges for target services (e.g., Trello, Slack, GitHub).
4. **Tools Selected**: Monospace tool calls displayed (e.g., `trello.create_card`).
5. **Information Accessed**: Clear disclosure of read scopes and accessed local/remote files.
6. **Actions Performed**: Visible distinction between read-only actions and mutating write operations.
7. **Approval Required**: Highlighting risk level and cryptographic HMAC plan hash when mutations occur.
8. **Current Execution Status**: Unambiguous state transitions across the 9 canonical execution states:
   - `Draft`
   - `Planning`
   - `Waiting for connection`
   - `Awaiting approval`
   - `Running`
   - `Completed`
   - `Partially completed`
   - `Failed`
   - `Cancelled`
9. **Error Diagnostics**: Contextual explanations with clear recovery paths (retry, re-authenticate, skip, re-record).
10. **Verified Completion**: Proof of completion via postcondition assertions (never report success based on LLM inference alone).

---

## 5. Essential WHISTLECODE Screens

The design system provides layout and state models for WHISTLECODE's core screens:

### A. Automation Dashboard
- Summary of active automations, 24-hour success rate, and failed executions.
- Pending Human Approval queue with quick-review drawers.
- Connected application health status strip.
- "Quick-Run" and "New Automation" primary actions.

### B. AI Agent Chat ("Ask AI")
- Conversational prompt interface with auto-expanding prompt composer.
- Step-by-step reasoning collapsible, plan preview card, and embedded approval gate.
- Split-screen or slide-out Execution Inspector for real-time tool logs and postcondition metrics.
- Detailed in [examples/screen-spec.md](examples/screen-spec.md).

### C. Workflow Builder
- Visual node canvas powered by React Flow (Trigger, Action, Condition, Approval, Gate nodes).
- Directional bezier connectors colored by status.
- Node configuration drawer with live validation and schema previews.
- "Test Run" execution drawer simulating inputs.

### D. Agent Activity Timeline
- Vertical chronology of active and past runs.
- Monospace step durations, sanitized input/output payloads, and decision logs.
- Direct link to immutable audit entries.

### E. Human Approval Center
- Dedicated queue of pending operations requiring human authorization.
- Displays risk level (`Low`, `Medium`, `High`, `Critical`), affected targets, and data diffs.
- Single-click "Approve with HMAC" or "Reject & Abort".

### F. Connected Applications Hub
- Integration catalog with instant search and category filtering.
- Status indicators: `Connected`, `Needs Re-auth`, `Disconnected`, `Rate Limited`.
- OAuth connection and token permission scope manager.

### G. Error and Exception Center
- Filterable view of failed runs categorized by root cause (auth, network, assertion failure, missing target).
- Contextual actions: `Retry Step`, `Re-record Action`, `Update Mapping`, `Inspect Trace`.

### H. Settings & Governance
- AI inference provider configuration (Anthropic Claude, OpenAI, local Ollama).
- Secrets vault and environment variables (fully masked).
- Role-Based Access Control (RBAC) and HMAC signing keys.

---

## 6. Technology Stack & Implementation Standards

WhistleCode uses a modern, lightweight frontend stack:
- **Framework**: React 19 + TypeScript + Vite.
- **Styling**: Tailwind CSS utility classes and semantic CSS custom variables mapped to `design-tokens.json`.
- **Primitives**: Radix UI / accessible unstyled primitives for Dialogs, Dropdowns, Tooltips, and Popovers.
- **Icons**: Lucide React icons (`w-4 h-4` or `w-5 h-5`), strictly wrapped with `aria-hidden="true"`.
- **Workflows**: React Flow for node-based canvas visualization.
- **Verification**: Playwright for end-to-end browser journeys and accessibility tests.

---

## 7. Browser & Responsive Verification Procedure

Every UI task must be verified according to this protocol:

1. **Start the Application**: Confirm Vite dev server is running without compilation errors (`npm run dev` or `npm run build`).
2. **Execute Full User Journey**: Step through the entire interaction from initial click to postcondition verification.
3. **Keyboard Test**:
   - Tab through the view: ensure every button, link, and input receives a visible focus ring.
   - Test modal closing via `Escape` and verify focus restores to the opening trigger.
4. **Viewport Breakpoint Audit**:
   - `375px`: Mobile view (menus collapse into drawer/hamburger, cards stack vertically, buttons minimum 44px height).
   - `768px`: Tablet view (two-column layouts reflow cleanly).
   - `1280px`: Standard desktop view (full split-pane with chat and inspector visible).
   - `1440px`: Widescreen view (margins balanced, text line-length capped at 75 characters for legibility).
5. **Console & Network Inspection**:
   - Zero console errors or unhandled promise rejections.
   - Network tab shows appropriate loading indicators while requests are pending.
6. **Defect Classification**:
   - **Blocker**: Crash, stuck state, inaccessible approval button, or lost data.
   - **Major**: Broken responsive layout, overlapping text, or missing error feedback.
   - **Minor**: Slight spacing misalignment, icon mismatch, or missing tooltip.
   - **Polish**: Micro-interaction transition easing, optical alignment of badges.

---

## 8. Skill Usage Rules for Antigravity

When activated by a user request to build, refactor, or review WHISTLECODE UI:
1. **Never guess styling or invent arbitrary values**: Always map styles to `design-tokens.json`.
2. **Never break existing modules**: Respect `approval` (HMAC signing), `audit`, `policy`, and `verifier` contracts.
3. **Always document state coverage**: In every screen specification or code implementation, ensure `loading`, `empty`, `error`, `approval`, and `success` states are completely implemented.
4. **Surface sidecars and interactive tools**: When appropriate, pair UI delivery with testing scripts or verification logs.
