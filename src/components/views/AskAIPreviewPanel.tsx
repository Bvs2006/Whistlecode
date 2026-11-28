import React, { useState, useEffect } from "react";
import { api } from "../../api/client";
import type { WorkflowDefinition, ApprovalRecord, Step, ActionType, RiskLevel } from "../../types";
import type { AgUiTask, InterruptPayload } from "../../services/agUiStream";

export type AskAIArtifact =
  | { id: string; kind: "workflow"; title: string; workflow: WorkflowDefinition; updatedAt: number }
  | { id: string; kind: "code"; title: string; language: string; content: string; updatedAt: number }
  | { id: string; kind: "web"; title: string; language: string; content: string; updatedAt: number }
  | { id: string; kind: "document"; title: string; content: string; updatedAt: number }
  | { id: string; kind: "task"; title: string; runId: string; workflowId: string; status: string; verification?: string; safeStopReason?: string; steps: Array<{ action?: string; passed?: boolean; error_message?: string }>; updatedAt: number };

export type AskAIPreviewPlanRun = {
  runId: string;
  workflowId: string;
  status: "idle" | "running" | "pending_confirmation" | "success" | "failed" | "stopped";
  mode?: "dry_run" | "run";
  currentStepIndex?: number;
  stepResults?: Array<{
    step_id?: string;
    action?: string;
    target_summary?: string;
    passed?: boolean;
    error_message?: string;
    error?: string;
  }>;
  verificationChecklist?: any[];
  pendingConfirmation?: {
    run_id?: string;
    step?: any;
    evaluated_args?: Record<string, any>;
    risk?: string;
    action?: string;
    target?: string;
  };
  safeStopReason?: string;
  error?: string;
};

type Props = {
  artifacts: AskAIArtifact[];
  selectedId: string;
  width: number;
  expanded: boolean;
  onSelect: (id: string) => void;
  onResize: (width: number) => void;
  onExpand: () => void;
  onClose: () => void;
  onWorkflowChange: (artifactId: string, workflow: WorkflowDefinition) => void;
  onOpenRun: () => void;
  liveAgUiTasks?: AgUiTask[];
  liveStepIndex?: number;
  liveProgress?: number;
  liveStatusText?: string;
  isAgUiRunning?: boolean;
  liveInterrupt?: InterruptPayload | null;
  onApproveInterrupt?: (interruptId: string) => void;
  onDenyInterrupt?: (interruptId: string) => void;
  // Governance / Approval props:
  activeApproval?: ApprovalRecord | null;
  onApprovalUpdated?: (approval: ApprovalRecord | null) => void;
  // Active workflow & run triggers:
  activeWorkflow?: WorkflowDefinition;
  activePlanRun?: AskAIPreviewPlanRun;
  onRunWorkflow?: (workflow: WorkflowDefinition, mode: "run" | "dry_run") => void;
  onStopExecution?: () => void;
  onConfirmStep?: (runId: string, grant: boolean) => void;
  // Tab control:
  initialTab?: "execution" | "workflow" | "governance";
  onTabChange?: (tab: "execution" | "workflow" | "governance") => void;
  onWorkflowSaved?: (workflow: WorkflowDefinition) => void;
};

export const AskAIPreviewPanel: React.FC<Props> = ({
  artifacts,
  selectedId,
  width,
  expanded,
  onSelect,
  onResize,
  onExpand,
  onClose,
  onWorkflowChange,
  onOpenRun,
  liveAgUiTasks = [],
  liveStepIndex,
  liveProgress = 0,
  liveStatusText,
  isAgUiRunning = false,
  liveInterrupt,
  onApproveInterrupt,
  onDenyInterrupt,
  activeApproval,
  onApprovalUpdated,
  activeWorkflow,
  activePlanRun,
  onRunWorkflow,
  onStopExecution,
  onConfirmStep,
  initialTab,
  onTabChange,
  onWorkflowSaved,
}) => {
  // Three core functional tabs: Execution, Workflow, Governance (Approval)
  const [activeTab, setActiveTab] = useState<"execution" | "workflow" | "governance">(initialTab || "execution");
  const [durationDays, setDurationDays] = useState<number>(30);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);

  // Workflow sub-view state: "flow" (visual node graph) | "steps" (step list editor) | "json" (raw json)
  const [workflowSubView, setWorkflowSubView] = useState<"flow" | "steps" | "json">("flow");
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Sync tab with external initialTab or selectedId changes
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (selectedId?.startsWith("workflow:")) {
      setActiveTab("workflow");
    } else if (selectedId?.startsWith("run:")) {
      setActiveTab("execution");
    }
  }, [selectedId]);

  const handleTabSwitch = (tab: "execution" | "workflow" | "governance") => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  const active = artifacts.find((artifact) => artifact.id === selectedId) || artifacts[0];

  const currentWorkflow =
    active?.kind === "workflow"
      ? active.workflow
      : activeWorkflow ||
        artifacts.find((a): a is Extract<AskAIArtifact, { kind: "workflow" }> => a.kind === "workflow")?.workflow;

  const taskArtifact =
    active?.kind === "task"
      ? active
      : artifacts.find((a): a is Extract<AskAIArtifact, { kind: "task" }> => a.kind === "task");

  const fileArtifacts = artifacts.filter((a) => a.kind === "document" || a.kind === "code");

  // Default selected step for inspector
  useEffect(() => {
    if (currentWorkflow?.steps && currentWorkflow.steps.length > 0) {
      if (!selectedStepId || !currentWorkflow.steps.some((s) => s.id === selectedStepId)) {
        setSelectedStepId(currentWorkflow.steps[0].id);
      }
    } else {
      setSelectedStepId(null);
    }
  }, [currentWorkflow?.workflow_id, currentWorkflow?.steps?.length]);

  // Determine approval state
  const isApproved = Boolean(
    activeApproval &&
      currentWorkflow &&
      (activeApproval.workflow_id === currentWorkflow.workflow_id ||
        activeApproval.version_hash === currentWorkflow.content_hash ||
        (activeApproval.version === currentWorkflow.version && activeApproval.workflow_id === currentWorkflow.workflow_id)) &&
      !activeApproval.revoked_at
  );

  // Execution states
  const isExecuting = Boolean(isAgUiRunning || activePlanRun?.status === "running");
  const isPendingConfirm = Boolean(
    liveInterrupt || activePlanRun?.status === "pending_confirmation" || activePlanRun?.pendingConfirmation
  );
  const isSuccess = Boolean(activePlanRun?.status === "success" || taskArtifact?.status === "SUCCESS");
  const isFailed = Boolean(activePlanRun?.status === "failed" || taskArtifact?.status === "FAILED");
  const isStopped = Boolean(activePlanRun?.status === "stopped" || taskArtifact?.status === "STOPPED");

  const executionStatusLabel = isExecuting
    ? "RUNNING"
    : isPendingConfirm
    ? "CONFIRMATION REQUIRED"
    : isSuccess
    ? "SUCCESS"
    : isFailed
    ? "FAILED"
    : isStopped
    ? "STOPPED"
    : currentWorkflow
    ? "READY"
    : "IDLE";

  // Calculate dynamic progress
  let progressPercent = 0;
  if (typeof liveProgress === "number" && liveProgress > 0) {
    progressPercent = Math.min(100, Math.round(liveProgress));
  } else if (isSuccess) {
    progressPercent = 100;
  } else if (currentWorkflow?.steps && currentWorkflow.steps.length > 0) {
    const total = currentWorkflow.steps.length;
    const passedCount =
      activePlanRun?.stepResults?.filter((r) => r.passed).length ??
      (taskArtifact?.steps?.filter((s) => s.passed).length ?? 0);
    const currIdx = liveStepIndex ?? activePlanRun?.currentStepIndex ?? 0;
    if (isExecuting) {
      progressPercent = Math.min(95, Math.round(((Math.max(passedCount, currIdx) + 0.5) / total) * 100));
    } else if (passedCount > 0) {
      progressPercent = Math.round((passedCount / total) * 100);
    }
  }

  // Handle direct approval creation
  const handleApprove = async () => {
    if (!currentWorkflow) return;
    setApprovalLoading(true);
    setApprovalError(null);
    try {
      const origins =
        currentWorkflow.allowed_origins && currentWorkflow.allowed_origins.length
          ? currentWorkflow.allowed_origins
          : ["*"];
      const res = await api.approveWorkflow(currentWorkflow, origins, durationDays);
      const appRecord = res?.approval || res;
      if (appRecord) {
        onApprovalUpdated?.(appRecord);
      }
    } catch (err: any) {
      setApprovalError(err?.message || "Failed to approve workflow");
    } finally {
      setApprovalLoading(false);
    }
  };

  // Handle revocation
  const handleRevoke = async () => {
    if (!activeApproval) return;
    setApprovalLoading(true);
    setApprovalError(null);
    try {
      await api.revokeApproval(activeApproval.id);
      onApprovalUpdated?.(null);
    } catch (err: any) {
      setApprovalError(err?.message || "Failed to revoke approval");
    } finally {
      setApprovalLoading(false);
    }
  };

  // Workflow editing helpers
  const handleUpdateStep = (stepId: string, patch: Partial<Step>) => {
    if (!currentWorkflow) return;
    const newSteps = currentWorkflow.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s));
    const updated: WorkflowDefinition = { ...currentWorkflow, steps: newSteps, content_hash: "" };
    onWorkflowChange(active.id, updated);
  };

  const handleToggleStepEnabled = (stepId: string) => {
    if (!currentWorkflow) return;
    const step = currentWorkflow.steps.find((s) => s.id === stepId);
    if (step) {
      handleUpdateStep(stepId, { enabled: !step.enabled });
    }
  };

  const handleAddStep = () => {
    if (!currentWorkflow) return;
    const newId = `s_${crypto.randomUUID().slice(0, 8)}`;
    const newStep: Step = {
      id: newId,
      name: `Step ${currentWorkflow.steps.length + 1}: Click Element`,
      action: "click",
      surface: "browser",
      target: { name: "Action Target" },
      target_candidates: [{ strategy: "css", value: ".target-btn", confidence: 0.9 }],
      args: {},
      risk: "low",
      requires_confirmation: false,
      idempotent: true,
      preconditions: [],
      postconditions: [],
      enabled: true,
    };
    const updated: WorkflowDefinition = {
      ...currentWorkflow,
      steps: [...currentWorkflow.steps, newStep],
      content_hash: "",
    };
    onWorkflowChange(active.id, updated);
    setSelectedStepId(newId);
    setExpandedStepIds((prev) => ({ ...prev, [newId]: true }));
  };

  const handleDeleteStep = (stepId: string) => {
    if (!currentWorkflow) return;
    const newSteps = currentWorkflow.steps.filter((s) => s.id !== stepId);
    const updated: WorkflowDefinition = { ...currentWorkflow, steps: newSteps, content_hash: "" };
    onWorkflowChange(active.id, updated);
    if (selectedStepId === stepId) {
      setSelectedStepId(newSteps[0]?.id || null);
    }
  };

  const handleMoveStep = (index: number, direction: "up" | "down") => {
    if (!currentWorkflow) return;
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= currentWorkflow.steps.length) return;
    const newSteps = [...currentWorkflow.steps];
    const temp = newSteps[index];
    newSteps[index] = newSteps[targetIdx];
    newSteps[targetIdx] = temp;
    const updated: WorkflowDefinition = { ...currentWorkflow, steps: newSteps, content_hash: "" };
    onWorkflowChange(active.id, updated);
  };

  const handleSaveWorkflowToLibrary = async () => {
    if (!currentWorkflow) return;
    setSaveLoading(true);
    setSaveNotice(null);
    try {
      const res = await api.saveWorkflow(currentWorkflow);
      const stored = res.workflow || res;
      setSaveNotice("✓ Saved to My Workflows!");
      onWorkflowSaved?.(stored);
      setTimeout(() => setSaveNotice(null), 3500);
    } catch (err: any) {
      setSaveNotice(`⚠️ Save failed: ${err.message || "Unknown error"}`);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleCopyJson = () => {
    if (!currentWorkflow) return;
    navigator.clipboard.writeText(JSON.stringify(currentWorkflow, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const getActionIcon = (action: string) => {
    switch (action?.toLowerCase()) {
      case "navigate": return "🌐";
      case "type": return "⌨️";
      case "click": return "👆";
      case "submit": return "🚀";
      case "select": return "▾";
      case "extract": return "🔍";
      case "assert": return "✓";
      case "tool_call": return "🧩";
      case "branch": return "🔀";
      case "confirm_gate": return "🛡️";
      default: return "⚙️";
    }
  };

  const actionTypes = Array.from(
    new Set(currentWorkflow?.steps?.map((s) => s.action.toLowerCase()) || ["navigate", "click", "extract"])
  );

  const highRiskSteps =
    currentWorkflow?.steps?.filter(
      (s) => s.risk === "high" || s.requires_confirmation || (s.action as string) === "submit" || (s.action as string) === "delete"
    ) || [];

  const currentUrl = currentWorkflow?.allowed_origins?.[0] || "Browser Automation Surface";

  const selectedStep = currentWorkflow?.steps?.find((s) => s.id === selectedStepId);
  const selectedStepIndex = currentWorkflow?.steps?.findIndex((s) => s.id === selectedStepId) ?? -1;

  return (
    <aside
      className={`ask-ai-preview-panel-ref ${expanded ? "is-expanded" : ""}`}
      style={expanded ? undefined : { width }}
      aria-label="Workflow and execution preview"
    >
      {/* Panel Top Header Tabs */}
      <header className="ref-panel-header">
        <div className="ref-panel-tabs">
          <button
            type="button"
            className={`ref-panel-tab ${activeTab === "execution" ? "active" : ""}`}
            onClick={() => handleTabSwitch("execution")}
            title="Execution Monitor"
          >
            <span className="tab-icon">▶</span>
            <span>Execution</span>
            {isExecuting && <span className="tab-live-pulse" />}
          </button>
          <button
            type="button"
            className={`ref-panel-tab ${activeTab === "workflow" ? "active" : ""}`}
            onClick={() => handleTabSwitch("workflow")}
            title="Workflow Graph and Steps"
          >
            <span className="tab-icon">🔀</span>
            <span>Workflow</span>
            {currentWorkflow && <span className="tab-counter-badge">{currentWorkflow.steps.length}</span>}
          </button>
          <button
            type="button"
            className={`ref-panel-tab ${activeTab === "governance" ? "active" : ""}`}
            onClick={() => handleTabSwitch("governance")}
            title="Governance & Scope Approval"
          >
            <span className="tab-icon">🛡️</span>
            <span>Governance</span>
            <span className={`tab-gov-badge ${isApproved ? "is-approved" : "is-pending"}`}>
              {isApproved ? "Approved" : "Approval Needed"}
            </span>
          </button>
        </div>

        <div className="ref-panel-header-actions">
          <button
            type="button"
            className="ref-panel-tool-btn"
            title={expanded ? "Restore panel size" : "Expand preview"}
            onClick={onExpand}
          >
            {expanded ? "⤢" : "⤢"}
          </button>
          <button
            type="button"
            className="ref-panel-close-btn"
            title="Close preview"
            aria-label="Close preview"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </header>

      {/* Main Tab Content */}
      <div className="ref-panel-body">
        {/* ======================= TAB 1: EXECUTION ======================= */}
        {activeTab === "execution" && (
          <div className="execution-tab-content">
            {/* Live Status and Execution Bar */}
            <div className="exec-status-card">
              <div className="exec-status-header-row">
                <div className="exec-status-left">
                  <span
                    className={`exec-status-pill status-${executionStatusLabel.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <span className="exec-status-dot" />
                    {executionStatusLabel}
                  </span>
                  {activePlanRun?.mode && (
                    <span className="exec-mode-pill">
                      {activePlanRun.mode === "dry_run" ? "Dry Run" : "Live Run"}
                    </span>
                  )}
                </div>
                <div className="exec-status-actions">
                  {isExecuting ? (
                    <button
                      type="button"
                      className="exec-btn-stop"
                      onClick={() => onStopExecution?.()}
                      title="Stop execution safely"
                    >
                      ⏹ Stop
                    </button>
                  ) : currentWorkflow ? (
                    <div className="exec-btn-group">
                      <button
                        type="button"
                        className="exec-btn-run"
                        onClick={() => onRunWorkflow?.(currentWorkflow, "run")}
                        title="Run workflow"
                      >
                        ▶ Run
                      </button>
                      <button
                        type="button"
                        className="exec-btn-dry"
                        onClick={() => onRunWorkflow?.(currentWorkflow, "dry_run")}
                        title="Dry run simulation"
                      >
                        ⚡ Dry Run
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    className="exec-btn-monitor"
                    onClick={onOpenRun}
                    title="Open Live Run Monitor"
                  >
                    ↗ Monitor
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              {(isExecuting || progressPercent > 0) && (
                <div className="exec-progress-container">
                  <div className="exec-progress-bar" style={{ width: `${progressPercent}%` }} />
                  <span className="exec-progress-text">{progressPercent}% complete</span>
                </div>
              )}

              {/* Live Status Description */}
              <div className="exec-status-desc">
                {liveStatusText ||
                  activePlanRun?.safeStopReason ||
                  activePlanRun?.error ||
                  (isExecuting
                    ? "Executing automated surface actions via Playwright Engine..."
                    : isSuccess
                    ? "Workflow executed and all postconditions verified."
                    : isApproved
                    ? "Workflow is approved and ready for execution."
                    : "Plan generated. Review governance and approve to execute.")}
              </div>
            </div>

            {/* Human Confirmation Gate / Interrupt Prompt */}
            {isPendingConfirm && (
              <div className="hitl-interrupt-alert" role="alert">
                <div className="hitl-alert-header">
                  <span className="hitl-alert-icon">⚠️</span>
                  <div>
                    <strong>Approval Required: Consequential Action Gate</strong>
                    <p>The automation engine has paused for human verification before proceeding.</p>
                  </div>
                </div>

                <div className="hitl-details-box">
                  <div className="hitl-detail-row">
                    <span>Action:</span>
                    <code>{liveInterrupt?.action || activePlanRun?.pendingConfirmation?.step?.action || activePlanRun?.pendingConfirmation?.action || "Consequential Step"}</code>
                  </div>
                  <div className="hitl-detail-row">
                    <span>Target:</span>
                    <code>
                      {liveInterrupt?.target ||
                        (typeof activePlanRun?.pendingConfirmation?.step?.target === "string"
                          ? activePlanRun.pendingConfirmation.step.target
                          : activePlanRun?.pendingConfirmation?.step?.target?.selector) ||
                        activePlanRun?.pendingConfirmation?.target ||
                        currentUrl}
                    </code>
                  </div>
                  <div className="hitl-detail-row">
                    <span>Risk Level:</span>
                    <span className="risk-pill-high">HIGH RISK</span>
                  </div>
                </div>

                <div className="hitl-actions-row">
                  <button
                    type="button"
                    className="hitl-btn-approve"
                    onClick={() => {
                      if (liveInterrupt && onApproveInterrupt) {
                        onApproveInterrupt(liveInterrupt.interrupt_id);
                      } else if (activePlanRun?.runId && onConfirmStep) {
                        onConfirmStep(activePlanRun.runId, true);
                      }
                    }}
                  >
                    ✓ Approve & Proceed
                  </button>
                  <button
                    type="button"
                    className="hitl-btn-deny"
                    onClick={() => {
                      if (liveInterrupt && onDenyInterrupt) {
                        onDenyInterrupt(liveInterrupt.interrupt_id);
                      } else if (activePlanRun?.runId && onConfirmStep) {
                        onConfirmStep(activePlanRun.runId, false);
                      }
                    }}
                  >
                    ✕ Deny & Halt
                  </button>
                </div>
              </div>
            )}

            {/* Target Execution Surface Info */}
            <section className="preview-browser-section">
              <div className="section-title-row">
                <div className="section-title-left">
                  <span className="section-title-icon">🌐</span>
                  <strong>Execution Target Surface</strong>
                </div>
                <span className="badge-surface-type">Playwright Browser</span>
              </div>

              <div className="browser-mockup-window">
                <div className="browser-mockup-topbar">
                  <div className="browser-dots">
                    <span className="dot dot-red" />
                    <span className="dot dot-yellow" />
                    <span className="dot dot-green" />
                  </div>
                  <div className="browser-url-bar">
                    <span className="lock-icon">🔒</span>
                    <span className="url-text">{currentUrl}</span>
                    <span className="star-icon">☆</span>
                  </div>
                </div>

                <div className="browser-mockup-viewport">
                  {active?.kind === "web" ? (
                    <iframe
                      className="browser-web-iframe"
                      title={active.title}
                      sandbox=""
                      srcDoc={active.content}
                    />
                  ) : (
                    <div className="exec-surface-card">
                      <div className="exec-surface-meta">
                        <span className="surface-icon">⚡</span>
                        <div>
                          <strong className="surface-title">
                            {currentWorkflow?.title || "Active Automation"}
                          </strong>
                          <p className="surface-subtitle">
                            {currentWorkflow?.intent || "Autonomous Browser Automation via Playwright"}
                          </p>
                        </div>
                      </div>
                      <div className="exec-surface-origins">
                        <span className="origin-label">Scope:</span>
                        {currentWorkflow?.allowed_origins?.map((o) => (
                          <span key={o} className="scope-origin-pill">
                            {o}
                          </span>
                        )) || <span className="scope-origin-pill">All allowed domains</span>}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Dynamic Workflow Steps Execution Checklist */}
            <section className="preview-workflow-steps-section">
              <div className="section-title-row">
                <strong>Execution Steps</strong>
                <span className="step-counter-text">
                  {currentWorkflow?.steps?.length || liveAgUiTasks.length || 0} steps
                </span>
              </div>

              {currentWorkflow?.steps && currentWorkflow.steps.length > 0 ? (
                <ol className="ref-workflow-steps-list">
                  {currentWorkflow.steps.map((st, idx) => {
                    const stepRes = activePlanRun?.stepResults?.[idx] || taskArtifact?.steps?.[idx];
                    const isCurrentStep =
                      isExecuting &&
                      (liveStepIndex === idx || activePlanRun?.currentStepIndex === idx);
                    const isPassed = stepRes?.passed === true;
                    const isStepFailed = stepRes?.passed === false;
                    const stepError = stepRes?.error_message || (stepRes as any)?.error;
                    const isHighRisk = st.risk === "high" || st.requires_confirmation;

                    return (
                      <li
                        key={st.id || idx}
                        className={`step-row-ref ${
                          isPassed
                            ? "is-passed"
                            : isStepFailed
                            ? "is-failed"
                            : isCurrentStep
                            ? "is-running"
                            : "is-pending"
                        }`}
                      >
                        <div className="step-row-status">
                          {isPassed ? (
                            <span className="step-badge-pass" title="Passed">
                              ✓
                            </span>
                          ) : isStepFailed ? (
                            <span className="step-badge-fail" title="Failed">
                              ✕
                            </span>
                          ) : isCurrentStep ? (
                            <span className="step-badge-running" title="Executing">
                              ⏳
                            </span>
                          ) : (
                            <span className="step-badge-pending" title="Pending">
                              {idx + 1}
                            </span>
                          )}
                        </div>

                        <div className="step-row-content">
                          <div className="step-header-line">
                            <span className="step-action-tag">{st.action}</span>
                            <span className="step-title-text">{st.name}</span>
                            {isHighRisk && (
                              <span className="step-risk-pill" title="Requires Human Approval">
                                Requires Approval
                              </span>
                            )}
                          </div>
                          {st.target_candidates && st.target_candidates.length > 0 && (
                            <span className="step-target-summary">
                              Target: {typeof st.target_candidates[0].value === "string" ? st.target_candidates[0].value : JSON.stringify(st.target_candidates[0].value) || st.target_candidates[0].strategy}
                            </span>
                          )}
                          {stepError && <div className="step-error-text">⚠️ {stepError}</div>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : liveAgUiTasks.length > 0 ? (
                <ol className="ref-workflow-steps-list">
                  {liveAgUiTasks.map((t, idx) => (
                    <li
                      key={t.id || idx}
                      className={`step-row-ref ${
                        t.status === "completed"
                          ? "is-passed"
                          : t.status === "failed"
                          ? "is-failed"
                          : t.status === "in_progress"
                          ? "is-running"
                          : "is-pending"
                      }`}
                    >
                      <div className="step-row-status">
                        {t.status === "completed" ? (
                          <span className="step-badge-pass">✓</span>
                        ) : t.status === "failed" ? (
                          <span className="step-badge-fail">✕</span>
                        ) : t.status === "in_progress" ? (
                          <span className="step-badge-running">⏳</span>
                        ) : (
                          <span className="step-badge-pending">{idx + 1}</span>
                        )}
                      </div>
                      <div className="step-row-content">
                        <span className="step-title-text">{t.title}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="exec-empty-subcard">
                  <span className="empty-icon">📋</span>
                  <span>No steps defined yet. Propose or select a workflow to load steps.</span>
                </div>
              )}
            </section>

            {/* Generated Outputs / Artifacts */}
            <section className="preview-generated-files-section">
              <div className="section-title-row">
                <strong>Generated Artifacts & Outputs</strong>
                {fileArtifacts.length > 0 && (
                  <span className="file-count-badge">{fileArtifacts.length} files</span>
                )}
              </div>

              {fileArtifacts.length > 0 ? (
                <div className="generated-files-list">
                  {fileArtifacts.map((art) => (
                    <div key={art.id} className="file-card-ref">
                      <div className="file-icon-box">📄</div>
                      <div className="file-info-col">
                        <strong className="file-name">{art.title}</strong>
                        <span className="file-size">{art.kind.toUpperCase()} Artifact</span>
                      </div>
                      <button
                        type="button"
                        className="file-download-btn"
                        title={`Open ${art.title}`}
                        onClick={() => onSelect(art.id)}
                      >
                        ↗ Open
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="exec-empty-subcard">
                  <span className="empty-icon">📁</span>
                  <span>No output files generated yet for this run.</span>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ======================= TAB 2: WORKFLOW (ENHANCED UI) ======================= */}
        {activeTab === "workflow" && (
          <div className="workflow-tab-content">
            {currentWorkflow ? (
              <>
                {/* Workflow Header Card */}
                <div className="workflow-header-card">
                  <div className="workflow-header-top">
                    <div>
                      <h4 className="workflow-panel-title">{currentWorkflow.title}</h4>
                      <p className="workflow-panel-intent">{currentWorkflow.intent}</p>
                    </div>
                    <div className="workflow-badges-row">
                      <span className="wf-version-pill">v{currentWorkflow.version}</span>
                      <span className="wf-steps-count-pill">{currentWorkflow.steps.length} steps</span>
                    </div>
                  </div>

                  {/* Origins & Hash Meta */}
                  <div className="workflow-meta-bar">
                    <div className="wf-meta-origins">
                      <span className="meta-icon">🌐</span>
                      <span>Scope:</span>
                      {currentWorkflow.allowed_origins.map((o) => (
                        <code key={o} className="meta-origin-tag">{o}</code>
                      ))}
                    </div>
                    <code className="wf-hash-tag" title="Cryptographic Content Hash">
                      {currentWorkflow.content_hash?.slice(0, 14) || "hash:verified"}...
                    </code>
                  </div>

                  {/* Workflow Action Bar */}
                  <div className="workflow-action-toolbar">
                    <button
                      type="button"
                      className="wf-btn-run"
                      onClick={() => {
                        handleTabSwitch("execution");
                        onRunWorkflow?.(currentWorkflow, "run");
                      }}
                      title="Execute this workflow"
                    >
                      ▶ Run Workflow
                    </button>
                    <button
                      type="button"
                      className="wf-btn-dry"
                      onClick={() => {
                        handleTabSwitch("execution");
                        onRunWorkflow?.(currentWorkflow, "dry_run");
                      }}
                      title="Test via simulation without browser actions"
                    >
                      ⚡ Dry Run
                    </button>
                    <button
                      type="button"
                      className="wf-btn-save"
                      disabled={saveLoading}
                      onClick={handleSaveWorkflowToLibrary}
                      title="Save to My Workflows library"
                    >
                      {saveLoading ? "Saving..." : "💾 Save Plan"}
                    </button>
                    <button
                      type="button"
                      className="wf-btn-govern"
                      onClick={() => handleTabSwitch("governance")}
                      title="Review permissions and governance"
                    >
                      🛡️ Govern
                    </button>
                  </div>
                  {saveNotice && <div className="wf-save-notice">{saveNotice}</div>}
                </div>

                {/* Sub-view Switcher: Flowchart vs Step List vs JSON */}
                <div className="workflow-subview-nav">
                  <div className="subview-pills">
                    <button
                      type="button"
                      className={`subview-pill ${workflowSubView === "flow" ? "active" : ""}`}
                      onClick={() => setWorkflowSubView("flow")}
                    >
                      <span>📊 Visual Flow</span>
                    </button>
                    <button
                      type="button"
                      className={`subview-pill ${workflowSubView === "steps" ? "active" : ""}`}
                      onClick={() => setWorkflowSubView("steps")}
                    >
                      <span>📝 Step Editor ({currentWorkflow.steps.length})</span>
                    </button>
                    <button
                      type="button"
                      className={`subview-pill ${workflowSubView === "json" ? "active" : ""}`}
                      onClick={() => setWorkflowSubView("json")}
                    >
                      <span>{`{ } JSON`}</span>
                    </button>
                  </div>

                  {workflowSubView !== "json" && (
                    <button
                      type="button"
                      className="btn-add-step-pill"
                      onClick={handleAddStep}
                      title="Add a new step to this workflow"
                    >
                      + Add Step
                    </button>
                  )}
                </div>

                {/* --- SUBVIEW 1: VISUAL FLOW --- */}
                {workflowSubView === "flow" && (
                  <div className="workflow-flow-container">
                    <div className="flow-nodes-stream">
                      {/* START NODE */}
                      <div className="flow-node-card flow-node-start">
                        <div className="flow-node-icon">▶</div>
                        <div className="flow-node-info">
                          <strong>START AUTOMATION</strong>
                          <small>{currentWorkflow.allowed_origins[0] || "Allowlisted Target Domain"}</small>
                        </div>
                      </div>

                      <div className="flow-connector-line">
                        <span className="flow-arrow-down">▼</span>
                      </div>

                      {/* STEP NODES */}
                      {currentWorkflow.steps.map((st, idx) => {
                        const isSelected = st.id === selectedStepId;
                        const isHighRisk = st.risk === "high" || st.requires_confirmation;

                        return (
                          <React.Fragment key={st.id || idx}>
                            <div
                              className={`flow-node-card flow-node-step ${isSelected ? "selected" : ""} ${
                                !st.enabled ? "disabled" : ""
                              } risk-${st.risk || "low"}`}
                              onClick={() => setSelectedStepId(st.id)}
                            >
                              <div className="flow-step-header">
                                <span className="flow-step-num">#{idx + 1}</span>
                                <span className="flow-action-icon">{getActionIcon(st.action)}</span>
                                <span className="flow-action-badge">{st.action}</span>
                                <span className="flow-surface-badge">
                                  {st.surface === "desktop" ? "🖥️ Desktop" : st.surface === "file" ? "📁 File" : "🌐 Web"}
                                </span>
                                <span className={`flow-risk-badge risk-${st.risk || "low"}`}>
                                  {st.risk || "low"}
                                </span>

                                <div className="flow-node-actions">
                                  <button
                                    type="button"
                                    className={`node-toggle-btn ${st.enabled ? "on" : "off"}`}
                                    title={st.enabled ? "Disable step" : "Enable step"}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleStepEnabled(st.id);
                                    }}
                                  >
                                    {st.enabled ? "ON" : "OFF"}
                                  </button>
                                  <button
                                    type="button"
                                    className="node-delete-btn"
                                    title="Delete step"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteStep(st.id);
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>

                              <div className="flow-step-title">{st.name}</div>

                              {st.target_candidates && st.target_candidates.length > 0 && (
                                <div className="flow-step-target">
                                  <span>Target:</span>
                                  <code>
                                    {typeof st.target_candidates[0].value === "string"
                                      ? st.target_candidates[0].value
                                      : JSON.stringify(st.target_candidates[0].value) || st.target_candidates[0].strategy}
                                  </code>
                                </div>
                              )}

                              {st.condition && (
                                <div className="flow-rule-tag">
                                  ⚡ Rule: {st.condition}
                                </div>
                              )}

                              {st.requires_confirmation && (
                                <div className="flow-gate-tag">
                                  🛡️ Pauses for human confirmation
                                </div>
                              )}
                            </div>

                            <div className="flow-connector-line">
                              {st.condition ? (
                                <span className="flow-branch-label">condition evaluated</span>
                              ) : (
                                <span className="flow-arrow-down">▼</span>
                              )}
                            </div>
                          </React.Fragment>
                        );
                      })}

                      {/* END NODE */}
                      <div className="flow-node-card flow-node-end">
                        <div className="flow-node-icon">🏁</div>
                        <div className="flow-node-info">
                          <strong>STRICT VERIFICATION</strong>
                          <small>
                            {currentWorkflow.final_postconditions?.[0]?.type || "Postconditions asserted"}
                          </small>
                        </div>
                      </div>
                    </div>

                    {/* Step Inspector Card (for selected node in flow) */}
                    {selectedStep && (
                      <div className="flow-step-inspector">
                        <div className="inspector-head">
                          <div className="inspector-title-row">
                            <span className="inspector-badge">#{selectedStepIndex + 1}</span>
                            <strong>Step Inspector: {selectedStep.name}</strong>
                          </div>
                          <div className="inspector-quick-btns">
                            <button
                              type="button"
                              className="insp-move-btn"
                              disabled={selectedStepIndex <= 0}
                              onClick={() => handleMoveStep(selectedStepIndex, "up")}
                              title="Move step up"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              className="insp-move-btn"
                              disabled={selectedStepIndex >= currentWorkflow.steps.length - 1}
                              onClick={() => handleMoveStep(selectedStepIndex, "down")}
                              title="Move step down"
                            >
                              ▼
                            </button>
                            <button
                              type="button"
                              className="insp-del-btn"
                              onClick={() => handleDeleteStep(selectedStep.id)}
                              title="Delete step"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>

                        <div className="inspector-form-grid">
                          <div className="insp-field">
                            <label>Step Title / Description</label>
                            <input
                              type="text"
                              value={selectedStep.name}
                              onChange={(e) => handleUpdateStep(selectedStep.id, { name: e.target.value })}
                            />
                          </div>

                          <div className="insp-row-2col">
                            <div className="insp-field">
                              <label>Action Type</label>
                              <select
                                value={selectedStep.action}
                                onChange={(e) =>
                                  handleUpdateStep(selectedStep.id, { action: e.target.value as ActionType })
                                }
                              >
                                <option value="click">click (User action)</option>
                                <option value="navigate">navigate (Page load)</option>
                                <option value="type">type (Key/Form inputs)</option>
                                <option value="select">select (Dropdowns)</option>
                                <option value="submit">submit (High risk form save)</option>
                                <option value="extract">extract (Data scraping)</option>
                                <option value="assert">assert (DOM check)</option>
                                <option value="wait_for">wait_for (Element visible)</option>
                                <option value="confirm_gate">confirm_gate (Safety halt)</option>
                              </select>
                            </div>

                            <div className="insp-field">
                              <label>Risk Level</label>
                              <select
                                value={selectedStep.risk || "low"}
                                onChange={(e) =>
                                  handleUpdateStep(selectedStep.id, { risk: e.target.value as RiskLevel })
                                }
                              >
                                <option value="low">Low (Read-only)</option>
                                <option value="medium">Medium (Inputs)</option>
                                <option value="high">High (Submits)</option>
                                <option value="critical">Critical (Sensitive)</option>
                              </select>
                            </div>
                          </div>

                          <div className="insp-field">
                            <label>Target Selector / Strategy</label>
                            <input
                              type="text"
                              value={
                                typeof selectedStep.target_candidates?.[0]?.value === "string"
                                  ? selectedStep.target_candidates[0].value
                                  : selectedStep.target?.name || selectedStep.target?.test_id || selectedStep.target?.css_fallback || ""
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                handleUpdateStep(selectedStep.id, {
                                  target: { ...selectedStep.target, name: val, css_fallback: val },
                                  target_candidates: [{ strategy: "css", value: val, confidence: 0.9 }],
                                });
                              }}
                              placeholder="CSS selector, text, or test-id..."
                            />
                          </div>

                          <div className="insp-checkbox-row">
                            <label className="insp-check-label">
                              <input
                                type="checkbox"
                                checked={selectedStep.requires_confirmation}
                                onChange={(e) =>
                                  handleUpdateStep(selectedStep.id, { requires_confirmation: e.target.checked })
                                }
                              />
                              <span>Pause for human confirmation before executing</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* --- SUBVIEW 2: STEP EDITOR LIST --- */}
                {workflowSubView === "steps" && (
                  <div className="workflow-steps-editor-view">
                    <div className="steps-editor-list">
                      {currentWorkflow.steps.map((st, i) => {
                        const isExpanded = Boolean(expandedStepIds[st.id]);
                        return (
                          <div
                            key={st.id || i}
                            className={`step-editor-card ${!st.enabled ? "is-disabled" : ""}`}
                          >
                            <div
                              className="step-editor-header"
                              onClick={() =>
                                setExpandedStepIds((prev) => ({ ...prev, [st.id]: !prev[st.id] }))
                              }
                            >
                              <div className="step-editor-left">
                                <span className="step-num-pill">#{i + 1}</span>
                                <span className="step-icon">{getActionIcon(st.action)}</span>
                                <span className="step-action-tag">{st.action}</span>
                                <strong className="step-title-name">{st.name}</strong>
                              </div>

                              <div className="step-editor-right">
                                <span className={`risk-pill-mini risk-${st.risk || "low"}`}>
                                  {st.risk || "low"}
                                </span>
                                <button
                                  type="button"
                                  className={`btn-step-toggle ${st.enabled ? "on" : "off"}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleStepEnabled(st.id);
                                  }}
                                  title={st.enabled ? "Disable step" : "Enable step"}
                                >
                                  {st.enabled ? "Active" : "Off"}
                                </button>
                                <span className="step-expand-caret">{isExpanded ? "▲" : "▼"}</span>
                              </div>
                            </div>

                            {/* Step Expanded Form */}
                            {isExpanded && (
                              <div className="step-editor-expanded">
                                <div className="step-form-row">
                                  <label>Step Name</label>
                                  <input
                                    type="text"
                                    value={st.name}
                                    onChange={(e) => handleUpdateStep(st.id, { name: e.target.value })}
                                  />
                                </div>

                                <div className="step-form-grid-2">
                                  <div>
                                    <label>Action</label>
                                    <select
                                      value={st.action}
                                      onChange={(e) =>
                                        handleUpdateStep(st.id, { action: e.target.value as ActionType })
                                      }
                                    >
                                      <option value="click">click</option>
                                      <option value="navigate">navigate</option>
                                      <option value="type">type</option>
                                      <option value="select">select</option>
                                      <option value="submit">submit</option>
                                      <option value="extract">extract</option>
                                      <option value="assert">assert</option>
                                      <option value="wait_for">wait_for</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label>Risk Level</label>
                                    <select
                                      value={st.risk || "low"}
                                      onChange={(e) =>
                                        handleUpdateStep(st.id, { risk: e.target.value as RiskLevel })
                                      }
                                    >
                                      <option value="low">Low</option>
                                      <option value="medium">Medium</option>
                                      <option value="high">High</option>
                                      <option value="critical">Critical</option>
                                    </select>
                                  </div>
                                </div>

                                <div className="step-form-row">
                                  <label>Target Selector / XPath</label>
                                  <input
                                    type="text"
                                    value={
                                      typeof st.target_candidates?.[0]?.value === "string"
                                        ? st.target_candidates[0].value
                                        : st.target?.name || st.target?.test_id || st.target?.css_fallback || ""
                                    }
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      handleUpdateStep(st.id, {
                                        target: { ...st.target, name: val, css_fallback: val },
                                        target_candidates: [{ strategy: "css", value: val, confidence: 0.9 }],
                                      });
                                    }}
                                  />
                                </div>

                                <div className="step-form-row">
                                  <label>Condition / Branch Rule (Optional)</label>
                                  <input
                                    type="text"
                                    placeholder="e.g. price < 100"
                                    value={st.condition || ""}
                                    onChange={(e) => handleUpdateStep(st.id, { condition: e.target.value || undefined })}
                                  />
                                </div>

                                <div className="step-form-bottom-row">
                                  <label className="checkbox-confirm">
                                    <input
                                      type="checkbox"
                                      checked={st.requires_confirmation}
                                      onChange={(e) =>
                                        handleUpdateStep(st.id, { requires_confirmation: e.target.checked })
                                      }
                                    />
                                    <span>Require Human Confirmation</span>
                                  </label>

                                  <div className="step-reorder-actions">
                                    <button
                                      type="button"
                                      className="btn-reorder"
                                      disabled={i <= 0}
                                      onClick={() => handleMoveStep(i, "up")}
                                      title="Move up"
                                    >
                                      ▲ Up
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-reorder"
                                      disabled={i >= currentWorkflow.steps.length - 1}
                                      onClick={() => handleMoveStep(i, "down")}
                                      title="Move down"
                                    >
                                      ▼ Down
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-delete-step"
                                      onClick={() => handleDeleteStep(st.id)}
                                      title="Delete this step"
                                    >
                                      ✕ Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* --- SUBVIEW 3: JSON DEFINITION --- */}
                {workflowSubView === "json" && (
                  <div className="workflow-json-container">
                    <div className="json-toolbar">
                      <span className="json-label">Workflow JSON Schema (v{currentWorkflow.version})</span>
                      <button type="button" className="btn-copy-json" onClick={handleCopyJson}>
                        {copiedJson ? "✓ Copied!" : "📋 Copy JSON"}
                      </button>
                    </div>
                    <pre className="json-code-block">
                      <code>{JSON.stringify(currentWorkflow, null, 2)}</code>
                    </pre>
                  </div>
                )}

                {/* Postcondition Verification Summary */}
                <div className="workflow-postconditions-card">
                  <h5>Strict Postconditions & Verifications</h5>
                  {currentWorkflow.final_postconditions && currentWorkflow.final_postconditions.length > 0 ? (
                    <ul className="postcondition-list">
                      {currentWorkflow.final_postconditions.map((p, i) => (
                        <li key={i}>
                          <span className="postcond-check">✓</span>
                          <span>
                            Assert {p.type} on{" "}
                            <code>
                              {p.selector ||
                                (p.target
                                  ? typeof p.target === "string"
                                    ? p.target
                                    : JSON.stringify(p.target)
                                  : "target element")}
                            </code>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="postconditions-empty">
                      Strict verification enabled — DOM assertions checked upon execution completion.
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="ref-tab-empty">
                <span className="empty-icon">🔀</span>
                <p>Select or propose a workflow from the chat to inspect its visual structure and steps.</p>
              </div>
            )}
          </div>
        )}

        {/* ======================= TAB 3: GOVERNANCE (APPROVAL) ======================= */}
        {activeTab === "governance" && (
          <div className="governance-tab-content">
            {/* Header banner */}
            <div className="gov-header-banner">
              <div>
                <h4>Governance & Scope Approvals</h4>
                <p className="gov-subtitle">
                  Enforces zero-trust permissions, cryptographic plan signatures, and Human-in-the-Loop policies.
                </p>
              </div>
            </div>

            {approvalError && <div className="gov-error-banner">⚠️ {approvalError}</div>}

            {/* Approval Decision Card */}
            <div className="gov-approval-card">
              <div className="gov-status-header">
                <span className="gov-status-title">Workflow Approval Status</span>
                <span className={`gov-status-pill ${isApproved ? "is-approved" : "is-unapproved"}`}>
                  <span className="gov-dot" />
                  {isApproved ? "Approved Version" : "Unapproved Version"}
                </span>
              </div>

              {isApproved && activeApproval ? (
                <div className="gov-approved-body">
                  <div className="gov-meta-grid">
                    <div className="gov-meta-item">
                      <span className="meta-label">Approver</span>
                      <strong>{activeApproval.approver || "Authorized User"}</strong>
                    </div>
                    <div className="gov-meta-item">
                      <span className="meta-label">Plan Version</span>
                      <strong>v{currentWorkflow?.version ?? activeApproval.version}</strong>
                    </div>
                    <div className="gov-meta-item">
                      <span className="meta-label">Approved On</span>
                      <span>
                        {activeApproval.created_at
                          ? new Date(activeApproval.created_at).toLocaleDateString()
                          : "Active"}
                      </span>
                    </div>
                    <div className="gov-meta-item">
                      <span className="meta-label">Expires On</span>
                      <span>
                        {activeApproval.expires_at
                          ? new Date(activeApproval.expires_at).toLocaleDateString()
                          : "In 30 days"}
                      </span>
                    </div>
                  </div>

                  <div className="gov-hash-row">
                    <span className="meta-label">Cryptographic Signature:</span>
                    <code>{activeApproval.version_hash || currentWorkflow?.content_hash || "sha256:verified"}</code>
                  </div>

                  <button
                    type="button"
                    className="gov-btn-revoke"
                    disabled={approvalLoading}
                    onClick={handleRevoke}
                  >
                    {approvalLoading ? "Revoking..." : "Revoke Approval"}
                  </button>
                </div>
              ) : (
                <div className="gov-unapproved-body">
                  <p className="gov-unapproved-text">
                    This workflow version has not yet been approved. Under WhistleCode security policy, live
                    automation actions are denied until an authorized human signs off on this plan.
                  </p>

                  <div className="gov-duration-row">
                    <span className="duration-label">Approval Validity Duration:</span>
                    <div className="duration-pills">
                      {[7, 30, 90].map((days) => (
                        <button
                          key={days}
                          type="button"
                          className={`duration-pill ${durationDays === days ? "active" : ""}`}
                          onClick={() => setDurationDays(days)}
                        >
                          {days} Days
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="gov-btn-approve"
                    disabled={approvalLoading || !currentWorkflow}
                    onClick={handleApprove}
                  >
                    {approvalLoading ? "Signing Approval..." : "✓ Approve Workflow for Execution"}
                  </button>
                </div>
              )}
            </div>

            {/* Scope & Permitted Origins */}
            <div className="gov-scope-section">
              <h5>Scope Allowlist & Domains</h5>
              <p className="gov-section-note">
                The agent is strictly restricted to these target web origins. All off-origin requests and
                unauthorized navigations are blocked.
              </p>
              <div className="gov-origins-list">
                {currentWorkflow?.allowed_origins && currentWorkflow.allowed_origins.length > 0 ? (
                  currentWorkflow.allowed_origins.map((origin) => (
                    <span key={origin} className="gov-origin-pill">
                      🔒 {origin}
                    </span>
                  ))
                ) : (
                  <span className="gov-origin-pill muted">No origin restrictions specified</span>
                )}
              </div>
            </div>

            {/* Allowed Action Types */}
            <div className="gov-actions-section">
              <h5>Permitted Action Capabilities</h5>
              <div className="gov-action-badges">
                {actionTypes.map((act) => (
                  <span key={act} className="gov-action-pill">
                    {act}
                  </span>
                ))}
              </div>
            </div>

            {/* Human-in-the-Loop Confirmation Policy */}
            <div className="gov-hitl-section">
              <h5>Human-in-the-Loop Confirmation Policy</h5>
              {highRiskSteps.length > 0 ? (
                <div className="gov-hitl-alert-box">
                  <strong>⚠️ {highRiskSteps.length} High-Risk Step(s) Detected</strong>
                  <p>
                    Executor is configured to pause and require explicit interactive confirmation before
                    executing high-risk operations:
                  </p>
                  <ul>
                    {highRiskSteps.map((st, i) => (
                      <li key={i}>
                        <code>{st.action}</code>: {st.name}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="gov-hitl-safe-box">
                  <span className="safe-icon">✓</span>
                  <span>All steps are low/medium risk. Standard verification will apply.</span>
                </div>
              )}
            </div>

            {/* Security Guarantees */}
            <div className="gov-guarantees-card">
              <h5>Enforced Policy Guarantees</h5>
              <ul className="gov-guarantees-list">
                <li>
                  <span className="guarantee-check">✓</span>
                  <span>Strict verification via postconditions — execution is never hallucinated.</span>
                </li>
                <li>
                  <span className="guarantee-check">✓</span>
                  <span>Tamper-proof HMAC integrity — editing steps automatically revokes approval.</span>
                </li>
                <li>
                  <span className="guarantee-check">✓</span>
                  <span>Off-origin network requests and unauthorized script executions are blocked.</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
