import React, { useState } from "react";

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  const faqs = [
    {
      q: "What is WHISTLECODE?",
      a: "WHISTLECODE is an autonomous, AI-powered agentic automation platform. It turns natural language requests and browser demonstrations into structured, reusable, and deterministic workflows while enforcing cryptographic human approvals."
    },
    {
      q: "How does AI automation work in WHISTLECODE?",
      a: "An LLM planner (such as Claude 3.5 Sonnet, GPT-4o, or local Ollama) analyzes your prompt and generates a structured plan with pre- and postconditions. Deterministic drivers (Playwright for web browsers, API clients, local filesystem tools) then execute the plan step-by-step."
    },
    {
      q: "Do I need programming knowledge to use it?",
      a: "No. You can describe your workflow in plain English or use the built-in Recording Studio to demonstrate actions directly in your browser. Power users and engineers can also inspect and edit JSON workflow definitions and parameters."
    },
    {
      q: "Can I connect my existing applications?",
      a: "Yes. WHISTLECODE integrates with Google Workspace (Docs, Sheets, Drive), Slack, GitHub, Playwright browser sessions, and local filesystem directories. Authentication is managed through OAuth 2.0 and local encrypted token vaults."
    },
    {
      q: "Can I demonstrate a task instead of describing it?",
      a: "Yes! WHISTLECODE features a dedicated Recording Studio. You perform the task once in a browser window; our engine captures your clicks, navigation, and inputs, and synthesizes them into an editable, reusable workflow."
    },
    {
      q: "Does the agent ask before performing sensitive actions?",
      a: "Always. Any operation flagged with elevated risk—such as broadcasting messages to channels, modifying production databases, or altering external files—pauses at a cryptographic HMAC approval gate until you explicitly click Approve."
    },
    {
      q: "Can I monitor the agent's execution in real time?",
      a: "Yes. The Live Run Monitor and Activity Timeline display millisecond durations, active tool calls, sanitized inputs/outputs, and assertions for every single step as it executes."
    },
    {
      q: "What happens when an automation fails?",
      a: "Execution halts safely without corrupting subsequent steps. WhistleCode highlights the exact failing selector or HTTP status and offers recovery options: edit parameters, retry the step, or re-record the interaction."
    },
    {
      q: "Which applications are currently supported?",
      a: "Playwright Chromium browser automation and local workspace files are fully functional today. OAuth connectors for Google Workspace, Slack, and GitHub are available in the workspace. Desktop GUI automation is on our active development roadmap."
    },
    {
      q: "How do I get started?",
      a: "Click 'Get Started' or 'Open Workspace' anywhere on this page. You will immediately enter the Ask AI workspace where you can test your first automation goal without requiring a credit card."
    }
  ];

  return (
    <section className="wc-faq" id="faq" aria-labelledby="faq-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            FREQUENTLY ASKED QUESTIONS
          </div>
          <h2 id="faq-heading" className="wc-section-title">
            Everything You Need to Know
          </h2>
          <p className="wc-section-subtitle">
            Clear, honest answers about WHISTLECODE's capabilities, security, and developer preview.
          </p>
        </div>

        <div className="wc-faq-list" role="region" aria-label="FAQ Accordion">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            const contentId = `faq-content-${idx}`;
            const headerId = `faq-header-${idx}`;

            return (
              <div key={idx} className={`wc-faq-item ${isOpen ? "is-open" : ""}`}>
                <h3>
                  <button
                    type="button"
                    id={headerId}
                    aria-expanded={isOpen}
                    aria-controls={contentId}
                    className="wc-faq-trigger"
                    onClick={() => toggle(idx)}
                  >
                    <span>{faq.q}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="wc-faq-chevron" aria-hidden="true">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                </h3>
                {isOpen && (
                  <div id={contentId} role="region" aria-labelledby={headerId} className="wc-faq-answer">
                    <p style={{ margin: 0 }}>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
