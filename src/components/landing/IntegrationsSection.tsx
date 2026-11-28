import React from "react";

export const IntegrationsSection: React.FC = () => {
  const partners = [
    { name: "Google", icon: "G", desc: "Workspace & Sheets" },
    { name: "Microsoft", icon: "⊞", desc: "Teams & Outlook" },
    { name: "GitHub", icon: "⌘", desc: "Repos & Issues" },
    { name: "Slack", icon: "#", desc: "Channels & DMs" },
    { name: "Notion", icon: "N", desc: "Databases & Docs" },
    { name: "Linear", icon: "L", desc: "Issues & Cycles" },
    { name: "PostgreSQL", icon: "🐘", desc: "Internal Databases" },
    { name: "Stripe", icon: "S", desc: "Billing & Invoices" },
  ];

  return (
    <section className="wc-partners-bar-section" aria-label="Supported Integrations and Connectors">
      <div className="wc-container">
        <div className="wc-partners-grid">
          {partners.map((partner) => (
            <div key={partner.name} className="wc-partner-chip">
              <span className="wc-partner-glyph">{partner.icon}</span>
              <div className="wc-partner-info">
                <span className="wc-partner-name">{partner.name}</span>
                <span className="wc-partner-desc">{partner.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
