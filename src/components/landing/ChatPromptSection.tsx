import React, { useState } from "react";

interface ChatPromptSectionProps {
  onLaunch?: (prompt?: string) => void;
}

export const ChatPromptSection: React.FC<ChatPromptSectionProps> = ({ onLaunch }) => {
  const [activeTab, setActiveTab] = useState<"chat" | "preview" | "code">("chat");
  const [userPrompt, setUserPrompt] = useState("");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (onLaunch) {
      onLaunch(userPrompt || "Summarize open support tickets in Zendesk, check Jira for duplicates, and draft customer replies in Slack.");
    }
  };

  return (
    <section className="wc-chat-section" id="ask-ai" aria-labelledby="chat-heading">
      <div className="wc-container">
        <div className="wc-chat-section-header">
          <div className="wc-tag-eyebrow">SAY IT IN YOUR OWN WORDS</div>
          <h2 id="chat-heading" className="wc-chat-title">
            Ask AI to turn intent into execution.
          </h2>
          <p className="wc-chat-subtitle">
            Describe tasks in plain English. WhistleCode understands your enterprise context, routes steps to verified connectors, and builds human-in-the-loop workflows in seconds.
          </p>
        </div>

        {/* Studio Card Container */}
        <div className="wc-chat-studio-card">
          {/* Top Bar with Tabs and Status */}
          <div className="wc-studio-top-bar">
            <div className="wc-studio-brand">
              <span className="wc-studio-icon">◇</span>
              <span>WhistleCode Studio</span>
              <span className="wc-studio-version">v2.4.0</span>
            </div>

            <div className="wc-studio-tabs">
              <button
                type="button"
                className={`wc-studio-tab ${activeTab === "chat" ? "is-active" : ""}`}
                onClick={() => setActiveTab("chat")}
              >
                Conversation & Reasoning
              </button>
              <button
                type="button"
                className={`wc-studio-tab ${activeTab === "preview" ? "is-active" : ""}`}
                onClick={() => setActiveTab("preview")}
              >
                Generated Flow
              </button>
              <button
                type="button"
                className={`wc-studio-tab ${activeTab === "code" ? "is-active" : ""}`}
                onClick={() => setActiveTab("code")}
              >
                Executable Code
              </button>
            </div>

            <div className="wc-studio-status">
              <span className="wc-status-dot is-green" />
              <span>Agent Connected</span>
            </div>
          </div>

          {/* Studio Body with Sidebar & Chat Area */}
          <div className="wc-studio-body">
            {/* Left Micro Sidebar */}
            <div className="wc-studio-sidebar">
              <div className="wc-sidebar-heading">RECENT AUTOMATIONS</div>
              <div className="wc-sidebar-item is-active">
                <span className="wc-item-icon">⌘</span>
                <span>Zendesk + Slack Triage</span>
              </div>
              <div className="wc-sidebar-item">
                <span className="wc-item-icon">▤</span>
                <span>Invoice PDF OCR & Reconciliation</span>
              </div>
              <div className="wc-sidebar-item">
                <span className="wc-item-icon">✉</span>
                <span>Daily Linear Standup Summary</span>
              </div>
              <div className="wc-sidebar-item">
                <span className="wc-item-icon">◈</span>
                <span>GitHub Release Drafter</span>
              </div>
            </div>

            {/* Main Chat Workspace */}
            <div className="wc-studio-chat-workspace">
              {/* User Message */}
              <div className="wc-chat-row wc-chat-row-user">
                <div className="wc-chat-avatar wc-avatar-user">YOU</div>
                <div className="wc-chat-bubble-user">
                  Summarize open support tickets in Zendesk, check Jira for duplicates, and draft customer replies in Slack for review.
                </div>
              </div>

              {/* Action Tokens / Intent Recognition Bar */}
              <div className="wc-action-tokens-bar">
                <span className="wc-action-token is-blue">
                  <span className="wc-token-dot" style={{ backgroundColor: "#3B82F6" }} />
                  Zendesk API (14 tickets)
                </span>
                <span className="wc-action-token is-purple">
                  <span className="wc-token-dot" style={{ backgroundColor: "#8B5CF6" }} />
                  Jira Backlog Search
                </span>
                <span className="wc-action-token is-pink">
                  <span className="wc-token-dot" style={{ backgroundColor: "#EC4899" }} />
                  Slack Channel Drafts
                </span>
                <span className="wc-action-token is-amber">
                  <span className="wc-token-dot" style={{ backgroundColor: "#F59E0B" }} />
                  Human Approval Required
                </span>
              </div>

              {/* Agent Breakdown Card */}
              <div className="wc-chat-row wc-chat-row-agent">
                <div className="wc-chat-avatar wc-avatar-agent">✦</div>
                <div className="wc-chat-bubble-agent">
                  <div className="wc-agent-intro">
                    I compiled a 4-step deterministic workflow matching your request. Here is the generated execution logic:
                  </div>

                  <div className="wc-agent-step-list">
                    <div className="wc-step-item">
                      <div className="wc-step-num">01</div>
                      <div className="wc-step-details">
                        <div className="wc-step-name">Query Zendesk REST API</div>
                        <div className="wc-step-desc">Filter tickets where status = 'open' and priority in ['high', 'urgent'].</div>
                      </div>
                      <span className="wc-step-badge">GET /api/v2/tickets</span>
                    </div>

                    <div className="wc-step-item">
                      <div className="wc-step-num">02</div>
                      <div className="wc-step-details">
                        <div className="wc-step-name">Semantic Deduplication in Jira</div>
                        <div className="wc-step-desc">Vector search bug tracker issues to check if known bug reports exist.</div>
                      </div>
                      <span className="wc-step-badge">EMBEDDINGS MATCH</span>
                    </div>

                    <div className="wc-step-item">
                      <div className="wc-step-num">03</div>
                      <div className="wc-step-details">
                        <div className="wc-step-name">Draft Customer Responses</div>
                        <div className="wc-step-desc">Synthesize empathetic updates referencing the matching bug ticket status.</div>
                      </div>
                      <span className="wc-step-badge">SYNTHESIS</span>
                    </div>

                    <div className="wc-step-item is-approval-gate">
                      <div className="wc-step-num is-warning">04</div>
                      <div className="wc-step-details">
                        <div className="wc-step-name">Human Approval Checkpoint</div>
                        <div className="wc-step-desc">Presents draft responses in Slack #support-approvals for operator sign-off before sending.</div>
                      </div>
                      <span className="wc-step-badge is-gate">GATE: HUMAN SIGN-OFF</span>
                    </div>
                  </div>

                  <div className="wc-agent-footer-actions">
                    <button
                      type="button"
                      className="wc-btn-studio-run"
                      onClick={() => onLaunch && onLaunch("Summarize open support tickets in Zendesk")}
                    >
                      ▶ Open in Workflow Builder
                    </button>
                    <span className="wc-confidence-tag">Deterministic plan verified (100% confidence)</span>
                  </div>
                </div>
              </div>

              {/* Bottom Interactive Prompt Composer */}
              <form className="wc-studio-composer" onSubmit={handleSend}>
                <input
                  type="text"
                  className="wc-composer-input"
                  placeholder="Ask WhistleCode to automate any workflow..."
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                />
                <button type="submit" className="wc-composer-send-btn" aria-label="Submit prompt">
                  <span>Send</span>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                    <path d="M2 8l12-6-4 12-3-4-5-2z" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
