import React from "react";

export const FeaturesSection: React.FC = () => {
  return (
    <section className="wc-features" id="features" aria-labelledby="features-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            CORE CAPABILITIES
          </div>
          <h2 id="features-heading" className="wc-section-title">
            Engineered for Precision Automation
          </h2>
          <p className="wc-section-subtitle">
            Everything you need to automate complex workflows with confidence, security, and full observability.
          </p>
        </div>

        <div className="wc-features-grid">
          {/* Feature 1: Natural-Language Automation (8 col) */}
          <div className="wc-feature-card wc-feat-col-8">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <h3>1. Conversational Task Dispatch</h3>
            <p>
              Describe goals naturally. WhistleCode eliminates the friction of building intricate point-and-click automation recipes from scratch. The AI decomposes your intent into explicit operations.
            </p>
            <div className="wc-feature-demo-snippet">
              prompt &gt; "Download today's Stripe settlement report, extract foreign exchange totals, and save to Google Drive."
            </div>
          </div>

          {/* Feature 2: AI Workflow Planning (4 col) */}
          <div className="wc-feature-card wc-feat-col-4">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            <h3>2. Structured DAG Planning</h3>
            <p>
              Before any action runs, the planner drafts a validated schema graph with explicit dependencies, so you inspect exactly what will execute.
            </p>
          </div>

          {/* Feature 3: Record and Replay (4 col) */}
          <div className="wc-feature-card wc-feat-col-4">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polygon points="10 8 16 12 10 16 10 8" />
              </svg>
            </div>
            <h3>3. Record & Replay</h3>
            <p>
              Demonstrate complex multi-step browser procedures once. WhistleCode records semantic selectors and converts them into permanent workflows.
            </p>
          </div>

          {/* Feature 4: Multi-Application Integrations (8 col) */}
          <div className="wc-feature-card wc-feat-col-8">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1" />
                <path d="M18 8h4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-4" />
                <circle cx="8" cy="12" r="2" />
              </svg>
            </div>
            <h3>4. Multi-Application Ecosystem</h3>
            <p>
              Connect your authorized third-party accounts through standard OAuth and token vaults. Seamlessly bridge Playwright web automation, Slack channels, Google Workspace, GitHub, and local folders.
            </p>
            <div className="wc-feature-demo-snippet" style={{ color: "var(--wc-text-secondary)" }}>
              ✓ Playwright Browser (Live &amp; Headless) &nbsp;•&nbsp; ✓ Slack &nbsp;•&nbsp; ✓ Google Docs &amp; Drive &nbsp;•&nbsp; ✓ GitHub
            </div>
          </div>

          {/* Feature 5: Browser and Desktop Automation (6 col) */}
          <div className="wc-feature-card wc-feat-col-6">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
            </div>
            <h3>5. Scoped Browser &amp; Local Sandbox</h3>
            <p>
              Automates Chromium browsers via Playwright and executes local workspace file handling inside sandboxed directory boundaries. Protects your host system.
            </p>
          </div>

          {/* Feature 6: Human-in-the-Loop Control (6 col) */}
          <div className="wc-feature-card wc-feat-col-6">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <h3>6. Cryptographic HMAC Approval</h3>
            <p>
              Sensitive actions (mass messaging, external API writes, database updates) pause for operator approval. Execution signatures guarantee zero unapproved modifications.
            </p>
          </div>

          {/* Feature 7: Execution Monitoring (6 col) */}
          <div className="wc-feature-card wc-feat-col-6">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <h3>7. Live Step-by-Step Monitoring</h3>
            <p>
              Inspect duration, tool status, parameters, and live console logs as each workflow runs. Zero black-box opacity.
            </p>
          </div>

          {/* Feature 8: Error Recovery (6 col) */}
          <div className="wc-feature-card wc-feat-col-6">
            <div className="wc-feat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </div>
            <h3>8. Deterministic Error Recovery</h3>
            <p>
              If a selector changes or an API rate-limits, execution halts safely. Choose between inline parameter editing, step retries, or re-recording without corrupting state.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
