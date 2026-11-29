import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";
import { WorkflowGraph } from "../editor/WorkflowGraph";
import type { AppSection, WorkflowDefinition } from "../../types";
import {
  Save,
  ShieldCheck,
  Search,
  Copy,
  FolderOpen,
  RefreshCw,
  AlertTriangle,
  GitBranch,
  ArrowRight,
  X,
} from "lucide-react";

type Props = {
  workflow: WorkflowDefinition;
  onWorkflowSaved: (workflow: WorkflowDefinition) => void;
  onNavigateToPreview: () => void;
  onNavigate?: (section: AppSection) => void;
};

export const WorkflowBuilderView: React.FC<Props> = ({ workflow, onWorkflowSaved, onNavigateToPreview }) => {
  const [draft, setDraft] = useState(workflow);
  const [saved, setSaved] = useState<WorkflowDefinition[]>([]);
  const [tab, setTab] = useState<"editor" | "library">("editor");
  const [search, setSearch] = useState("");
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(workflow);
  }, [workflow]);

  useEffect(() => { void loadSaved(); }, []);

  const loadSaved = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.listWorkflows();
      setSaved((response.workflows || []).map((item: any) => item.latest_data).filter(Boolean));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load saved workflows.");
    } finally { setLoading(false); }
  };

  const updateDraft = (patch: Partial<WorkflowDefinition>) => {
    setDraft((current) => ({ ...current, ...patch, content_hash: "" }));
    setDirty(true);
    setNotice(null);
  };

  const filtered = useMemo(() => saved.filter((item) =>
    `${item.title} ${item.intent}`.toLowerCase().includes(search.trim().toLowerCase())), [saved, search]);

  const handleSave = async () => {
    if (!draft.title.trim() || !draft.intent.trim()) {
      setError("Add a workflow title and goal before saving.");
      return;
    }
    setSaving(true); setError(null); setNotice(null);
    try {
      const persisted = saved.find((item) => item.workflow_id === draft.workflow_id);
      const needsNewVersion = Boolean(persisted && (dirty || !draft.content_hash || persisted.content_hash !== draft.content_hash));
      const alreadyProposedNextVersion = Boolean(persisted && draft.version === persisted.version + 1 && draft.parent_version === persisted.version);
      const candidate = {
        ...draft,
        title: draft.title.trim(),
        intent: draft.intent.trim(),
        version: needsNewVersion && !alreadyProposedNextVersion ? draft.version + 1 : draft.version,
        parent_version: needsNewVersion && !alreadyProposedNextVersion ? draft.version : draft.parent_version,
        change_summary: needsNewVersion ? draft.change_summary || "User reviewed workflow edits" : draft.change_summary,
      };
      const response = await api.saveWorkflow(candidate);
      const stored = response.workflow as WorkflowDefinition;
      setDraft(stored); setDirty(false); setNotice(`Saved version ${stored.version}.`);
      setSaved((current) => [stored, ...current.filter((item) => item.workflow_id !== stored.workflow_id)]);
      onWorkflowSaved(stored);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save workflow.");
    } finally { setSaving(false); }
  };

  const openWorkflow = (next: WorkflowDefinition) => {
    setDraft(next); setDirty(false); setError(null); setNotice(null); setTab("editor"); onWorkflowSaved(next);
  };

  const duplicateWorkflow = (source: WorkflowDefinition) => {
    const duplicate = {
      ...source,
      workflow_id: `wf_${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}`,
      title: `Copy of ${source.title}`,
      version: 1,
      content_hash: "",
      parent_version: undefined,
      change_summary: "Copied from a saved workflow",
    };
    setDraft(duplicate); setDirty(true); setTab("editor"); setNotice("Copy created as an unsaved draft.");
  };

  const handleReviewPermissions = () => {
    const reviewedPlan = { ...draft, content_hash: "" };
    onWorkflowSaved(reviewedPlan);
    onNavigateToPreview();
  };

  const canSave = !saving && !loading && draft.steps.some((step) => step.enabled);

  return (
    <section
      style={{
        backgroundColor: "#F6F6F3",
        color: "#141413",
        minHeight: "100%",
        padding: "28px 32px 56px",
        maxWidth: 1200,
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <header
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        <div>
          <span
            style={{
              display: "inline-block",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.8px",
              color: "#141413",
              textTransform: "uppercase",
              fontFamily: "var(--wc-font-mono, monospace)",
              marginBottom: 6,
            }}
          >
            WORKFLOW STUDIO
          </span>
          <h1
            style={{
              margin: 0,
              fontSize: 26,
              fontWeight: 700,
              color: "#141413",
              letterSpacing: "-0.5px",
              lineHeight: 1.2,
            }}
          >
            {tab === "editor" ? (draft.title || "Untitled workflow") : "Saved workflows"}
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "#5A5A54" }}>
            {tab === "editor"
              ? "Edit the plan and choose which websites it may visit."
              : "Your saved workflows and previous versions."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              padding: "5px 12px",
              borderRadius: 16,
              backgroundColor: dirty ? "#FEF3C7" : "#FFFFFF",
              border: `1px solid ${dirty ? "#FCD34D" : "#E4E4DC"}`,
              color: dirty ? "#B45309" : "#141413",
              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
            }}
          >
            {dirty ? "Unsaved changes" : notice || `Version ${draft.version}`}
          </span>

          {tab === "editor" && (
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={!canSave}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "9px 20px",
                borderRadius: 9999,
                backgroundColor: canSave ? "#141413" : "#E4E4DC",
                color: canSave ? "#FFFFFF" : "#8A8A82",
                border: "none",
                fontSize: 13,
                fontWeight: 600,
                cursor: canSave ? "pointer" : "not-allowed",
                transition: "background-color 0.15s ease",
              }}
            >
              <Save size={14} />
              <span>{saving ? "Saving…" : loading ? "Loading…" : "Save version"}</span>
            </button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <nav
        aria-label="Workflow studio"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          borderBottom: "1px solid #E4E4DC",
          marginBottom: 22,
        }}
      >
        <button
          type="button"
          onClick={() => setTab("editor")}
          style={{
            padding: "10px 16px",
            background: "transparent",
            border: "none",
            borderBottom: tab === "editor" ? "2px solid #141413" : "2px solid transparent",
            color: tab === "editor" ? "#141413" : "#5A5A54",
            fontSize: 13.5,
            fontWeight: tab === "editor" ? 600 : 500,
            cursor: "pointer",
            marginBottom: -1,
          }}
        >
          Plan editor
        </button>
        <button
          type="button"
          onClick={() => setTab("library")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 16px",
            background: "transparent",
            border: "none",
            borderBottom: tab === "library" ? "2px solid #141413" : "2px solid transparent",
            color: tab === "library" ? "#141413" : "#5A5A54",
            fontSize: 13.5,
            fontWeight: tab === "library" ? 600 : 500,
            cursor: "pointer",
            marginBottom: -1,
          }}
        >
          <span>Saved workflows</span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "1px 7px",
              borderRadius: 10,
              backgroundColor: tab === "library" ? "#141413" : "#F1F1ED",
              color: tab === "library" ? "#FFFFFF" : "#5A5A54",
              border: "1px solid #E4E4DC",
            }}
          >
            {saved.length}
          </span>
        </button>
      </nav>

      {error && (
        <div
          role="alert"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "12px 16px",
            borderRadius: 10,
            backgroundColor: "rgba(248, 113, 113, 0.1)",
            border: "1px solid rgba(248, 113, 113, 0.4)",
            color: "#F87171",
            fontSize: 13,
            marginBottom: 18,
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            style={{ background: "transparent", border: "none", color: "#F87171", cursor: "pointer", padding: 4 }}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {tab === "editor" ? (
        <>
          {draft.change_summary?.startsWith("Prepared from your recording because a complete draft could not be returned") && (
            <div
              role="status"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                margin: "0 0 18px",
                padding: "12px 16px",
                border: "1px solid rgba(251, 191, 36, 0.35)",
                borderRadius: 10,
                backgroundColor: "rgba(251, 191, 36, 0.08)",
                color: "#FBBF24",
                fontSize: 13,
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>This draft is based on your captured steps. Review every target, value, and action before approving it.</span>
            </div>
          )}

          {/* Metadata Form Card */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E4DC",
              borderRadius: 14,
              padding: "20px 22px",
              marginBottom: 20,
              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 16,
                marginBottom: 16,
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: "#141413",
                    marginBottom: 7,
                  }}
                >
                  Workflow name
                </label>
                <input
                  value={draft.title}
                  onChange={(event) => updateDraft({ title: event.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 13px",
                    borderRadius: 8,
                    backgroundColor: "#F1F1ED",
                    border: "1px solid #E4E4DC",
                    color: "#141413",
                    fontSize: 13.5,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: "#141413",
                    marginBottom: 7,
                  }}
                >
                  Goal
                </label>
                <input
                  value={draft.intent}
                  onChange={(event) => updateDraft({ intent: event.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 13px",
                    borderRadius: 8,
                    backgroundColor: "#F1F1ED",
                    border: "1px solid #E4E4DC",
                    color: "#141413",
                    fontSize: 13.5,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#141413",
                  marginBottom: 7,
                }}
              >
                Allowed websites
              </label>
              <textarea
                rows={2}
                value={draft.allowed_origins.join("\n")}
                onChange={(event) =>
                  updateDraft({
                    allowed_origins: event.target.value
                      .split(/[\n,]/)
                      .map((origin) => origin.trim())
                      .filter(Boolean),
                  })
                }
                placeholder={"https://app.example.com\nOne origin per line"}
                style={{
                  width: "100%",
                  padding: "10px 13px",
                  borderRadius: 8,
                  backgroundColor: "#F1F1ED",
                  border: "1px solid #E4E4DC",
                  color: "#141413",
                  fontSize: 13.5,
                  resize: "vertical",
                  boxSizing: "border-box",
                }}
              />
              <small style={{ display: "block", marginTop: 6, fontSize: 12, color: "#5A5A54" }}>
                Use only websites you have reviewed. Approval will be limited to this list.
              </small>
            </div>
          </div>

          <WorkflowGraph
            workflow={draft}
            onWorkflowChange={(updated) =>
              updateDraft({ steps: updated.steps, final_postconditions: updated.final_postconditions })
            }
          />

          <footer
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 14,
              marginTop: 20,
              padding: "16px 20px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E4DC",
              borderRadius: 12,
              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
            }}
          >
            <span style={{ fontSize: 13, color: "#5A5A54" }}>
              Saving edits creates a new version and clears approval for the previous version.
            </span>
            <button
              type="button"
              onClick={handleReviewPermissions}
              disabled={!draft.steps.some((step) => step.enabled)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 22px",
                borderRadius: 9999,
                backgroundColor: draft.steps.some((step) => step.enabled) ? "#141413" : "#E4E4DC",
                color: draft.steps.some((step) => step.enabled) ? "#FFFFFF" : "#8A8A82",
                border: "none",
                fontSize: 13.5,
                fontWeight: 600,
                cursor: draft.steps.some((step) => step.enabled) ? "pointer" : "not-allowed",
              }}
            >
              <ShieldCheck size={16} />
              <span>Review permissions</span>
              <ArrowRight size={15} />
            </button>
          </footer>
        </>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Search Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 16px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E4DC",
              borderRadius: 9999,
              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
            }}
          >
            <Search size={16} color="#8A8A82" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search saved workflows"
              style={{
                flex: 1,
                padding: "11px 0",
                background: "transparent",
                border: "none",
                outline: "none",
                color: "#141413",
                fontSize: 13.5,
              }}
            />
          </div>

          {loading ? (
            <div style={{ padding: 32, textAlign: "center", color: "#5A5A54", fontSize: 13.5 }}>
              Loading saved workflows…
            </div>
          ) : filtered.length === 0 ? (
            <div
              style={{
                padding: "36px 24px",
                textAlign: "center",
                backgroundColor: "#FFFFFF",
                border: "1px dashed #E4E4DC",
                borderRadius: 12,
              }}
            >
              <b style={{ display: "block", color: "#141413", fontSize: 15, marginBottom: 6 }}>
                {saved.length ? "No workflows match that search." : "No saved workflows yet."}
              </b>
              <p style={{ margin: 0, color: "#5A5A54", fontSize: 13 }}>
                Save a reviewed plan from the editor to build your library.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filtered.map((item) => (
                <article
                  key={item.workflow_id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    flexWrap: "wrap",
                    padding: "16px 20px",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E4E4DC",
                    borderRadius: 12,
                    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14, flex: 1, minWidth: 240 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 9,
                        backgroundColor: "#F1F1ED",
                        border: "1px solid #E4E4DC",
                        color: "#141413",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <GitBranch size={17} />
                    </span>
                    <div>
                      <b style={{ display: "block", fontSize: 15, color: "#141413", marginBottom: 4 }}>
                        {item.title}
                      </b>
                      <p style={{ margin: "0 0 6px", fontSize: 13, color: "#5A5A54", lineHeight: 1.4 }}>
                        {item.intent}
                      </p>
                      <small style={{ fontSize: 12, color: "#8A8A82" }}>
                        {item.steps.filter((step) => step.enabled).length} enabled steps · v{item.version} ·{" "}
                        {item.allowed_origins.length ? item.allowed_origins.join(", ") : "No websites allowed"}
                      </small>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => openWorkflow(item)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "8px 16px",
                        borderRadius: 9999,
                        backgroundColor: "#141413",
                        color: "#FFFFFF",
                        border: "none",
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <FolderOpen size={14} /> Open
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateWorkflow(item)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "8px 16px",
                        borderRadius: 9999,
                        backgroundColor: "#FFFFFF",
                        color: "#141413",
                        border: "1px solid #E4E4DC",
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <Copy size={14} /> Duplicate
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => void loadSaved()}
              disabled={loading}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "9px 18px",
                borderRadius: 9999,
                backgroundColor: "#FFFFFF",
                color: "#141413",
                border: "1px solid #E4E4DC",
                fontSize: 13,
                fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
              }}
            >
              <RefreshCw size={14} /> Refresh library
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
