import React, { useState } from "react";
import { WhistleLogo } from "../brand/WhistleLogo";

export const HeroProductPreview: React.FC = () => {
  const [approvalState, setApprovalState] = useState<"pending" | "approved" | "rejected">("pending");

  return (
    <div className="wc-product-preview-wrap" aria-label="Interactive Product Preview">
      <div className="wc-preview-window-bar">
        <div className="wc-window-dots" aria-hidden="true">
          <span className="wc-window-dot" />
          <span className="wc-window-dot" />
          <span className="wc-window-dot" />
        </div>
        <div className="wc-window-title">
          <span>whistlecode.app</span>
          <span>/</span>
          <span>ask-ai</span>
          <span className="wc-window-badge">SIMULATED PREVIEW</span>
        </div>
        <div style={{ fontSize: "0.6875rem", color: "#66726A", fontFamily: "var(--wc-font-mono)" }}>
          HMAC-SHA256: VALID
        </div>
      </div>

      <div className="wc-preview-body">
        {/* Left: Conversational Execution Feed */}
        <div className="wc-chat-pane">
          <div className="wc-chat-bubble wc-chat-user">
            <div style={{ fontSize: "0.6875rem", color: "#929C95", marginBottom: "4px" }}>YOU</div>
            Collect the latest project updates, summarize them and send a report to my team.
          </div>

          <div className="wc-chat-bubble wc-chat-agent">
            <div className="wc-agent-meta" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <WhistleLogo size={16} variant="color" />
              <span style={{ color: "var(--wc-lime)", fontWeight: 700 }}>WHISTLECODE AGENT</span>
              <span>•</span>
              <span>Claude 3.5 Sonnet</span>
              <span>•</span>
              <span style={{ color: "var(--wc-success)" }}>Connected to GitHub & Slack</span>
            </div>

            <p style={{ fontSize: "0.875rem", color: "#F4F6F2", margin: 0 }}>
              I analyzed your request and compiled an execution plan. I will read recent issues from GitHub, synthesize an executive summary, and draft a notification for the <strong>#eng-team</strong> channel.
            </p>

            <div className="wc-agent-plan-box">
              <div style={{ fontWeight: 600, color: "#C5F467", marginBottom: "6px", fontSize: "0.75rem" }}>
                SYNTHESIZED EXECUTION PLAN:
              </div>
              <div className="wc-plan-step is-done">
                <span>✓</span>
                <span>1. Retrieve latest closed issues from GitHub repository</span>
              </div>
              <div className="wc-plan-step is-done">
                <span>✓</span>
                <span>2. Extract key milestones and summarize team progress</span>
              </div>
              <div className="wc-plan-step is-done">
                <span>✓</span>
                <span>3. Generate formatted weekly release digest</span>
              </div>
              <div className="wc-plan-step is-gate">
                <span>⚠️</span>
                <span>4. Broadcast message to Slack channel #eng-team (Approval required)</span>
              </div>
            </div>

            {/* In-Preview Interactive Approval Gate */}
            {approvalState === "pending" && (
              <div className="wc-approval-gate-box" role="region" aria-label="Human Approval Required">
                <div className="wc-approval-gate-header">
                  <span>HUMAN APPROVAL REQUIRED (GATE #1)</span>
                  <span style={{ fontFamily: "var(--wc-font-mono)", fontSize: "0.6875rem" }}>HIGH RISK MUTATION</span>
                </div>
                <div style={{ fontSize: "0.8125rem", color: "#E2E8F0" }}>
                  The agent wants to broadcast the generated digest to <strong>42 members</strong> in <strong>#eng-team</strong>.
                </div>
                <div className="wc-approval-buttons">
                  <button
                    type="button"
                    className="wc-btn wc-btn-primary"
                    style={{ padding: "6px 14px", fontSize: "0.8125rem" }}
                    onClick={() => setApprovalState("approved")}
                  >
                    Approve Broadcast
                  </button>
                  <button
                    type="button"
                    className="wc-btn wc-btn-secondary"
                    style={{ padding: "6px 14px", fontSize: "0.8125rem" }}
                    onClick={() => setApprovalState("rejected")}
                  >
                    Reject & Edit
                  </button>
                </div>
              </div>
            )}

            {approvalState === "approved" && (
              <div style={{ marginTop: "12px", padding: "10px 14px", backgroundColor: "rgba(74, 222, 128, 0.12)", border: "1px solid #4ADE80", borderRadius: "8px", fontSize: "0.8125rem", color: "#4ADE80" }}>
                ✓ <strong>Approved by operator:</strong> Broadcast sent to #eng-team. Postcondition verified.
              </div>
            )}

            {approvalState === "rejected" && (
              <div style={{ marginTop: "12px", padding: "10px 14px", backgroundColor: "rgba(248, 113, 113, 0.12)", border: "1px solid #F87171", borderRadius: "8px", fontSize: "0.8125rem", color: "#F87171" }}>
                🛑 <strong>Broadcast cancelled by operator.</strong> Saved as private draft artifact.
              </div>
            )}
          </div>
        </div>

        {/* Right: Deterministic Timeline & Tool Execution Inspector */}
        <div className="wc-timeline-pane">
          <div className="wc-timeline-header">
            <span>Execution Timeline</span>
            <span style={{ color: approvalState === "approved" ? "var(--wc-success)" : "var(--wc-lime)" }}>
              {approvalState === "approved" ? "COMPLETED" : "STEP 4/4 PAUSED"}
            </span>
          </div>

          <div className="wc-timeline-list">
            <div className="wc-timeline-item">
              <span className="wc-timeline-badge wc-badge-success">DONE</span>
              <div>
                <div style={{ fontWeight: 600, color: "#F4F6F2" }}>github.list_issues</div>
                <div style={{ fontSize: "0.75rem", color: "#929C95" }}>28 issues retrieved • 240ms</div>
              </div>
            </div>

            <div className="wc-timeline-item">
              <span className="wc-timeline-badge wc-badge-success">DONE</span>
              <div>
                <div style={{ fontWeight: 600, color: "#F4F6F2" }}>agent.summarize_progress</div>
                <div style={{ fontSize: "0.75rem", color: "#929C95" }}>Structured digest generated • 410ms</div>
              </div>
            </div>

            <div className="wc-timeline-item">
              <span className="wc-timeline-badge wc-badge-success">DONE</span>
              <div>
                <div style={{ fontWeight: 600, color: "#F4F6F2" }}>report.render_markdown</div>
                <div style={{ fontSize: "0.75rem", color: "#929C95" }}>Preview artifact ready • 110ms</div>
              </div>
            </div>

            <div className="wc-timeline-item" style={{ borderColor: approvalState === "approved" ? "var(--wc-success)" : "var(--wc-warning)" }}>
              <span className={`wc-timeline-badge ${approvalState === "approved" ? "wc-badge-success" : "wc-badge-warning"}`}>
                {approvalState === "approved" ? "DONE" : "AWAITING"}
              </span>
              <div>
                <div style={{ fontWeight: 600, color: "#F4F6F2" }}>slack.post_message</div>
                <div style={{ fontSize: "0.75rem", color: "#929C95" }}>
                  {approvalState === "approved" ? "Message delivered (ts: 1718902) • Verified" : "Paused at HMAC human approval gate"}
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: "auto", padding: "12px", backgroundColor: "var(--wc-bg)", borderRadius: "8px", border: "1px solid var(--wc-border-subtle)", fontSize: "0.75rem", color: "#929C95" }}>
            <div style={{ color: "#F4F6F2", fontWeight: 600, marginBottom: "4px" }}>Verification Status</div>
            <div>Postconditions: <strong>{approvalState === "approved" ? "4/4 Passed" : "3/3 Verified, 1 Pending"}</strong></div>
            <div>Secrets Masked: <strong>100% Redacted</strong></div>
          </div>
        </div>
      </div>

      <div className="wc-preview-notice">
        <span>✳ Illustrative interactive preview of the actual WHISTLECODE application experience.</span>
        <span style={{ color: "var(--wc-lime)" }}>Interactive: Click Approve / Reject above</span>
      </div>
    </div>
  );
};
