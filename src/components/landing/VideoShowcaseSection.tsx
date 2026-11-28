import React, { useState } from "react";

export const VideoShowcaseSection: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(3);

  const timelineSteps = [
    { id: 1, app: "Chrome", color: "#4285F4", bg: "#E8F0FE", label: "Open Zendesk Ticket #4092", time: "15:27:02" },
    { id: 2, app: "Desktop", color: "#6366F1", bg: "#EEF2FF", label: "Inspect order details in SAP", time: "15:27:09" },
    { id: 3, app: "Sheets", color: "#10B981", bg: "#ECFDF5", label: "Cross-reference customer VIP tier", time: "15:27:18" },
    { id: 4, app: "Slack", color: "#EC4899", bg: "#FDF2F8", label: "Draft update in #account-managers", time: "15:27:26" },
    { id: 5, app: "Approval", color: "#F59E0B", bg: "#FFFBEB", label: "Wait for operator review", time: "15:27:35" },
  ];

  return (
    <section className="wc-showcase-section" id="how-it-works" aria-labelledby="showcase-heading">
      <div className="wc-container">
        <div className="wc-showcase-header">
          <h2 id="showcase-heading" className="wc-showcase-title">
            Set your AI free to do real work for you.
          </h2>
          <p className="wc-showcase-subtitle">
            Record what you do once. WhistleCode observes user actions across native desktop applications and browsers, synthesizing them into resilient, deterministic workflows.
          </p>
        </div>

        {/* Video Player & Task Replay Mockup Container */}
        <div className="wc-player-card">
          {/* Window Chrome Titlebar */}
          <div className="wc-player-window-bar">
            <div className="wc-window-dots">
              <span className="wc-dot wc-dot-red" />
              <span className="wc-dot wc-dot-yellow" />
              <span className="wc-dot wc-dot-green" />
            </div>
            <div className="wc-player-address-bar">
              <span className="wc-player-lock-icon">🔒</span>
              <span className="wc-player-url">whistlecode.app/recording/session-8294</span>
              <span className="wc-badge-recording">● RECORDED SESSION</span>
            </div>
            <div className="wc-player-win-actions">
              <span className="wc-player-mode-tag">HD 60fps</span>
            </div>
          </div>

          {/* Main Visual Screen / Simulated Video Area */}
          <div className="wc-player-screen" onClick={() => setIsPlaying(!isPlaying)}>
            <div className="wc-player-screen-canvas">
              {/* Simulated UI Window Content */}
              <div className="wc-screen-content-mockup">
                <div className="wc-mockup-header-bar">
                  <div className="wc-mockup-brand">Zendesk Support Suite</div>
                  <div className="wc-mockup-search">Search customer tickets, orders, and knowledge base...</div>
                  <div className="wc-mockup-user">Sarah J.</div>
                </div>

                <div className="wc-mockup-body-split">
                  <div className="wc-mockup-sidebar-tree">
                    <div className="wc-tree-item is-active">Active Queue (14)</div>
                    <div className="wc-tree-item">VIP Escalations (2)</div>
                    <div className="wc-tree-item">Pending Invoice Audits (6)</div>
                    <div className="wc-tree-item">Resolved Today (48)</div>
                  </div>

                  <div className="wc-mockup-main-area">
                    <div className="wc-ticket-card">
                      <div className="wc-ticket-meta">
                        <span className="wc-ticket-pill">TICKET #4092</span>
                        <span className="wc-ticket-status">URGENT</span>
                        <span className="wc-ticket-time">Received 12 mins ago</span>
                      </div>
                      <div className="wc-ticket-subject">
                        Billing discrepancy on invoice INV-2026-881 for Enterprise Tier
                      </div>
                      <div className="wc-ticket-desc">
                        "Hi team, our finance department noted an extra seat allocation fee on our quarterly statement. Could you please review and adjust?"
                      </div>
                      <div className="wc-ticket-actions-bar">
                        <span className="wc-action-tag">● Chrome Click recorded</span>
                        <span className="wc-action-tag">● Text highlighted: 'INV-2026-881'</span>
                        <span className="wc-action-tag is-target">Target: Query Stripe API</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Centered Play Button Overlay */}
              <div className={`wc-play-button-overlay ${isPlaying ? "is-playing" : ""}`}>
                <div className="wc-play-btn-circle" aria-label="Play recording demo">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Bottom Scrubber Floating Pill Bar */}
            <div className="wc-timeline-scrubber-wrap">
              <div className="wc-timeline-timestamp">
                <span className="wc-timestamp-dot" />
                <span>Jan 24, 15:27:18</span>
              </div>

              <div className="wc-timeline-track">
                {timelineSteps.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    className={`wc-timeline-step-btn ${activeStep === step.id ? "is-active" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveStep(step.id);
                    }}
                    style={{
                      borderColor: activeStep === step.id ? step.color : "transparent",
                    }}
                  >
                    <span
                      className="wc-timeline-chip-dot"
                      style={{ backgroundColor: step.color }}
                    />
                    <span className="wc-timeline-chip-app">{step.app}</span>
                  </button>
                ))}
              </div>

              <div className="wc-timeline-active-info">
                <span>{timelineSteps.find((s) => s.id === activeStep)?.label}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
