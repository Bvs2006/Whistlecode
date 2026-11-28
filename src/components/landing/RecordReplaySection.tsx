import React, { useState } from "react";

export const RecordReplaySection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"record" | "reuse">("record");

  return (
    <section className="wc-record-replay" id="record-replay" aria-labelledby="record-replay-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            RECORD-ONCE REPLAY TECHNOLOGY
          </div>
          <h2 id="record-replay-heading" className="wc-section-title">
            Show It Once. <br />
            <span className="wc-lime-highlight">Let AI Handle It Next Time.</span>
          </h2>
          <p className="wc-section-subtitle">
            Can't write scripts? You don't have to. Demonstrate the workflow once in your browser. WhistleCode synthesizes the recording into a reusable, parameter-driven automation.
          </p>

          {/* Interactive Toggle for Mobile & Compact Screens */}
          <div style={{ display: "inline-flex", gap: "8px", marginTop: "20px", background: "var(--wc-surface)", padding: "4px", borderRadius: "10px", border: "1px solid var(--wc-border)" }}>
            <button
              type="button"
              className={`wc-btn ${activeTab === "record" ? "wc-btn-primary" : "wc-btn-ghost"}`}
              style={{ padding: "6px 16px", fontSize: "0.8125rem" }}
              onClick={() => setActiveTab("record")}
            >
              Stage A: Record Demonstration
            </button>
            <button
              type="button"
              className={`wc-btn ${activeTab === "reuse" ? "wc-btn-primary" : "wc-btn-ghost"}`}
              style={{ padding: "6px 16px", fontSize: "0.8125rem" }}
              onClick={() => setActiveTab("reuse")}
            >
              Stage B: Replay & Generalize
            </button>
          </div>
        </div>

        <div className="wc-comparison-grid">
          {/* Stage A: Record */}
          <article className="wc-comparison-card" style={{ opacity: activeTab === "reuse" ? 0.6 : 1 }}>
            <div className="wc-stage-tag">
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#F87171" }} />
              Stage A — Demonstration
            </div>
            <h3>1. Record the Real Task</h3>
            <p>
              Launch the Playwright browser recorder. Navigate your portal, filter records, click buttons, and submit forms normally. WhistleCode captures high-level semantic intent, not fragile pixel coordinates.
            </p>

            <div className="wc-comparison-preview">
              <div style={{ color: "#F87171", fontWeight: 600, marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                <span>●</span> RECORDING ACTIVE: app.invoicing.com
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ color: "#929C95" }}>1. navigate: https://app.invoicing.com/unpaid</div>
                <div style={{ color: "#929C95" }}>2. click: [data-testid="filter-overdue"]</div>
                <div style={{ color: "#929C95" }}>3. extract_table: #invoices-grid</div>
                <div style={{ color: "var(--wc-lime)", fontWeight: 600 }}>4. AI Generalization: Extracted parameter $date_range</div>
              </div>
            </div>
          </article>

          {/* Stage B: Reuse */}
          <article className="wc-comparison-card" style={{ opacity: activeTab === "record" ? 0.6 : 1 }}>
            <div className="wc-stage-tag">
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--wc-lime)" }} />
              Stage B — Automated Replay
            </div>
            <h3>2. Request It Conversationally</h3>
            <p>
              Your captured session becomes a permanent, parameterized workflow. Later, simply ask the AI in chat: <em>"Run invoice triage for Q3"</em>. The agent executes the exact verified path with zero manual clicks.
            </p>

            <div className="wc-comparison-preview">
              <div style={{ color: "var(--wc-lime)", fontWeight: 600, marginBottom: "8px" }}>
                USER: "Run invoice triage for Q3"
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ color: "#4ADE80" }}>✓ Loaded workflow: "Invoice Triage & Export"</div>
                <div style={{ color: "#4ADE80" }}>✓ Replayed 4 browser steps automatically</div>
                <div style={{ color: "#4ADE80" }}>✓ 18 overdue records exported to CSV</div>
                <div style={{ color: "#FBBF24" }}>⚠️ Paused for human approval before sending email reminders</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
