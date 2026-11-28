import React from "react";

interface PricingSectionProps {
  onLaunch: () => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({ onLaunch }) => {
  return (
    <section className="wc-pricing" aria-labelledby="pricing-heading">
      <div className="wc-container">
        <div className="wc-pricing-card">
          <div className="wc-badge-eyebrow" style={{ margin: "0 auto 16px auto" }}>
            <span className="wc-badge-dot" aria-hidden="true" />
            OPEN DEVELOPER PREVIEW
          </div>

          <h2 id="pricing-heading" style={{ fontSize: "2rem", fontWeight: 800, color: "#F4F6F2", marginBottom: "12px" }}>
            Start Automating in Developer Preview
          </h2>

          <p>
            WHISTLECODE is currently available in open developer preview. Run the engine locally or connect your own AI inference keys (Claude, OpenAI, or local Ollama). No artificial paywalls or synthetic credit meters.
          </p>

          <div className="wc-pricing-perks">
            <span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              Unlimited Local Workflows
            </span>
            <span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              Bring Your Own API Keys
            </span>
            <span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              Offline Ollama Compatible
            </span>
            <span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              Full Browser Recording Studio
            </span>
          </div>

          <button
            type="button"
            className="wc-btn wc-btn-primary"
            style={{ padding: "14px 32px", fontSize: "1.0625rem" }}
            onClick={onLaunch}
          >
            Launch Free Workspace ↗
          </button>
        </div>
      </div>
    </section>
  );
};
