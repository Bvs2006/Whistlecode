import React, { useEffect, useState, useRef } from "react";
import { api } from "../../api/client";
import type { AppSection, WorkflowDefinition, RunRecord } from "../../types";
import {
  Search,
  ArrowUpRight,
  PlusCircle,
  Bot,
  Radio,
  Globe,
  Monitor,
  Boxes,
  LayoutTemplate,
  GitBranch,
  MoreHorizontal,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PlayCircle,
  FileCode,
  Copy,
  Edit3,
  Trash2,
  FolderOpen,
  Send,
  Sparkles,
  ExternalLink,
  ChevronRight,
} from "lucide-react";

type Props = {
  onNavigate: (section: AppSection) => void;
  onSelectWorkflow: (workflow: WorkflowDefinition) => void;
  onAskGoal: (goal: string) => void;
};

// Connected application icons helper
const AppBadge: React.FC<{ name: string }> = ({ name }) => {
  const normalized = name.toLowerCase();
  let bg = "#212925";
  let color = "#F4F6F2";
  let letter = name[0]?.toUpperCase() || "A";

  if (normalized.includes("github")) {
    bg = "#24292e";
    color = "#F4F6F2";
    letter = "GH";
  } else if (normalized.includes("trello")) {
    bg = "#0052cc";
    color = "#FFFFFF";
    letter = "TR";
  } else if (normalized.includes("discord")) {
    bg = "#5865F2";
    color = "#FFFFFF";
    letter = "DC";
  } else if (normalized.includes("gmail") || normalized.includes("email")) {
    bg = "#EA4335";
    color = "#FFFFFF";
    letter = "GM";
  } else if (normalized.includes("sheet") || normalized.includes("google")) {
    bg = "#0F9D58";
    color = "#FFFFFF";
    letter = "GS";
  } else if (normalized.includes("slack")) {
    bg = "#4A154B";
    color = "#FFFFFF";
    letter = "SL";
  } else if (normalized.includes("stripe")) {
    bg = "#635BFF";
    color = "#FFFFFF";
    letter = "ST";
  }

  return (
    <span
      title={name}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 22,
        height: 22,
        borderRadius: 4,
        backgroundColor: bg,
        color: color,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "-0.5px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
      }}
    >
      {letter}
    </span>
  );
};

// Status indicator badge
const StatusBadge: React.FC<{ status: "active" | "completed" | "waiting" | "failed" | "draft" }> = ({ status }) => {
  const configs = {
    active: { label: "Active", bg: "rgba(197, 244, 103, 0.12)", border: "#C5F467", text: "#C5F467" },
    completed: { label: "Completed", bg: "rgba(74, 222, 128, 0.12)", border: "#4ADE80", text: "#4ADE80" },
    waiting: { label: "Awaiting approval", bg: "rgba(251, 191, 36, 0.12)", border: "#FBBF24", text: "#FBBF24" },
    failed: { label: "Failed", bg: "rgba(248, 113, 113, 0.12)", border: "#F87171", text: "#F87171" },
    draft: { label: "Draft", bg: "rgba(146, 156, 149, 0.12)", border: "#929C95", text: "#929C95" },
  };

  const current = configs[status] || configs.draft;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "2px 8px",
        borderRadius: 12,
        backgroundColor: current.bg,
        border: `1px solid ${current.border}`,
        color: current.text,
        fontSize: 11,
        fontWeight: 600,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          backgroundColor: current.border,
          boxShadow: `0 0 6px ${current.border}`,
        }}
      />
      {current.label}
    </span>
  );
};

// Fallback illustrative workflows if database is empty
const DEMO_WORKFLOWS: Array<{
  id: string;
  title: string;
  description: string;
  apps: string[];
  status: "active" | "completed" | "waiting" | "failed" | "draft";
  updatedAt: string;
  stepsCount: number;
  workflowDef: WorkflowDefinition;
}> = [
  {
    id: "demo-wf-1",
    title: "Project Task Manager",
    description: "Automate Trello sprint card creation and post deployment updates directly into Discord channels.",
    apps: ["Trello", "Discord"],
    status: "active",
    updatedAt: "10 mins ago",
    stepsCount: 3,
    workflowDef: {
      workflow_id: "wf_demo_task_mgr",
      title: "Project Task Manager",
      intent: "Automate Trello card creation and team notifications",
      allowed_origins: ["https://api.trello.com", "https://discord.com"],
      parameters: [{ name: "task_title", type: "string", description: "Card title", default_value: "Sprint Task", required: false }],
      steps: [
        { id: "s1", name: "Extract task metadata", action: "extract", args: {}, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "screen_read", value: "Metadata parsed" }], enabled: true },
        { id: "s2", name: "Create Trello card", action: "click", args: { selector: "#add-card-button" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "element_present", value: "Card created" }], enabled: true },
        { id: "s3", name: "Send notification to Discord", action: "tool_call", args: { url: "https://discord.com/api/webhooks" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "response_ok", value: "Notification sent" }], enabled: true },
      ],
      final_postconditions: [{ type: "task_completed", value: "Card created & team notified" }],
      version: 1,
      content_hash: "hash_trello_discord",
      change_summary: "Production sync",
    },
  },
  {
    id: "demo-wf-2",
    title: "Email Follow-up Automation",
    description: "Detect inbound customer inquiries in Gmail and generate personalized drafts with CRM context.",
    apps: ["Gmail", "Google Sheets"],
    status: "completed",
    updatedAt: "2 hours ago",
    stepsCount: 3,
    workflowDef: {
      workflow_id: "wf_demo_email",
      title: "Email Follow-up Automation",
      intent: "Parse inbox inquiries and compose draft responses",
      allowed_origins: ["https://mail.google.com"],
      parameters: [],
      steps: [
        { id: "s1", name: "Fetch unread customer emails", action: "extract", args: {}, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "emails_fetched", value: "Inbox read" }], enabled: true },
        { id: "s2", name: "Query CRM contact record", action: "tool_call", args: { url: "https://sheets.google.com" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "contact_found", value: "CRM matched" }], enabled: true },
        { id: "s3", name: "Compose draft reply", action: "type", args: { text: "Thank you for reaching out!" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "draft_saved", value: "Draft created" }], enabled: true },
      ],
      final_postconditions: [{ type: "draft_ready", value: "Draft email ready in Gmail" }],
      version: 1,
      content_hash: "hash_gmail",
      change_summary: "Automated triage",
    },
  },
  {
    id: "demo-wf-3",
    title: "GitHub Issue Manager",
    description: "Monitor GitHub repository issues, summarize logs, and alert engineering team via Slack channel.",
    apps: ["GitHub", "Slack"],
    status: "waiting",
    updatedAt: "Yesterday",
    stepsCount: 3,
    workflowDef: {
      workflow_id: "wf_demo_github",
      title: "GitHub Issue Manager",
      intent: "Triage incoming GitHub bugs and notify triage team",
      allowed_origins: ["https://api.github.com"],
      parameters: [],
      steps: [
        { id: "s1", name: "Fetch new bug reports", action: "tool_call", args: { repo: "whistlecode/core" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "issues_fetched", value: "Issues loaded" }], enabled: true },
        { id: "s2", name: "Label issue priority", action: "click", args: { selector: ".label-select" }, risk: "low", requires_confirmation: true, idempotent: true, preconditions: [], postconditions: [{ type: "label_applied", value: "Triage label set" }], enabled: true },
        { id: "s3", name: "Post triage summary to Slack", action: "tool_call", args: { channel: "#bugs" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "slack_notified", value: "Alert posted" }], enabled: true },
      ],
      final_postconditions: [{ type: "issues_triaged", value: "Labels applied & Slack alerted" }],
      version: 2,
      content_hash: "hash_github",
      change_summary: "v2 triage heuristics",
    },
  },
  {
    id: "demo-wf-4",
    title: "Research Assistant",
    description: "Scan web sources, extract structured data tables, and append findings to central Google Sheets.",
    apps: ["Google Sheets"],
    status: "active",
    updatedAt: "2 days ago",
    stepsCount: 3,
    workflowDef: {
      workflow_id: "wf_demo_research",
      title: "Research Assistant",
      intent: "Web research and data extraction pipeline",
      allowed_origins: ["https://docs.google.com"],
      parameters: [],
      steps: [
        { id: "s1", name: "Gather web articles", action: "extract", args: {}, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "articles_gathered", value: "Articles read" }], enabled: true },
        { id: "s2", name: "Extract structured metrics", action: "type", args: {}, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "data_structured", value: "Tables generated" }], enabled: true },
        { id: "s3", name: "Append rows to Google Sheet", action: "tool_call", args: { spreadsheet_id: "research_master" }, risk: "low", requires_confirmation: false, idempotent: true, preconditions: [], postconditions: [{ type: "sheet_updated", value: "Rows appended" }], enabled: true },
      ],
      final_postconditions: [{ type: "research_appended", value: "New rows added with source links" }],
      version: 1,
      content_hash: "hash_research",
      change_summary: "Initial extraction template",
    },
  },
];

export const OverviewView: React.FC<Props> = ({ onNavigate, onSelectWorkflow, onAskGoal }) => {
  const [goal, setGoal] = useState("");
  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "templates">("home");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ id: string; currentTitle: string } | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadWorkflows = async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, runResult] = await Promise.all([
        api.listWorkflows(),
        api.listRuns(6),
      ]);
      const list = (result.workflows || []).map((item: any) => item.latest_data).filter(Boolean);
      setWorkflows(list);
      setRuns(runResult.runs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your saved workflows.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkflows();
  }, []);

  // Close menus on click outside
  useEffect(() => {
    const handleDocumentClick = () => setActiveMenuId(null);
    window.addEventListener("click", handleDocumentClick);
    return () => window.removeEventListener("click", handleDocumentClick);
  }, []);

  const handleGoalSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = goal.trim();
    if (!trimmed || isSubmitting) return;

    setIsSubmitting(true);
    onAskGoal(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGoalSubmit();
    }
  };

  const handleExamplePromptClick = (promptText: string) => {
    setGoal(promptText);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // Card Menu Actions
  const handleOpenWorkflow = (wf: WorkflowDefinition) => {
    onSelectWorkflow(wf);
    onNavigate("Workflows");
  };

  const handleDuplicateWorkflow = async (wf: WorkflowDefinition) => {
    try {
      const copy: WorkflowDefinition = {
        ...wf,
        workflow_id: `wf_${crypto.randomUUID()}`,
        title: `${wf.title} (Copy)`,
        version: 1,
      };
      await api.saveWorkflow(copy);
      await loadWorkflows();
    } catch {
      // Local fallback
      setWorkflows((prev) => [
        {
          ...wf,
          workflow_id: `wf_${crypto.randomUUID()}`,
          title: `${wf.title} (Copy)`,
        },
        ...prev,
      ]);
    }
  };

  const handleRenameWorkflow = async (wfId: string, updatedTitle: string) => {
    if (!updatedTitle.trim()) return;
    try {
      const existing = workflows.find((w) => w.workflow_id === wfId);
      if (existing) {
        const updated = { ...existing, title: updatedTitle.trim() };
        await api.saveWorkflow(updated);
        await loadWorkflows();
      }
    } catch {
      setWorkflows((prev) =>
        prev.map((w) => (w.workflow_id === wfId ? { ...w, title: updatedTitle.trim() } : w))
      );
    } finally {
      setRenameTarget(null);
      setNewTitle("");
    }
  };

  const handleDeleteWorkflow = async (wfId: string) => {
    try {
      await api.deleteWorkflow(wfId);
      await loadWorkflows();
    } catch {
      setWorkflows((prev) => prev.filter((w) => w.workflow_id !== wfId));
    } finally {
      setDeleteConfirmId(null);
    }
  };

  // Example prompt pills
  const examplePrompts = [
    "Create a Trello card for my project.",
    "Summarize my recent emails.",
    "Find GitHub issues assigned to me.",
    "Organize my research into Google Sheets.",
  ];

  // Quick Action category buttons
  const quickActions = [
    {
      id: "create-workflow",
      label: "Create Workflow",
      description: "Start from scratch",
      icon: PlusCircle,
      action: () => onNavigate("Workflows"),
    },
    {
      id: "ai-agent",
      label: "AI Agent",
      description: "Create an autonomous agent",
      icon: Bot,
      action: () => onNavigate("Agents"),
    },
    {
      id: "record-workflow",
      label: "Record Workflow",
      description: "Record task demo",
      icon: Radio,
      action: () => onNavigate("Teach a Task"),
    },
    {
      id: "browser-automation",
      label: "Browser Automation",
      description: "Web apps & SaaS tools",
      icon: Globe,
      action: () => onNavigate("Artifacts"),
    },
    {
      id: "desktop-automation",
      label: "Desktop Automation",
      description: "Native GUI & CLI tasks",
      icon: Monitor,
      action: () => onNavigate("Artifacts"),
    },
    {
      id: "integrations",
      label: "Integrations",
      description: "Connect apps & APIs",
      icon: Boxes,
      action: () => onNavigate("Integrations"),
    },
    {
      id: "templates",
      label: "Templates",
      description: "Browse curated recipes",
      icon: LayoutTemplate,
      action: () => onNavigate("Templates"),
    },
    {
      id: "workflow-builder",
      label: "Workflow Builder",
      description: "Visual node editor",
      icon: GitBranch,
      action: () => onNavigate("Workflows"),
    },
    {
      id: "more",
      label: "More",
      description: "Audit & settings",
      icon: MoreHorizontal,
      action: () => onNavigate("Activity"),
    },
  ];

  // Combine backend workflows with demo cards if database has fewer than 2
  const displayWorkflows = workflows.length > 0
    ? workflows.map((w, idx) => ({
        id: w.workflow_id,
        title: w.title,
        description: w.intent || "Configured workflow with verification criteria.",
        apps: w.allowed_origins.map((o) => {
          if (o.includes("github")) return "GitHub";
          if (o.includes("trello")) return "Trello";
          if (o.includes("discord")) return "Discord";
          if (o.includes("google") || o.includes("sheets")) return "Google Sheets";
          if (o.includes("mail")) return "Gmail";
          if (o.includes("slack")) return "Slack";
          return "Web App";
        }),
        status: (idx === 0 ? "active" : idx === 1 ? "completed" : "draft") as any,
        updatedAt: `v${w.version} · Updated`,
        stepsCount: w.steps?.length || 0,
        workflowDef: w,
      }))
    : DEMO_WORKFLOWS;

  return (
    <div
      style={{
        backgroundColor: "#101312",
        color: "#F4F6F2",
        minHeight: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "24px 32px 56px",
        boxSizing: "border-box",
        maxWidth: 1280,
        margin: "0 auto",
        width: "100%",
      }}
    >
      {/* 1. HERO SECTION */}
      <section
        style={{
          textAlign: "center",
          maxWidth: 820,
          margin: "0 auto 22px",
          width: "100%",
        }}
      >
        <h1
          style={{
            fontSize: "clamp(28px, 4vw, 42px)",
            fontWeight: 800,
            color: "#F4F6F2",
            letterSpacing: "-0.8px",
            lineHeight: 1.15,
            marginBottom: 12,
          }}
        >
          What would you like to automate today?
        </h1>
        <p
          style={{
            fontSize: "clamp(14px, 1.5vw, 16px)",
            color: "#929C95",
            lineHeight: 1.5,
            margin: "0 auto",
            maxWidth: 620,
          }}
        >
          Describe your task. Your AI agents will plan, execute, and verify it across your connected applications.
        </p>

        {/* Home / Templates Pill Switcher (Canva-inspired) */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 6px",
            backgroundColor: "#191F1C",
            borderRadius: 24,
            border: "1px solid #303A34",
            marginTop: 20,
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            style={{
              padding: "6px 18px",
              borderRadius: 20,
              border: activeTab === "home" ? "1px solid #C5F467" : "1px solid transparent",
              backgroundColor: activeTab === "home" ? "rgba(197, 244, 103, 0.15)" : "transparent",
              color: activeTab === "home" ? "#C5F467" : "#929C95",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate("Templates")}
            style={{
              padding: "6px 18px",
              borderRadius: 20,
              border: "1px solid transparent",
              backgroundColor: "transparent",
              color: "#929C95",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#F4F6F2";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "#929C95";
            }}
          >
            Templates
          </button>
        </div>
      </section>

      {/* 2. NATURAL LANGUAGE TASK INPUT (MAIN CENTERPIECE) */}
      <section
        style={{
          maxWidth: 860,
          margin: "0 auto 36px",
          width: "100%",
        }}
      >
        <form
          onSubmit={handleGoalSubmit}
          style={{
            position: "relative",
            backgroundColor: "#191F1C",
            borderRadius: 16,
            border: "1px solid #303A34",
            padding: "16px 20px 14px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
            transition: "border-color 0.2s, box-shadow 0.2s",
          }}
          onFocusCapture={(e) => {
            e.currentTarget.style.borderColor = "#C5F467";
            e.currentTarget.style.boxShadow = "0 0 20px rgba(197, 244, 103, 0.2)";
          }}
          onBlurCapture={(e) => {
            e.currentTarget.style.borderColor = "#303A34";
            e.currentTarget.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.4)";
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <Search
              size={20}
              style={{
                color: "#929C95",
                marginTop: 4,
                flexShrink: 0,
              }}
            />
            <textarea
              ref={textareaRef}
              className="wc-hero-prompt-textarea"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask WHISTLECODE to do something... e.g. Create a Trello card for my new project and notify my team on Discord."
              rows={3}
              style={{
                width: "100%",
                background: "transparent",
                border: "none",
                outline: "none",
                color: "#F4F6F2",
                fontSize: 15,
                lineHeight: 1.5,
                resize: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          {/* Input Footer: Submit Button & Keyboard Hint */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 12,
              marginTop: 8,
              borderTop: "1px solid #252D28",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#66726A", fontSize: 12 }}>
              <span>Press <strong style={{ color: "#929C95" }}>Enter ↵</strong> to delegate</span>
              <span>•</span>
              <span><strong style={{ color: "#929C95" }}>Shift + Enter</strong> for new line</span>
            </div>

            <button
              type="submit"
              disabled={!goal.trim() || isSubmitting}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 18px",
                borderRadius: 8,
                backgroundColor: !goal.trim() || isSubmitting ? "#212925" : "#C5F467",
                color: !goal.trim() || isSubmitting ? "#66726A" : "#101312",
                border: "none",
                fontSize: 13,
                fontWeight: 700,
                cursor: !goal.trim() || isSubmitting ? "not-allowed" : "pointer",
                transition: "all 0.15s ease",
              }}
              onMouseEnter={(e) => {
                if (goal.trim() && !isSubmitting) {
                  e.currentTarget.style.backgroundColor = "#D5FF8A";
                }
              }}
              onMouseLeave={(e) => {
                if (goal.trim() && !isSubmitting) {
                  e.currentTarget.style.backgroundColor = "#C5F467";
                }
              }}
            >
              <span>{isSubmitting ? "Planning..." : "Delegate Task"}</span>
              <Send size={14} />
            </button>
          </div>
        </form>

        {/* Example Prompt Chips */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            marginTop: 14,
            padding: "0 4px",
          }}
        >
          <span style={{ fontSize: 12, color: "#66726A", display: "flex", alignItems: "center", gap: 4 }}>
            <Sparkles size={12} color="#C5F467" /> Examples:
          </span>
          {examplePrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleExamplePromptClick(prompt)}
              style={{
                background: "#141816",
                border: "1px solid #252D28",
                color: "#929C95",
                padding: "5px 12px",
                borderRadius: 16,
                fontSize: 12,
                cursor: "pointer",
                transition: "all 0.15s ease",
                textAlign: "left",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#191F1C";
                e.currentTarget.style.borderColor = "#C5F467";
                e.currentTarget.style.color = "#F4F6F2";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#141816";
                e.currentTarget.style.borderColor = "#252D28";
                e.currentTarget.style.color = "#929C95";
              }}
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      {/* 3. HORIZONTAL QUICK-ACTION CATEGORY SHORTCUTS */}
      <section style={{ marginBottom: 36 }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            gap: 14,
            overflowX: "auto",
            padding: "8px 4px 12px",
            scrollbarWidth: "thin",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.action}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  minWidth: 88,
                  flex: "0 0 auto",
                  padding: "4px",
                  group: "action-button",
                } as any}
              >
                {/* Square Icon Container */}
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 14,
                    backgroundColor: "#191F1C",
                    border: "1px solid #303A34",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#C5F467",
                    marginBottom: 8,
                    boxShadow: "0 4px 14px rgba(0, 0, 0, 0.25)",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#212925";
                    e.currentTarget.style.borderColor = "#C5F467";
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 6px 18px rgba(197, 244, 103, 0.15)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#191F1C";
                    e.currentTarget.style.borderColor = "#303A34";
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 4px 14px rgba(0, 0, 0, 0.25)";
                  }}
                >
                  <Icon size={24} />
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "#929C95",
                    textAlign: "center",
                    lineHeight: 1.25,
                    maxWidth: 84,
                  }}
                >
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. RECENT WORKFLOWS SECTION: "Continue where you left off" */}
      <section>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <div>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#F4F6F2",
                letterSpacing: "-0.4px",
                margin: 0,
              }}
            >
              Continue where you left off
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#929C95" }}>
              Saved automation projects and recent task executions.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("Workflows")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              background: "transparent",
              border: "none",
              color: "#C5F467",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              padding: "6px 10px",
              borderRadius: 6,
              transition: "background-color 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#191F1C";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            <span>See all</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Workflow Cards Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 20,
          }}
        >
          {displayWorkflows.map((item) => (
            <div
              key={item.id}
              style={{
                backgroundColor: "#191F1C",
                border: "1px solid #303A34",
                borderRadius: 14,
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                position: "relative",
                transition: "all 0.2s ease",
                cursor: "pointer",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.2)",
              }}
              onClick={() => handleOpenWorkflow(item.workflowDef)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#44524A";
                e.currentTarget.style.backgroundColor = "#1E2622";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.35)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#303A34";
                e.currentTarget.style.backgroundColor = "#191F1C";
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.2)";
              }}
            >
              {/* Card Header: Apps & 3-dot Menu */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {item.apps.length > 0 ? (
                    item.apps.map((app) => <AppBadge key={app} name={app} />)
                  ) : (
                    <AppBadge name="Whistle" />
                  )}
                </div>

                <div style={{ position: "relative" }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuId((prev) => (prev === item.id ? null : item.id));
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#929C95",
                      cursor: "pointer",
                      padding: 4,
                      borderRadius: 4,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#F4F6F2")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "#929C95")}
                    title="Workflow actions"
                  >
                    <MoreHorizontal size={18} />
                  </button>

                  {/* Dropdown Menu */}
                  {activeMenuId === item.id && (
                    <div
                      style={{
                        position: "absolute",
                        right: 0,
                        top: 26,
                        backgroundColor: "#212925",
                        border: "1px solid #303A34",
                        borderRadius: 8,
                        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
                        width: 160,
                        zIndex: 100,
                        padding: "4px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenWorkflow(item.workflowDef);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 6,
                          background: "transparent",
                          border: "none",
                          color: "#F4F6F2",
                          fontSize: 12,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#2B3530")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <FolderOpen size={14} color="#C5F467" /> Open
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenWorkflow(item.workflowDef);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 6,
                          background: "transparent",
                          border: "none",
                          color: "#F4F6F2",
                          fontSize: 12,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#2B3530")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <Edit3 size={14} /> Edit
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateWorkflow(item.workflowDef);
                          setActiveMenuId(null);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 6,
                          background: "transparent",
                          border: "none",
                          color: "#F4F6F2",
                          fontSize: 12,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#2B3530")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <Copy size={14} /> Duplicate
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenameTarget({ id: item.id, currentTitle: item.title });
                          setNewTitle(item.title);
                          setActiveMenuId(null);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 6,
                          background: "transparent",
                          border: "none",
                          color: "#F4F6F2",
                          fontSize: 12,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#2B3530")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <FileCode size={14} /> Rename
                      </button>

                      <div style={{ height: 1, backgroundColor: "#303A34", margin: "2px 0" }} />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirmId(item.id);
                          setActiveMenuId(null);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 6,
                          background: "transparent",
                          border: "none",
                          color: "#F87171",
                          fontSize: 12,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 113, 113, 0.15)")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Title & Description */}
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#F4F6F2",
                  margin: "0 0 6px",
                  lineHeight: 1.3,
                }}
              >
                {item.title}
              </h3>

              <p
                style={{
                  fontSize: 13,
                  color: "#929C95",
                  margin: "0 0 16px",
                  lineHeight: 1.45,
                  flex: 1,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {item.description}
              </p>

              {/* Card Footer: Status & Metadata */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: 12,
                  borderTop: "1px solid #252D28",
                  fontSize: 12,
                }}
              >
                <StatusBadge status={item.status} />

                <span style={{ color: "#66726A" }}>
                  {item.stepsCount} {item.stepsCount === 1 ? "step" : "steps"} · {item.updatedAt}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RENAME MODAL DIALOG */}
      {renameTarget && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            backdropFilter: "blur(4px)",
          }}
          onClick={() => setRenameTarget(null)}
        >
          <div
            style={{
              backgroundColor: "#191F1C",
              border: "1px solid #303A34",
              borderRadius: 14,
              padding: 24,
              maxWidth: 420,
              width: "90%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, color: "#F4F6F2" }}>Rename Workflow</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#929C95" }}>
              Enter a descriptive name for this workflow.
            </p>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: 8,
                backgroundColor: "#212925",
                border: "1px solid #303A34",
                color: "#F4F6F2",
                fontSize: 14,
                marginBottom: 20,
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#C5F467")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "#303A34")}
              autoFocus
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "transparent",
                  border: "1px solid #303A34",
                  color: "#929C95",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleRenameWorkflow(renameTarget.id, newTitle)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "#C5F467",
                  border: "none",
                  color: "#101312",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {deleteConfirmId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            backdropFilter: "blur(4px)",
          }}
          onClick={() => setDeleteConfirmId(null)}
        >
          <div
            style={{
              backgroundColor: "#191F1C",
              border: "1px solid #F87171",
              borderRadius: 14,
              padding: 24,
              maxWidth: 420,
              width: "90%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, color: "#F87171", display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle size={20} /> Delete Workflow?
            </h3>
            <p style={{ margin: "0 0 20px", fontSize: 13, color: "#929C95", lineHeight: 1.5 }}>
              Are you sure you want to delete this workflow? This action will remove its execution history and cannot be undone.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "transparent",
                  border: "1px solid #303A34",
                  color: "#929C95",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Keep Workflow
              </button>
              <button
                type="button"
                onClick={() => handleDeleteWorkflow(deleteConfirmId)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "#F87171",
                  border: "none",
                  color: "#FFFFFF",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OverviewView;
