import React from "react";

export const ApproachSection: React.FC = () => {
  const steps = [
    {
      num: "01",
      title: "Natural Request",
      type: "Input",
      desc: "Describe what you need in plain English.",
      status: "is-success",
      badge: "User Prompt"
    },
    {
      num: "02",
      title: "Intent Parsing",
      type: "AI Planning",
      desc: "Agent breaks intent into structured parameters.",
      status: "is-success",
      badge: "LLM Reasoning"
    },
    {
      num: "03",
      title: "Plan Synthesis",
      type: "AI Planning",
      desc: "Deterministic DAG with explicit pre & postconditions.",
      status: "is-success",
      badge: "Pydantic Schema"
    },
    {
      num: "04",
      title: "Tool Selection",
      type: "Tooling",
      desc: "Selects authorized Playwright, API or local drivers.",
      status: "is-success",
      badge: "Scoped Driver"
    },
    {
      num: "05",
      title: "Safe Execution",
      type: "Execution",
      desc: "Deterministic step execution with retry bounds.",
      status: "is-active",
      badge: "Running"
    },
    {
      num: "06",
      title: "Human Gate",
      type: "Approval",
      desc: "Sensitive mutations pause for HMAC approval.",
      status: "is-gate",
      badge: "Cryptographic Gate"
    },
    {
      num: "07",
      title: "Verification",
      type: "Postcondition",
      desc: "Proves actual outcome before reporting success.",
      status: "is-success",
      badge: "Assertion Pass"
    }
  ];

  return (
    <section className="wc-approach" aria-labelledby="approach-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            THE WHISTLECODE MODEL
          </div>
          <h2 id="approach-heading" className="wc-section-title">
            One AI Agent. Multiple Tools. <br />
            <span className="wc-lime-highlight">Work Gets Done.</span>
          </h2>
          <p className="wc-section-subtitle">
            Autonomous planning meets deterministic execution. WhistleCode balances LLM intelligence with human-in-the-loop safety gates.
          </p>
        </div>

        <div className="wc-flow-diagram" role="region" aria-label="7-Step Automation Pipeline">
          {steps.map((step) => (
            <div key={step.num} className={`wc-flow-step ${step.status}`}>
              <div className="wc-flow-index">{step.num}</div>
              <div
                style={{
                  fontSize: "0.625rem",
                  fontFamily: "var(--wc-font-mono)",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  backgroundColor: "var(--wc-surface-elevated)",
                  color: step.status === "is-gate" ? "var(--wc-warning)" : "var(--wc-lime)",
                  marginBottom: "6px"
                }}
              >
                {step.badge}
              </div>
              <div className="wc-flow-name">{step.title}</div>
              <div className="wc-flow-desc">{step.desc}</div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: "24px",
            textAlign: "center",
            fontSize: "0.875rem",
            color: "var(--wc-text-secondary)"
          }}
        >
          <span style={{ color: "var(--wc-lime)", fontWeight: 600 }}>Zero Blind Autonomy:</span> The agent cannot execute destructive writes without human authorization.
        </div>
      </div>
    </section>
  );
};
