import React, { useState } from "react";

export const TransparencySection: React.FC = () => {
  const [decision, setDecision] = useState<"none" | "reviewed" | "approved" | "rejected">("none");

  return (
    <section className="wc-transparency" id="transparency" aria-labelledby="transparency-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            HUMAN-IN-THE-LOOP CONTROL
          </div>
          <h2 id="transparency-heading" className="wc-section-title">
            Automation You Can Actually Understand and Control.
          </h2>
          <p className="wc-section-subtitle">
            Uncontrolled AI is dangerous. WhistleCode enforces cryptographic checkpoints, permission scopes, and granular step traces so you never second-guess what the agent is doing.
          </p>
        </div>

        <div className="wc-transparency-box">
          <div className="wc-transparency-header">
            <div>
              <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--wc-lime)", fontWeight: 700, letterSpacing: "0.05em" }}>
                LIVE RUN MONITOR
              </span>
              <h3 style={{ fontSize: "1.125rem", color: "#F4F6F2", fontWeight: 700, margin: "2px 0 0 0" }}>
                Task: Monthly Client Billing Audit &amp; Dispatch
              </h3>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className="wc-timeline-badge wc-badge-warning">AWAITING APPROVAL</span>
              <span style={{ fontSize: "0.75rem", color: "#929C95", fontFamily: "var(--wc-font-mono)" }}>
                ID: run_94a7f2
              </span>
            </div>
          </div>

          <div className="wc-transparency-body">
            {/* Left: Step Trace & Audit Logs */}
            <div>
              <h4 style={{ fontSize: "0.875rem", textTransform: "uppercase", color: "#929C95", marginBottom: "14px", letterSpacing: "0.05em" }}>
                Execution Trace (Deterministic)
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ padding: "10px", background: "var(--wc-bg)", border: "1px solid var(--wc-border-subtle)", borderRadius: "6px", fontSize: "0.8125rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "var(--wc-success)", fontWeight: 600 }}>
                    <span>✓ Step 1: stripe.export_invoices</span>
                    <span>220ms</span>
                  </div>
                  <div style={{ color: "#929C95", fontSize: "0.75rem", marginTop: "2px" }}>
                    Status: 200 OK • Read 25 unpaid invoice items from customer records.
                  </div>
                </div>

                <div style={{ padding: "10px", background: "var(--wc-bg)", border: "1px solid var(--wc-border-subtle)", borderRadius: "6px", fontSize: "0.8125rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "var(--wc-success)", fontWeight: 600 }}>
                    <span>✓ Step 2: email.render_reminders</span>
                    <span>180ms</span>
                  </div>
                  <div style={{ color: "#929C95", fontSize: "0.75rem", marginTop: "2px" }}>
                    Prepared HTML templates with localized account currency &amp; invoice links.
                  </div>
                </div>

                <div style={{ padding: "12px", background: "#221E14", border: "1px solid #5C481A", borderRadius: "6px", fontSize: "0.8125rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "var(--wc-warning)", fontWeight: 600 }}>
                    <span>⚠️ Step 3: email.send_bulk_reminders</span>
                    <span>PAUSED</span>
                  </div>
                  <div style={{ color: "#E2E8F0", fontSize: "0.8125rem", marginTop: "4px" }}>
                    Action targets <strong>25 external recipients</strong>. Execution stopped pending human authorization.
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Sensitive Action Human Gate */}
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ background: "var(--wc-bg)", border: "1px solid var(--wc-border)", borderRadius: "12px", padding: "24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--wc-warning)", fontWeight: 700, fontSize: "0.875rem", marginBottom: "8px" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                  CRITICAL SENSITIVE ACTION
                </div>

                <h4 style={{ fontSize: "1.1875rem", fontWeight: 700, color: "#F4F6F2", marginBottom: "8px" }}>
                  Send this report to 25 customers?
                </h4>
                <p style={{ fontSize: "0.875rem", color: "#929C95", lineHeight: 1.5, marginBottom: "20px" }}>
                  The agent has verified all 25 PDF invoices and generated individual payment links. Confirming will transmit emails through your connected Gmail account.
                </p>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="wc-btn wc-btn-secondary"
                    style={{ fontSize: "0.8125rem" }}
                    onClick={() => setDecision("reviewed")}
                  >
                    Review Details
                  </button>
                  <button
                    type="button"
                    className="wc-btn wc-btn-primary"
                    style={{ fontSize: "0.8125rem" }}
                    onClick={() => setDecision("approved")}
                  >
                    Approve &amp; Send
                  </button>
                  <button
                    type="button"
                    className="wc-btn wc-btn-ghost"
                    style={{ fontSize: "0.8125rem", color: "#F87171" }}
                    onClick={() => setDecision("rejected")}
                  >
                    Reject
                  </button>
                </div>

                {decision === "reviewed" && (
                  <div style={{ marginTop: "16px", padding: "10px", background: "var(--wc-surface-elevated)", borderRadius: "6px", fontSize: "0.75rem", color: "#D1D5DB" }}>
                    Recipient list: Acme Corp ($4,200), Globex ($1,850), Initech ($900)... [Verified clean]
                  </div>
                )}
                {decision === "approved" && (
                  <div style={{ marginTop: "16px", padding: "10px", background: "rgba(74, 222, 128, 0.12)", border: "1px solid #4ADE80", borderRadius: "6px", fontSize: "0.75rem", color: "#4ADE80" }}>
                    ✓ Approved in simulated preview. In real runs, HMAC signature unlocks driver execution.
                  </div>
                )}
                {decision === "rejected" && (
                  <div style={{ marginTop: "16px", padding: "10px", background: "rgba(248, 113, 113, 0.12)", border: "1px solid #F87171", borderRadius: "6px", fontSize: "0.75rem", color: "#F87171" }}>
                    🛑 Rejected in simulated preview. The agent halts and logs the rejection in the audit trail.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
