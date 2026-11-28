import React from "react";

export const SecuritySection: React.FC = () => {
  const securityItems = [
    {
      title: "User-Authorized Connections",
      desc: "Connect services via standard OAuth 2.0 flows. You review and grant specific read or write scopes before any automation accesses an external account."
    },
    {
      title: "Local-First Credential Vault",
      desc: "API keys and sensitive tokens are encrypted in your local SQLite store. Secrets never enter LLM prompts, chat streams, recordings, or telemetry logs."
    },
    {
      title: "Cryptographic HMAC Signatures",
      desc: "Execution plans for sensitive write operations require explicit human approval and are validated with HMAC hashes to prevent prompt injection tampering."
    },
    {
      title: "Sandboxed File Isolation",
      desc: "Local file reading and writing are strictly constrained to user-approved workspace directories. The agent cannot traverse root or system directories."
    },
    {
      title: "Auditable Run History",
      desc: "Every step, tool call, HTTP status, and user approval is recorded in an immutable, searchable local audit trail for full post-run accountability."
    },
    {
      title: "Deterministic Postconditions",
      desc: "The agent never marks a task completed based on LLM optimism. Success is verified using deterministic API responses and DOM element checks."
    },
    {
      title: "Emergency Kill Switch",
      desc: "Every running workflow features an instant, one-click Stop Execution control that safely aborts active Playwright and network sockets."
    },
    {
      title: "Open Code & Local Inspection",
      desc: "Inspect your saved workflow definitions as standard JSON schemas. No closed proprietary lock-in; you own every automation."
    }
  ];

  return (
    <section className="wc-security" id="security" aria-labelledby="security-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            SAFETY &amp; ARCHITECTURE
          </div>
          <h2 id="security-heading" className="wc-section-title">
            Security &amp; Operator Governance
          </h2>
          <p className="wc-section-subtitle">
            Automation you can trust in production. Built on verifiable principles of least privilege, deterministic checks, and human oversight.
          </p>
        </div>

        <div className="wc-security-grid">
          {securityItems.map((item) => (
            <div key={item.title} className="wc-security-item">
              <div style={{ color: "var(--wc-lime)", marginBottom: "10px" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                </svg>
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
