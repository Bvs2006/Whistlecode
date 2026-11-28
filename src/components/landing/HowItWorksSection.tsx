import React from "react";

export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      num: "01",
      title: "Connect",
      subtitle: "Authorize Applications",
      desc: "Connect your supported tools like GitHub, Google Workspace, Slack, or enable local Playwright browser automation with one-click OAuth.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      )
    },
    {
      num: "02",
      title: "Describe",
      subtitle: "State Intent or Record",
      desc: "Type your request in conversational language, or record the workflow once in your browser. WhistleCode synthesizes the execution plan.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
    },
    {
      num: "03",
      title: "Execute",
      subtitle: "Plan & Approve",
      desc: "The agent generates a structured DAG, executes deterministic operations, and pauses for your approval before performing any sensitive write.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
      )
    },
    {
      num: "04",
      title: "Verify",
      subtitle: "Inspect & Replay",
      desc: "Review postcondition verification, access generated artifacts, and inspect cryptographic audit trails. Save the run as a reusable automation.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      )
    }
  ];

  return (
    <section className="wc-how-it-works" id="how-it-works" aria-labelledby="how-it-works-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            FOUR SIMPLE STEPS
          </div>
          <h2 id="how-it-works-heading" className="wc-section-title">
            How WHISTLECODE Works
          </h2>
          <p className="wc-section-subtitle">
            From natural language instruction to verified task completion in minutes.
          </p>
        </div>

        <div className="wc-steps-row">
          {steps.map((step) => (
            <article key={step.num} className="wc-step-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <span className="wc-step-num">{step.num}</span>
                <span style={{ color: "var(--wc-lime)", background: "var(--wc-bg)", padding: "8px", borderRadius: "8px", border: "1px solid var(--wc-border-subtle)" }}>
                  {step.icon}
                </span>
              </div>
              <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--wc-lime)", fontWeight: 600, marginBottom: "4px" }}>
                {step.subtitle}
              </div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
