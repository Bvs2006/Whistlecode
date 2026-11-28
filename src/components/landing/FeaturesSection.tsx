import React from "react";

export const FeaturesSection: React.FC = () => {
  const features = [
    {
      num: "01",
      title: "Record on any platform",
      desc: "Capture native desktop apps, Electron clients, and web browsers with sub-pixel coordinate mapping and DOM node binding.",
      badge: "Universal Capture",
      tagColor: "#3B82F6",
      tagBg: "#EFF6FF"
    },
    {
      num: "02",
      title: "Multi-model AI synthesis",
      desc: "Connect your choice of frontier model — Anthropic Claude, Google Gemini, OpenAI GPT-4o, or fully private local Ollama instances.",
      badge: "Model Agnostic",
      tagColor: "#8B5CF6",
      tagBg: "#F5F3FF"
    },
    {
      num: "03",
      title: "Multi-monitor & tab tracking",
      desc: "Follow workflows that span across multiple monitors, browser tabs, terminal windows, and secondary background processes seamlessly.",
      badge: "Full Spatial Context",
      tagColor: "#10B981",
      tagBg: "#ECFDF5"
    },
    {
      num: "04",
      title: "Universal app connectors",
      desc: "Leverage Nango OAuth connectors for Google Workspace, Slack, Jira, GitHub, Notion, and HubSpot with zero backend boilerplate.",
      badge: "60+ Connectors",
      tagColor: "#EC4899",
      tagBg: "#FDF2F8"
    },
    {
      num: "05",
      title: "Deterministic execution",
      desc: "Workflows compile to strict deterministic state machines. No random model drift, no hallucinated steps, and zero unverified mutations.",
      badge: "100% Verifiable",
      tagColor: "#F59E0B",
      tagBg: "#FFFBEB"
    },
    {
      num: "06",
      title: "Human-in-the-loop approvals",
      desc: "Cryptographic HMAC-SHA256 human signing gates ensure critical writes, broadcasts, or payment actions never run without explicit consent.",
      badge: "Zero-Trust Security",
      tagColor: "#EF4444",
      tagBg: "#FEF2F2"
    },
  ];

  return (
    <section className="wc-features-section" id="features" aria-labelledby="features-heading">
      <div className="wc-container">
        <div className="wc-features-header">
          <h2 id="features-heading" className="wc-features-title">
            Use your computer history across models and operating systems.
          </h2>
          <p className="wc-features-subtitle">
            Engineered from the ground up for strict data isolation, zero-trust security, and real enterprise work.
          </p>
        </div>

        <div className="wc-features-grid-6">
          {features.map((item) => (
            <div key={item.num} className="wc-feature-card">
              <div className="wc-card-top-row">
                <span className="wc-card-num">{item.num}</span>
                <span
                  className="wc-card-badge"
                  style={{ color: item.tagColor, backgroundColor: item.tagBg }}
                >
                  {item.badge}
                </span>
              </div>
              <h3 className="wc-card-title">{item.title}</h3>
              <p className="wc-card-desc">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
