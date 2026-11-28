import React from "react";

export const UseCasesSection: React.FC = () => {
  const cases = [
    {
      title: "Research & Market Data Collection",
      subtitle: "Web Extraction & Synthesis",
      request: "Extract competitor pricing from 5 e-commerce portals, normalize currency, and generate a markdown comparison table.",
      process: [
        "Headless Playwright navigates target domains",
        "Semantic DOM extractors isolate product prices",
        "Agent resolves missing currencies and cleans numbers",
        "Deterministic table renderer exports clean markdown"
      ],
      outcome: "Structured, ready-to-present comparison table saved to your local workspace.",
      integrations: ["Playwright Browser", "Local Filesystem"]
    },
    {
      title: "Cross-System Business Operations",
      subtitle: "Multi-App Orchestration",
      request: "When a new critical bug is reported in Slack #alerts, create a GitHub Issue with reproduction steps and notify on-call engineering.",
      process: [
        "Slack webhook triggers agent listener",
        "LLM summarizes crash log and formats issue template",
        "GitHub driver opens tracked issue with 'p0-bug' label",
        "Confirmation link posted back to incident channel"
      ],
      outcome: "Immediate incident triage without manual developer copy-pasting.",
      integrations: ["Slack", "GitHub", "Local Agent Sandbox"]
    },
    {
      title: "Personal Workflow Productivity",
      subtitle: "Routine Administration",
      request: "Check my unread Google Docs comments from today, categorize actionable feedback, and draft a summary in my morning daily log.",
      process: [
        "OAuth connector queries recent doc modifications",
        "Agent filters resolved threads vs pending action items",
        "Structured checklist generated in chronological order",
        "Saved to your private WhistleCode Chronicle daily log"
      ],
      outcome: "Instant morning clarity on key team deliverables and open questions.",
      integrations: ["Google Workspace", "Chronicle Daily Log"]
    }
  ];

  return (
    <section className="wc-use-cases" id="use-cases" aria-labelledby="use-cases-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            REAL-WORLD SCENARIOS
          </div>
          <h2 id="use-cases-heading" className="wc-section-title">
            Built for Real Digital Workflows
          </h2>
          <p className="wc-section-subtitle">
            See how developers, operations leads, and professionals apply WhistleCode to automate their day-to-day work.
          </p>
        </div>

        <div className="wc-use-cases-grid">
          {cases.map((c) => (
            <article key={c.title} className="wc-use-case-card">
              <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--wc-lime)", fontWeight: 700, letterSpacing: "0.05em", marginBottom: "6px" }}>
                {c.subtitle}
              </div>
              <h3>{c.title}</h3>

              <div style={{ fontSize: "0.8125rem", color: "#929C95", marginBottom: "12px" }}>
                <strong>Automated Steps:</strong>
                <ol style={{ paddingLeft: "16px", marginTop: "6px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  {c.process.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>

              <div style={{ fontSize: "0.8125rem", color: "#929C95", marginBottom: "16px" }}>
                <span style={{ color: "var(--wc-success)", fontWeight: 600 }}>Outcome: </span>
                {c.outcome}
              </div>

              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "16px" }}>
                {c.integrations.map((item) => (
                  <span key={item} className="wc-tool-tag" style={{ color: "#D1D5DB" }}>
                    {item}
                  </span>
                ))}
              </div>

              <div className="wc-use-case-prompt">
                <div style={{ fontSize: "0.6875rem", color: "var(--wc-lime)", fontWeight: 700, marginBottom: "2px" }}>SAMPLE PROMPT:</div>
                "{c.request}"
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
