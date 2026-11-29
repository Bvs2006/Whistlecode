import React from "react";

export const IntegrationsSection: React.FC = () => {
  const partners = [
    { name: "Google", icon: "G" },
    { name: "Microsoft", icon: "⊞" },
    { name: "GitHub", icon: "⌘" },
    { name: "Slack", icon: "#" },
    { name: "Notion", icon: "N" },
    { name: "Linear", icon: "L" },
    { name: "PostgreSQL", icon: "🐘" },
    { name: "Stripe", icon: "S" },
  ];

  return (
    <section className="wc-partners-bar-section" aria-label="Supported Integrations and Connectors">
      <div className="wc-container">
        <div className="wc-partners-grid">
          {partners.map((partner) => (
            <div key={partner.name} className="wc-partner-chip">
              <span className="wc-partner-glyph" aria-hidden="true">{partner.icon}</span>
              <span className="wc-partner-name">{partner.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
