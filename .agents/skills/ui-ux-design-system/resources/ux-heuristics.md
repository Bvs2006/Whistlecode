# WHISTLECODE UX Heuristics for AI Agentic Automation

This guide interprets Jakob Nielsen's 10 Usability Heuristics specifically for the WHISTLECODE autonomous AI agentic platform.
AI agents introduce asynchronous execution, non-deterministic reasoning, multi-system integration, and potential side-effects.
Every screen, modal, and flow must satisfy these heuristics.

---

## 1. Visibility of System Status
*The system should always keep users informed about what is going on, through appropriate feedback within a reasonable time.*

### In WHISTLECODE:
- **Never leave the user in the dark**: When the user issues an instruction in chat or triggers an automation, immediately acknowledge the request with visual feedback within **200ms**.
- **Transparent Agent States**: Always show the exact cognitive and operational state:
  - `Draft` -> `Planning` -> `Waiting for connection` -> `Awaiting approval` -> `Running (Step 2/4)` -> `Completed` / `Failed`.
- **Granular Progress**: In the Execution Timeline, show which tool is currently running (e.g., `trello.create_card`), how many milliseconds have elapsed, and which postcondition assertions are being evaluated.
- **Never Fake Completion**: A task is never marked "Success" until the backend state machine confirms postconditions.

---

## 2. Match Between System and the Real World
*The system should speak the users' language, with words, phrases, and concepts familiar to the user, rather than system-oriented terms.*

### In WHISTLECODE:
- **Human-Centric Plan Summaries**: Instead of raw LLM function signatures (`execute_step_v2({"action": "http_post", "target_url": "..."})`), present human-readable plans: *"Create card 'Fix Login Bug' on Trello Board 'Sprint 24'"*.
- **Clear Real-World Metaphors**: Use established automation concepts—"Triggers", "Actions", "Gates", "Workflows", and "Recordings".
- **Real-Time Integration Terminology**: Use the actual external service branding and terminology (e.g., "Trello Board", "Slack Channel", "Salesforce Lead") instead of generic "Resource A".

---

## 3. User Control and Freedom
*Users often choose system functions by mistake and need a clearly marked "emergency exit" to leave the unwanted state without having to go through an extended dialogue.*

### In WHISTLECODE:
- **Emergency Stop / Cancel Button**: Every running agent task must feature an accessible, always-visible **Stop Execution** or **Cancel** button.
- **Approval Gate Reject & Modify**: When an Approval Card is presented, the user must have options to **Approve**, **Reject**, or **Edit Parameters** before execution starts.
- **Undo & Revert Capabilities**: Where external tools support rollback (or where records can be archived/deleted), provide an immediate "Undo" or "Rollback" trigger in the execution result view.
- **Non-Destructive Exploration**: Workflow canvas edits must support `Ctrl+Z` (Undo) and `Ctrl+Y` (Redo).

---

## 4. Consistency and Standards
*Users should not have to wonder whether different words, situations, or actions mean the same thing.*

### In WHISTLECODE:
- **Consistent Execution Vocabulary**: Use identical state terms across the Dashboard, Agent Chat, Run Monitor, and Audit Log (`Planning`, `Awaiting approval`, `Running`, `Completed`, `Failed`).
- **Standardized Componentry**: Use the central tokens from `design-tokens.json` and components from `component-inventory.md`. Do not invent one-off button designs or status badges.
- **Keyboard Shortcuts**: Standardize on system conventions (`Cmd/Ctrl + Enter` to send prompt, `Esc` to close overlays/drawers, `Space` to toggle switches).

---

## 5. Error Prevention
*Even better than good error messages is a careful design which prevents a problem from occurring in the first place.*

### In WHISTLECODE:
- **HMAC Signed Approval Gates**: For high-risk or irreversible operations (database drops, mass email sends, payment triggers), require deliberate human approval. Never execute silently.
- **Connection Health Checks Prior to Execution**: Before starting a 10-step automation, verify that required application connections (OAuth tokens, API keys) are valid and have sufficient scopes. Prompt for re-authentication up front.
- **Destructive Action Confirmations**: Deleting an automation or revoking an integration requires a modal confirmation with typed confirmation or distinct red destructive styling.
- **Validation Before Submission**: On the workflow canvas, validate node connections and missing required fields in real time with visual badge warnings before allowing the user to "Publish".

---

## 6. Recognition Rather than Recall
*Minimize the user's memory load by making elements, actions, and options visible.*

### In WHISTLECODE:
- **Agent Context Previews**: When asking the agent to modify a workflow or replay a task, show the referenced workflow summary, last run time, and parameters directly in the chat panel.
- **Autocomplete & Tool Suggestions**: As the user types in the chat input, suggest connected tools (`@slack`, `@trello`, `@github`) and recent workflow templates.
- **Input Pre-Population**: In parameter configuration drawers, pre-populate default values, previous inputs, and dropdown lists of available resources (e.g., fetching actual board names from Trello API rather than asking the user to remember a Board ID).

---

## 7. Flexibility and Efficiency of Use
*Accelerators—unseen by the novice user—may often speed up the interaction for the expert user such that the system can cater to both inexperienced and experienced users.*

### In WHISTLECODE:
- **Dual Interaction Modes**:
  - *Novice / Quick*: Conversational natural-language interface ("Ask AI") to generate workflows and run tasks automatically.
  - *Power User*: Visual Drag-and-Drop Workflow Builder and Raw JSON / Parameter Inspector for surgical adjustments.
- **Quick-Create Shortcuts**: Global shortcut (`Cmd/Ctrl + K`) to launch command palette for instantaneous agent task dispatch.
- **Template Cloning**: Allow users to duplicate existing successful automations with one click to modify for a new team or client.

---

## 8. Aesthetic and Minimalist Design
*Dialogues should not contain information which is irrelevant or rarely needed.*

### In WHISTLECODE:
- **Focus on the Active Goal**: Avoid visual noise, unnecessary decorative illustrations, neon gradients, and fake statistics.
- **Information Density with Progressive Disclosure**: Display the essential summary on the primary surface (e.g., Step Status, Time, Outcome). Keep raw JSON payloads, request/response headers, and low-level stack traces behind expandable sections or inspection drawers.
- **Subtle, Disciplined Visual Palette**: A calm neutral slate background (`#f8fafc` / `#0b0f19`) paired with a single vibrant primary accent (`#2563eb`) to direct user attention to active agent interactions and critical decision gates.

---

## 9. Help Users Recognize, Diagnose, and Recover from Errors
*Error messages should be expressed in plain language (no codes), precisely indicate the problem, and constructively suggest a solution.*

### In WHISTLECODE:
- **Plain English Explanations**: Instead of `OAuthException: 401 Unauthorized - invalid_grant`, display: *"Your Slack connection has expired. Please re-authenticate to allow WhistleCode to post the update."* with a direct **Reconnect Slack** button.
- **Postcondition Failure Diagnostics**: When a step verification fails, clearly highlight:
  - *Expected*: Trello card titled "Fix Login Bug" in list "To Do".
  - *Actual*: Card not found; list "To Do" was renamed to "Backlog".
  - *Remedy*: Direct options: **Update Step Mapping** or **Re-record Action**.
- **Safe Recovery Paths**: Provide immediate actions: **Retry Step**, **Edit Input & Retry**, or **Skip Optional Step**.

---

## 10. Help and Documentation
*Even though it is better if the system can be used without documentation, it may be necessary to provide help and documentation.*

### In WHISTLECODE:
- **In-Context Guidance**: When a user creates their first automation or encounters an approval gate, display brief inline helper callouts explaining why human verification is required.
- **Example Prompts & Quick-Starts**: In the empty state of the AI Agent Chat, provide clickable starter prompts tailored to connected integrations (e.g., *"Summarize unread Slack threads and create Jira tasks"*).
- **Tool Parameter Tooltips**: Every external tool parameter on the configuration drawer includes an informational tooltip clarifying expected syntax and examples.
