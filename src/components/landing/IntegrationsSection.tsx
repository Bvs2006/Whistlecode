import React from "react";

export const IntegrationsSection: React.FC = () => {
  const integrations = [
    {
      name: "Playwright Browser",
      category: "Web Automation",
      status: "Available Now",
      state: "available",
      iconColor: "#45ba4b",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#45ba4b" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
        </svg>
      ),
      description: "Live Chromium and headless automation for web portals, forms, tables, and authenticated SaaS apps.",
      tools: ["navigate_url", "click_element", "extract_table", "capture_screenshot"]
    },
    {
      name: "GitHub",
      category: "Developer Workflows",
      status: "Available Now",
      state: "available",
      iconColor: "#FFFFFF",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
        </svg>
      ),
      description: "Query repository issues, triage bug reports, draft PR summaries, and inspect CI/CD workflows.",
      tools: ["list_issues", "create_comment", "get_pr_diff"]
    },
    {
      name: "Slack",
      category: "Team Communication",
      status: "Available Now",
      state: "available",
      iconColor: "#ECB22E",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#ECB22E" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <path d="M8 12h8M12 8v8" />
        </svg>
      ),
      description: "Post automated digests, broadcast execution alerts, and collect human approvals in channels.",
      tools: ["send_message", "post_digest", "request_approval"]
    },
    {
      name: "Google Workspace",
      category: "Documents & Spreadsheets",
      status: "Available Now",
      state: "available",
      iconColor: "#4285F4",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#4285F4" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      ),
      description: "Automate Google Docs and Sheets in the browser and organize shared files in Google Drive.",
      tools: ["read_sheet", "append_row", "upload_drive", "generate_doc"]
    },
    {
      name: "Local Filesystem & Sandbox",
      category: "System Core",
      status: "Available Now",
      state: "available",
      iconColor: "#C5F467",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#C5F467" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      ),
      description: "Read, write, and organize files within approved workspace folders with strict permission isolation.",
      tools: ["read_file", "write_file", "list_dir", "export_csv"]
    },
    {
      name: "Microsoft 365 & Desktop",
      category: "Enterprise Suite",
      status: "Connector Coming Soon",
      state: "planned",
      iconColor: "#00A4EF",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#00A4EF" strokeWidth="2" width="22" height="22" aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      ),
      description: "Native desktop GUI automation and enterprise Outlook/OneDrive connectors are under active development.",
      tools: ["outlook_mail", "desktop_ocr", "onedrive_sync"]
    }
  ];

  return (
    <section className="wc-integrations" id="integrations" aria-labelledby="integrations-heading">
      <div className="wc-container">
        <div className="wc-section-header">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            UNIFIED ECOSYSTEM
          </div>
          <h2 id="integrations-heading" className="wc-section-title">
            Your Tools. Connected to One Intelligent Workspace.
          </h2>
          <p className="wc-section-subtitle">
            WhistleCode unifies browser automation, API connectors, and developer tools under a single privacy-first execution engine.
          </p>
        </div>

        <div className="wc-integrations-grid">
          {integrations.map((item) => (
            <article key={item.name} className="wc-integration-card">
              <div className="wc-integ-head">
                <div className="wc-integ-logo" aria-hidden="true">
                  {item.icon}
                </div>
                <span className={`wc-integ-status ${item.state}`}>
                  {item.status}
                </span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <div className="wc-integ-tools-list">
                {item.tools.map((t) => (
                  <span key={t} className="wc-tool-tag">
                    {t}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="wc-nango-callout" role="note">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true" style={{ color: "var(--wc-lime)", flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <div>
            <strong>Integration Infrastructure Note:</strong> WhistleCode uses Nango and standard OAuth 2.0 for credential vaulting. Available connectors reflect currently verified tools; upcoming integrations are continuously released into the developer preview.
          </div>
        </div>
      </div>
    </section>
  );
};
