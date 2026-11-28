import React, { useState } from "react";

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "How does recording work?",
      a: "When you start a recording, WhistleCode listens for DOM mutations, click coordinates, keyboard inputs, and window context changes. It captures what you do without recording raw video files, generating a clean semantic event trail that compiles directly into an editable automation draft."
    },
    {
      q: "Is my private data secure and local?",
      a: "Yes. All recorded event coordinates, keystrokes, and session logs are encrypted and stored locally in your workspace SQLite database. Sensitive inputs (like password fields or masked tokens) are automatically omitted by default."
    },
    {
      q: "Can I use my own AI models or keys?",
      a: "Absolutely. WhistleCode supports BYOK (Bring Your Own Key) for Anthropic Claude, OpenAI GPT-4o, and Google Gemini via OpenRouter or direct APIs. You can also point WhistleCode to a completely offline, local Ollama or vLLM instance."
    },
    {
      q: "What happens when an action needs approval?",
      a: "Whenever a step involves a write mutation, monetary transaction, or outbound communication (e.g. broadcasting a message or modifying database rows), WhistleCode pauses execution and requests explicit human approval. Approvals can be granted directly in the UI or via Slack/webhook with HMAC cryptographic verification."
    },
    {
      q: "Which applications are supported?",
      a: "WhistleCode supports all major web browsers (Chrome, Edge, Brave, Safari, Firefox) via CDP listeners, Electron desktop applications, and native operating system windows through PyAutoGUI coordinate observers. Additionally, pre-built API connectors cover Slack, GitHub, Jira, Zendesk, Notion, and Google Workspace."
    },
    {
      q: "How is this different from traditional RPA?",
      a: "Traditional RPA relies on fragile selectors or brittle screen coordinate scraping that breaks when a button moves by 2 pixels. WhistleCode combines semantic DOM listeners with multimodal vision and LLM reasoning, allowing automations to self-heal when interface layouts change."
    },
    {
      q: "Can I export and share workflows?",
      a: "Yes. All workflows can be exported as standard YAML or JSON definitions, versioned in Git repositories, and shared across your organization or published to the WhistleCode community registry."
    },
    {
      q: "Does it work across macOS, Windows, and Linux?",
      a: "Yes. The WhistleCode client and local Python backend run natively on macOS (Apple Silicon and Intel), Windows 10/11, and modern Linux distributions."
    }
  ];

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section className="wc-faq-section" id="faq" aria-labelledby="faq-heading">
      <div className="wc-container">
        <div className="wc-faq-header">
          <div className="wc-tag-eyebrow">FREQUENTLY ASKED QUESTIONS</div>
          <h2 id="faq-heading" className="wc-faq-title">
            Straight answers about capture, privacy, reliability, and getting useful work back.
          </h2>
        </div>

        <div className="wc-faq-accordion">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.q}
                className={`wc-faq-item ${isOpen ? "is-open" : ""}`}
              >
                <button
                  type="button"
                  className="wc-faq-question-btn"
                  onClick={() => toggle(index)}
                  aria-expanded={isOpen}
                >
                  <span className="wc-faq-question-text">{faq.q}</span>
                  <span className="wc-faq-toggle-icon">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && (
                  <div className="wc-faq-answer">
                    <p>{faq.a}</p>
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
