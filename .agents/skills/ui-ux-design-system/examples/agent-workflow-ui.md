# End-to-End Agent Workflow UI Walkthrough

This document details the complete step-by-step UI/UX lifecycle for an autonomous multi-step automation in WHISTLECODE.

### Scenario
- **User Prompt**: *"Create a Trello task and send a message to my team."*
- **Integrations Involved**: Trello API, Slack API.
- **Safety Profile**: High risk (external data creation and public channel broadcast). Requires Human-in-the-Loop HMAC Approval.

---

## 10-Stage Lifecycle UI Breakdown

```mermaid
flowchart TD
  S1[1. User Submits Request] --> S2[2. Agent Interprets Request]
  S2 --> S3[3. Identifies Integrations]
  S3 --> S4[4. Connection Status Checked]
  S4 --> S5[5. Execution Plan Generated]
  S5 --> S6[6. User Reviews Plan]
  S6 --> S7[7. Approval Requested - HMAC Gate]
  S7 --> S8[8. Deterministic Execution]
  S8 --> S9[9. Results Postcondition Verification]
  S9 --> S10[10. Final Outcome & Artifacts]
```

---

### Stage 1: User Submits Request
- **User Action**: Types into the prompt composer: *"Create a Trello task and send a message to my team."* and presses `Cmd + Enter` or clicks the Send button.
- **UI Feedback**:
  - The message immediately mounts into the chat list aligned to the right.
  - The composer clears, sets focus back to the textarea, and disables the send button while awaiting the agent's initial response.
  - Top header status badge transitions from `Draft` to `Planning`.

---

### Stage 2: Agent Interprets Request
- **System Action**: WhistleCode LLM planner parses user intent, extracts required entities, and determines tool requirements.
- **UI Presentation**:
  - An agent message bubble appears on the left with an active pulsing indicator.
  - **Reasoning Collapsible (Expanded by default)**:
    ```
    Thinking:
    • Goal: Create a task in Trello and notify team in Slack.
    • Missing parameters detected: Trello board name, card title, Slack channel.
    • Querying local workspace context for default boards and channels...
    • Found default board: "Product Engineering", channel: "#team-announcements".
    ```
  - Duration counter shows `Reasoning (0.8s)`.

---

### Stage 3: Identifies Integrations
- **System Action**: Agent matches the action targets to connected tools: `trello` and `slack`.
- **UI Presentation**:
  - Below the reasoning block, two integration pill tags appear:
    - `[Trello Icon] Trello (Workspace: Product Eng)`
    - `[Slack Icon] Slack (Workspace: WhistleCode HQ)`

---

### Stage 4: Connection Status Checked
- **System Action**: Backend calls `integrationService.verifyHealth()` to check token validity and authorized OAuth scopes.
- **UI State**:
  - Small green checkmark appears on both integration pills:
    - `✓ Trello: Connected (Scope: read, write)`
    - `✓ Slack: Connected (Scope: chat:write)`
  - *Failure Branch (if disconnected)*:
    - If Slack token was expired, the pill turns amber with `! Re-authentication Required` and an inline button `[Connect Slack]` appears right in the chat flow before continuing.

---

### Stage 5: Agent Generates Execution Plan
- **System Action**: Deterministic planner compiles the exact action steps into a structured Pydantic schema with pre- and postconditions.
- **UI Presentation**:
  - Agent message renders the **Plan Preview Card**:
    ```
    Proposed Plan (2 Steps):
    1. trello.create_card
       - Board: "Product Engineering"
       - List: "To Do"
       - Title: "Review Weekly Automation Metrics"
       - Due: Tomorrow, 5:00 PM
    2. slack.send_message
       - Channel: "#team-announcements"
       - Text: "📢 New task created on Trello: 'Review Weekly Automation Metrics'"
    ```
  - Status Indicator transitions to `Awaiting Approval`.

---

### Stage 6: User Reviews Plan
- **User Experience**:
  - User can inspect parameters.
  - An inline `Edit Parameters` toggle allows modifying the card title or Slack channel without typing a new prompt.
  - Clear visual demarcation between read-only data access and state-modifying external mutations.

---

### Stage 7: Approval Requested (HMAC Gate)
- **UI Presentation**:
  - An `ApprovalCard` mounts with high-contrast amber styling:
    ```
    ⚠️ HIGH RISK OPERATION DETECTED
    This action creates an external Trello card and posts a message visible to 48 team members.
    Plan Hash: hmac-sha256:9a3f2b... [Verified]
    
    [ Approve & Execute ]      [ Reject Plan ]      [ Modify Parameters ]
    ```
  - Keyboard shortcut `Enter` defaults to `Approve & Execute` with a 2-second hold-to-confirm prevention timer or single click with visible confirmation.
  - Screen reader announces: `"Approval required: Plan has 2 external write actions."`

---

### Stage 8: Agent Deterministic Execution
- **User Action**: Clicks `[ Approve & Execute ]`.
- **UI Presentation**:
  - Approval card locks into an approved state (`✓ Approved at 10:45:02 AM`).
  - Right-hand **Execution Timeline Panel** slides open:
    - **Step 1: trello.create_card**
      - State: `Running` (Blue spinning ring, elapsed timer `420ms`).
      - Monospace log snippet: `POST /1/cards -> 200 OK`.
      - State: `Completed` (Green checkmark, duration `580ms`).
    - **Step 2: slack.send_message**
      - State: `Running` (Spinner, elapsed timer `180ms`).
      - State: `Completed` (Green checkmark, duration `290ms`).
  - Persistent red `[ Stop Execution ]` button remains clickable in the top navigation ribbon.

---

### Stage 9: Results Postcondition Verification
- **System Action**: Deterministic verifier checks postconditions:
  1. `trello.card_exists(id="card_84712")` -> `PASS`.
  2. `slack.message_delivered(ts="1710928301.002")` -> `PASS`.
- **UI Presentation**:
  - Verification banner in execution panel displays:
    `✓ 2/2 Postconditions Verified deterministically.`
  - No false positives: If Slack had dropped the connection, the step would display `FAILED` in red and trigger the recovery flow below.

---

### Stage 10: Chat Displays Final Outcome & Artifacts
- **UI Presentation**:
  - Agent appends the final success response in the conversational stream:
    ```markdown
    ### ✅ Automation Completed Successfully
    
    All steps were executed and verified:
    
    1. **Trello Task Created**:
       - Card: [Review Weekly Automation Metrics](https://trello.com/c/84712)
       - List: To Do
    2. **Team Notification Sent**:
       - Channel: [#team-announcements](https://slack.com/archives/C01234)
       - Message: "📢 New task created on Trello: 'Review Weekly Automation Metrics'"
    ```
  - **Action Toolbar**:
    - `[ Save as Reusable Workflow ]`: Opens modal to save this sequence for 1-click execution or recurring schedules.
    - `[ View Audit Trail ]`: Jumps to the immutable audit log entry with HMAC signatures and execution timestamps.
    - `[ Copy Summary ]`: Copies clean markdown summary to clipboard.
  - Status Indicator transitions to `Completed` (Solid Emerald badge).

---

## Failure & Recovery Walkthrough

What happens if Step 2 fails? (e.g., Slack rate-limiting or archived channel).

1. **Deterministic Catch**:
   - Step 2 in the timeline turns red (`FAILED`).
   - The agent NEVER renders a success message.
2. **Contextual Recovery Card**:
   ```
   ❌ Execution Interrupted at Step 2 (slack.send_message)
   Reason: Slack API Error (channel_is_archived)
   Trello Card was already created (ID: card_84712).
   
   Available Recovery Options:
   1. [ Select Different Channel & Retry ]
   2. [ Rollback: Delete Created Trello Card ]
   3. [ Ignore and Mark Complete ]
   ```
3. **Resilience**: The user selects `#general`, clicks `Retry`, and the state machine resumes execution at Step 2 without duplicating Step 1.
