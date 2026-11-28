import React from "react";

export const ProblemSection: React.FC = () => {
  return (
    <section className="wc-problem" id="product" aria-labelledby="problem-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            THE AUTOMATION DILEMMA
          </div>
          <h2 id="problem-heading" className="wc-section-title">
            Too Much Work Still Happens Manually.
          </h2>
          <p className="wc-section-subtitle">
            Teams waste countless hours bridging gaps between closed web portals, desktop tools, and unscripted operational busywork.
          </p>
        </div>

        <div className="wc-problem-grid">
          {/* Card 1: Repetitive Tasks */}
          <article className="wc-problem-card">
            <div className="wc-problem-num">01 / REPETITIVE BUSYWORK</div>
            <h3>Endless Manual Cycles</h3>
            <p>
              Copying data between SaaS tools, downloading invoices, renaming reports, and filling identical web forms consumes hours every week with zero creative leverage.
            </p>
            <div className="wc-problem-visual" style={{ borderLeft: "3px solid #F87171" }}>
              <div style={{ color: "#F87171", fontWeight: 600, marginBottom: "4px" }}>THE STATUS QUO:</div>
              <div>• 45 mins/day copy-pasting customer records</div>
              <div>• 12 manual browser clicks per order export</div>
              <div>• High fatigue & human typo risk</div>
            </div>
          </article>

          {/* Card 2: Disconnected Tools */}
          <article className="wc-problem-card">
            <div className="wc-problem-num">02 / FRAGMENTED STACKS</div>
            <h3>Siloed, Disconnected Applications</h3>
            <p>
              Your CRM, support desk, project management, and cloud storage don't talk to each other cleanly without expensive enterprise integration contracts.
            </p>
            <div className="wc-problem-visual" style={{ borderLeft: "3px solid #FBBF24" }}>
              <div style={{ color: "#FBBF24", fontWeight: 600, marginBottom: "4px" }}>THE FRICTION:</div>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", margin: "6px 0" }}>
                <span style={{ background: "#212925", padding: "2px 6px", borderRadius: "4px" }}>Browser Tab 1</span>
                <span>→</span>
                <span style={{ background: "#212925", padding: "2px 6px", borderRadius: "4px" }}>Spreadsheet</span>
                <span>→</span>
                <span style={{ background: "#212925", padding: "2px 6px", borderRadius: "4px" }}>Slack</span>
              </div>
              <div>Constant tab-switching and fragmented context.</div>
            </div>
          </article>

          {/* Card 3: Lack of Automation Control */}
          <article className="wc-problem-card">
            <div className="wc-problem-num">03 / THE BLACK-BOX TRAP</div>
            <h3>Fragility & Zero Visibility</h3>
            <p>
              Traditional robotic process scripts break the moment a button moves by 2 pixels. Meanwhile, unconstrained autonomous agents execute unpredictable mutations without asking.
            </p>
            <div className="wc-problem-visual" style={{ borderLeft: "3px solid var(--wc-lime)" }}>
              <div style={{ color: "var(--wc-lime)", fontWeight: 600, marginBottom: "4px" }}>THE WHISTLECODE FIX:</div>
              <div>✓ AI understands UI intent, not fragile pixel coordinates</div>
              <div>✓ Explicit cryptographic approval before mutations</div>
              <div>✓ Complete deterministic audit logs</div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
