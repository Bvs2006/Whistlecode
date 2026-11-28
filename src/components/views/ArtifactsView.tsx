import React, { useState } from "react";
import type { AppSection } from "../../types";

type Props = {
  onStartRecording: (preset: { url: string; description: string }) => void;
  onNavigate: (section: AppSection) => void;
};

type RecordingType = "all" | "browser" | "desktop";

interface RecordingOption {
  id: string;
  type: "browser" | "desktop";
  icon: string;
  title: string;
  detail: string;
  badge: string;
  preset: { url: string; description: string };
  tags: string[];
}

const recordingOptions: RecordingOption[] = [
  // Browser Application Recordings
  {
    id: "browser_saas",
    type: "browser",
    icon: "🌐",
    title: "Web App & SaaS Dashboard",
    detail: "Record repeatable workflows, lead submissions, and data extraction across any web application or portal.",
    badge: "Browser Ready",
    preset: {
      url: "https://news.ycombinator.com",
      description: "Demonstrate web scraping, navigation, and tabular data extraction from a web portal.",
    },
    tags: ["DOM Observer", "SaaS", "Forms"],
  },
  {
    id: "browser_docs",
    type: "browser",
    icon: "▤",
    title: "Google Docs & Workspace",
    detail: "Capture document creation, formatting, and template updates in Google Docs and Google Sheets.",
    badge: "Browser Ready",
    preset: {
      url: "https://docs.google.com/document/u/0/",
      description: "Record the document generation and text formatting procedure in Google Docs.",
    },
    tags: ["Cloud Docs", "Google Suite"],
  },
  {
    id: "browser_office",
    type: "browser",
    icon: "▥",
    title: "Microsoft 365 Web",
    detail: "Automate online spreadsheet entries, presentation slides, and Outlook web communications.",
    badge: "Browser Ready",
    preset: {
      url: "https://www.office.com/launch/powerpoint",
      description: "Record the presentation assembly and slide update task in PowerPoint Web.",
    },
    tags: ["Office 365", "Presentations"],
  },
  {
    id: "browser_github",
    type: "browser",
    icon: "🐙",
    title: "GitHub & Developer Portals",
    detail: "Record pull request reviews, repository issue tagging, and build release tracking.",
    badge: "Browser Ready",
    preset: {
      url: "https://github.com",
      description: "Record navigating repository PRs, reviewing code changes, and tagging issues.",
    },
    tags: ["Developer", "DevOps"],
  },

  // Desktop Application Recordings
  {
    id: "desktop_files",
    type: "desktop",
    icon: "📁",
    title: "Local File & Directory Organizer",
    detail: "Record file sorting, directory cleanup, automated folder creation, and batch file renaming.",
    badge: "Desktop Native",
    preset: {
      url: "https://localhost:8080/files",
      description: "Demonstrate organizing local downloads, sorting PDF invoices by month, and batch archiving files.",
    },
    tags: ["File Explorer", "OS Filesystem"],
  },
  {
    id: "desktop_excel",
    type: "desktop",
    icon: "📊",
    title: "Desktop Excel & Spreadsheet Native",
    detail: "Automate desktop Excel workbooks, CSV consolidation, pivot updates, and financial ledger exports.",
    badge: "Desktop Native",
    preset: {
      url: "https://localhost:8080/excel",
      description: "Record opening local desktop spreadsheets, calculating totals, and compiling weekly metrics.",
    },
    tags: ["Excel Native", "Local App"],
  },
  {
    id: "desktop_terminal",
    type: "desktop",
    icon: "💻",
    title: "Terminal & CLI Task Automation",
    detail: "Record command-line executions, environment configuration, database dump exports, and log reviews.",
    badge: "Desktop Native",
    preset: {
      url: "https://localhost:8080/terminal",
      description: "Demonstrate CLI commands, checking system statuses, and generating diagnostic logs.",
    },
    tags: ["Terminal", "PowerShell / Bash"],
  },
  {
    id: "desktop_gui",
    type: "desktop",
    icon: "🖥️",
    title: "Native Desktop GUI Software",
    detail: "Observe native window interactions, dialog confirmations, and local software interfaces with zero secret leak.",
    badge: "Desktop Native",
    preset: {
      url: "https://localhost:8080/app",
      description: "Record native desktop window interactions, button triggers, and dialog confirmations.",
    },
    tags: ["Win32 / Cocoa", "UI Automation"],
  },
];

interface SavedArtifact {
  id: string;
  name: string;
  category: "browser" | "desktop";
  stepsCount: number;
  lastUpdated: string;
  target: string;
  status: "Verified" | "Draft";
  skillsAvailable: boolean;
}

const initialSavedArtifacts: SavedArtifact[] = [
  {
    id: "art_gh_pr",
    name: "GitHub PR Review & Status Notifier",
    category: "browser",
    stepsCount: 4,
    lastUpdated: "Today",
    target: "https://github.com",
    status: "Verified",
    skillsAvailable: true,
  },
  {
    id: "art_inv_sort",
    name: "Desktop PDF Invoice Sorter & Renamer",
    category: "desktop",
    stepsCount: 5,
    lastUpdated: "Yesterday",
    target: "C:/Users/Downloads/Invoices",
    status: "Verified",
    skillsAvailable: true,
  },
  {
    id: "art_crm_sync",
    name: "Web Form Lead Ingestion & Validation",
    category: "browser",
    stepsCount: 3,
    lastUpdated: "2 days ago",
    target: "https://app.hubspot.com",
    status: "Verified",
    skillsAvailable: true,
  },
  {
    id: "art_local_db",
    name: "Local SQLite Backup & Maintenance Runner",
    category: "desktop",
    stepsCount: 3,
    lastUpdated: "3 days ago",
    target: "C:/Database/backup.exe",
    status: "Verified",
    skillsAvailable: true,
  },
];

export function ArtifactsView({ onStartRecording, onNavigate }: Props) {
  const [filterType, setFilterType] = useState<RecordingType>("all");
  const [customTarget, setCustomTarget] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customType, setCustomType] = useState<"browser" | "desktop">("browser");

  const filteredOptions = recordingOptions.filter(
    (opt) => filterType === "all" || opt.type === filterType
  );

  const filteredArtifacts = initialSavedArtifacts.filter(
    (art) => filterType === "all" || art.category === filterType
  );

  const handleLaunchCustom = () => {
    const trimmedTarget = customTarget.trim();
    if (!trimmedTarget) {
      alert("Please provide a target website URL or desktop application target.");
      return;
    }
    const finalUrl = trimmedTarget.startsWith("http://") || trimmedTarget.startsWith("https://")
      ? trimmedTarget
      : customType === "browser"
      ? `https://${trimmedTarget}`
      : `https://localhost:8080/desktop-task?app=${encodeURIComponent(trimmedTarget)}`;

    const desc = customDesc.trim() || `Record a ${customType} demonstration task on ${trimmedTarget}`;
    onStartRecording({ url: finalUrl, description: desc });
  };

  return (
    <div className="artifacts-page" style={{ paddingBottom: 60 }}>
      {/* Page Heading */}
      <div className="artifacts-page-heading">
        <div>
          <span className="artifacts-eyebrow">REUSABLE RECORDINGS & WORKFLOW ARTIFACTS</span>
          <h1>Artifacts</h1>
          <p>
            Record tasks across web browsers and native desktop applications, review captured steps,
            and convert verified workflows into reusable skills.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            className="artifacts-secondary-action"
            onClick={() => onNavigate("Skills & Memory")}
          >
            My Skills <span aria-hidden="true">✨</span>
          </button>
          <button
            type="button"
            className="artifacts-secondary-action"
            onClick={() => onNavigate("My Workflows")}
          >
            View Workflows <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>

      {/* Type Filter Buttons */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
        <button
          type="button"
          onClick={() => setFilterType("all")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filterType === "all" ? "#70c58c" : "rgba(255,255,255,0.1)",
            background: filterType === "all" ? "#1e3826" : "#141a16",
            color: filterType === "all" ? "#bbf7d0" : "#9ca3af",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>📦</span>
          <span>All Types ({recordingOptions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("browser")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filterType === "browser" ? "#60a5fa" : "rgba(255,255,255,0.1)",
            background: filterType === "browser" ? "#1e293b" : "#141a16",
            color: filterType === "browser" ? "#93c5fd" : "#9ca3af",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>🌐</span>
          <span>Browser Applications</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("desktop")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filterType === "desktop" ? "#c084fc" : "rgba(255,255,255,0.1)",
            background: filterType === "desktop" ? "#2e1065" : "#141a16",
            color: filterType === "desktop" ? "#e9d5ff" : "#9ca3af",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>🖥️</span>
          <span>Desktop Applications</span>
        </button>
      </div>

      {/* Custom Recording Quick Launcher */}
      <div
        style={{
          background: "linear-gradient(145deg, #16201a, #0e1410)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: 12,
          padding: 20,
          marginBottom: 32,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 20 }}>🎙️</span>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Quick Start Recording</h3>
              <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>
                Enter any website URL or desktop application target to launch an interactive recording session.
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, background: "#111713", padding: 4, borderRadius: 8, border: "1px solid #ffffff15" }}>
            <button
              type="button"
              onClick={() => setCustomType("browser")}
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                background: customType === "browser" ? "#2563eb" : "transparent",
                color: customType === "browser" ? "#fff" : "#9ca3af",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              🌐 Browser
            </button>
            <button
              type="button"
              onClick={() => setCustomType("desktop")}
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                background: customType === "desktop" ? "#7c3aed" : "transparent",
                color: customType === "desktop" ? "#fff" : "#9ca3af",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              🖥️ Desktop
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1.6fr auto", gap: 12 }}>
          <input
            type="text"
            value={customTarget}
            onChange={(e) => setCustomTarget(e.target.value)}
            placeholder={
              customType === "browser"
                ? "Enter URL, e.g. https://crm.salesforce.com"
                : "Enter App / Folder, e.g. Excel, Explorer, C:/Invoices"
            }
            style={{
              background: "#0c120e",
              border: "1px solid #ffffff20",
              borderRadius: 8,
              padding: "10px 14px",
              color: "#fff",
              fontSize: 13,
            }}
          />
          <input
            type="text"
            value={customDesc}
            onChange={(e) => setCustomDesc(e.target.value)}
            placeholder="Describe what task you will demonstrate..."
            style={{
              background: "#0c120e",
              border: "1px solid #ffffff20",
              borderRadius: 8,
              padding: "10px 14px",
              color: "#fff",
              fontSize: 13,
            }}
          />
          <button
            type="button"
            onClick={handleLaunchCustom}
            style={{
              background: customType === "browser" ? "#1e40af" : "#6d28d9",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontWeight: 650,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              whiteSpace: "nowrap",
            }}
          >
            Start Recording →
          </button>
        </div>
      </div>

      {/* Recording Options Grid */}
      <section className="artifacts-section" aria-labelledby="artifacts-record-heading">
        <div className="artifacts-section-heading">
          <div>
            <h2 id="artifacts-record-heading">
              {filterType === "all"
                ? "Recording Types (Browser & Desktop)"
                : filterType === "browser"
                ? "Browser Application Recordings"
                : "Desktop Application Recordings"}
            </h2>
            <p>Select an application surface to start recording a repeatable task.</p>
          </div>
          <span>{filteredOptions.length} recording surfaces</span>
        </div>

        <div className="artifacts-integration-grid">
          {filteredOptions.map((option) => (
            <article
              className={`artifacts-integration-card ${
                option.type === "desktop" ? "artifacts-desktop" : `artifacts-${option.id}`
              }`}
              key={option.id}
              style={{
                borderTop: option.type === "desktop" ? "2px solid #a855f7" : "2px solid #3b82f6",
              }}
            >
              <div className="artifacts-card-top">
                <span
                  className="artifacts-integration-icon"
                  aria-hidden="true"
                  style={{
                    background: option.type === "desktop" ? "#2a153d" : undefined,
                    color: option.type === "desktop" ? "#c084fc" : undefined,
                    borderColor: option.type === "desktop" ? "#7e22ce50" : undefined,
                  }}
                >
                  {option.icon}
                </span>
                <span
                  className="artifacts-availability"
                  style={{ color: option.type === "desktop" ? "#c084fc" : "#86efac" }}
                >
                  <i
                    style={{ background: option.type === "desktop" ? "#a855f7" : "#22c55e" }}
                  />
                  {option.badge}
                </span>
              </div>
              <h3 style={{ marginBottom: 4 }}>{option.title}</h3>
              <p>{option.detail}</p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 16 }}>
                {option.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontSize: 10,
                      padding: "2px 6px",
                      borderRadius: 4,
                      background: "rgba(255,255,255,0.06)",
                      color: "#9ca3af",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <button
                type="button"
                className="artifacts-record-button"
                onClick={() => onStartRecording(option.preset)}
                style={{
                  background: option.type === "desktop" ? "#2e1065" : undefined,
                  borderColor: option.type === "desktop" ? "#7c3aed60" : undefined,
                  color: option.type === "desktop" ? "#e9d5ff" : undefined,
                }}
              >
                <span>Record Task</span>
                <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Saved / Pre-recorded Artifacts Table */}
      <section style={{ marginTop: 40 }}>
        <div className="artifacts-section-heading">
          <div>
            <h2>Recorded Workflow Artifacts</h2>
            <p>Previously demonstrated tasks ready to run or export to skills.</p>
          </div>
          <span>{filteredArtifacts.length} artifacts</span>
        </div>

        <div
          style={{
            background: "#111713",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af", background: "#0d130f" }}>
                <th style={{ padding: "12px 18px", fontWeight: 600 }}>Artifact Name</th>
                <th style={{ padding: "12px 18px", fontWeight: 600 }}>Surface Type</th>
                <th style={{ padding: "12px 18px", fontWeight: 600 }}>Target Scope</th>
                <th style={{ padding: "12px 18px", fontWeight: 600 }}>Steps</th>
                <th style={{ padding: "12px 18px", fontWeight: 600 }}>Status</th>
                <th style={{ padding: "12px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredArtifacts.map((art) => (
                <tr
                  key={art.id}
                  style={{
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                    color: "#f3f4f6",
                  }}
                >
                  <td style={{ padding: "14px 18px", fontWeight: 600 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span>{art.category === "browser" ? "🌐" : "🖥️"}</span>
                      <span>{art.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 600,
                        background: art.category === "browser" ? "rgba(59, 130, 246, 0.15)" : "rgba(168, 85, 247, 0.15)",
                        color: art.category === "browser" ? "#93c5fd" : "#d8b4fe",
                        border: art.category === "browser" ? "1px solid rgba(59, 130, 246, 0.3)" : "1px solid rgba(168, 85, 247, 0.3)",
                      }}
                    >
                      {art.category === "browser" ? "Browser App" : "Desktop App"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", color: "#9ca3af", fontFamily: "monospace", fontSize: 12 }}>
                    {art.target}
                  </td>
                  <td style={{ padding: "14px 18px", color: "#d1d5db" }}>{art.stepsCount} steps</td>
                  <td style={{ padding: "14px 18px" }}>
                    <span style={{ color: "#34d399", display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981" }} />
                      {art.status}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => onNavigate("My Workflows")}
                        style={{
                          background: "#1c251f",
                          border: "1px solid rgba(255,255,255,0.15)",
                          color: "#d1d5db",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("Skills & Memory")}
                        style={{
                          background: "#2e1065",
                          border: "1px solid rgba(168, 85, 247, 0.3)",
                          color: "#e9d5ff",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        Add to Skill ✨
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Explainer: From Recording to Reusable Workflow & Skills */}
      <section className="artifacts-next-step" style={{ marginTop: 36 }}>
        <div className="artifacts-next-icon" aria-hidden="true">
          ✳
        </div>
        <div>
          <h2>Privacy-First Recording & Skills Architecture</h2>
          <p>
            Whether capturing browser DOM events or desktop application UI trees, WhistleCode strictly
            redacts passwords, tokens, and clipboard data at capture time. Once recorded and verified,
            you can export your task skills directly to ChatGPT, Claude, and external agent runtimes.
          </p>
        </div>
        <button type="button" onClick={() => onNavigate("Teach a Task")}>
          How recording works <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  );
}
