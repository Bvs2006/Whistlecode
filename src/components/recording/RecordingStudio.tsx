import React, { useState, useEffect } from "react";
import { api } from "../../api/client";
import { ClarificationModal } from "./ClarificationModal";
import type { RecordingSession, WorkflowDefinition, ClarificationQuestion } from "../../types";
import { Globe, Radio, Square, Sparkles, AlertCircle, RotateCcw, ExternalLink } from "lucide-react";

type Props = {
  onWorkflowGenerated: (wf: WorkflowDefinition) => void;
  initialPreset?: { url: string; description: string } | null;
};

export const RecordingStudio: React.FC<Props> = ({ onWorkflowGenerated, initialPreset }) => {
  const [targetUrl, setTargetUrl] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [currentSession, setCurrentSession] = useState<RecordingSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Capture Permissions
  const [captureScreenshots, setCaptureScreenshots] = useState(true);
  const [captureClicks, setCaptureClicks] = useState(true);
  const [captureKeyboard, setCaptureKeyboard] = useState(true);

  // Clarifications state
  const [clarifications, setClarifications] = useState<ClarificationQuestion[]>([]);
  const [clarificationHistory, setClarificationHistory] = useState<ClarificationQuestion[]>([]);
  const [clarificationAnswers, setClarificationAnswers] = useState<Record<string, string>>({});
  const [showClarificationModal, setShowClarificationModal] = useState(false);

  // Screenshot modal preview
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    if (!initialPreset) return;
    setTargetUrl(initialPreset.url);
    setTaskDesc(initialPreset.description);
  }, [initialPreset]);

  // Poll current session & active window while recording
  useEffect(() => {
    let interval: any = null;
    if (isRecording) {
      interval = setInterval(async () => {
        try {
          const res = await api.getCurrentRecording();
          if (res.session) {
            setCurrentSession(res.session);
          }
        } catch (e) {
          console.error(e);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleStart = async () => {
    const trimmedUrl = targetUrl.trim();
    if (!/^https?:\/\//i.test(trimmedUrl)) {
      setError("Enter a complete website address beginning with https:// or http://.");
      return;
    }
    if (!taskDesc.trim()) {
      setError("Describe the task you are about to demonstrate.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.startRecording(trimmedUrl, taskDesc.trim(), captureScreenshots, captureClicks, captureKeyboard);
      setIsRecording(true);
      setCurrentSession(res.session);
    } catch (err: any) {
      setError(err.message || "Failed to start recording");
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.stopRecording();
      setIsRecording(false);
      setCurrentSession(res.session);

      // Fetch clarifying questions automatically upon recording completion (SUGILITE MVP)
      if (res.session?.id) {
        try {
          const cRes = await api.getClarifications(res.session.id);
          if (cRes.clarifications && cRes.clarifications.length > 0) {
            setClarifications(cRes.clarifications);
            setClarificationHistory(cRes.clarifications);
            setClarificationAnswers({});
            setShowClarificationModal(true);
          }
        } catch (ce) {
          console.warn("No clarifications needed or error:", ce);
        }
      }
    } catch (err: any) {
      setError(err.message || "Failed to stop recording");
    } finally {
      setLoading(false);
    }
  };

  const handleClarificationConfirm = async (answers: Record<string, string>) => {
    if (!currentSession) return;
    const mergedAnswers = { ...clarificationAnswers, ...answers };
    const questionHistory = [...clarificationHistory];
    for (const question of clarifications) {
      if (!questionHistory.some((item) => item.id === question.id)) questionHistory.push(question);
    }
    setClarificationAnswers(mergedAnswers);
    setClarificationHistory(questionHistory);
    setLoading(true);
    try {
      const res = await api.synthesizeWorkflow(currentSession.id, mergedAnswers, questionHistory);
      if (res.status === "clarification_needed" && res.clarifications?.length) {
        const nextQuestions = res.clarifications as ClarificationQuestion[];
        setClarifications(nextQuestions);
        setClarificationHistory([...questionHistory, ...nextQuestions.filter((item) => !questionHistory.some((old) => old.id === item.id))]);
        setShowClarificationModal(true);
        return;
      }
      if (res.workflow) {
        setShowClarificationModal(false);
        onWorkflowGenerated(res.workflow);
      } else {
        throw new Error("WhistleCode could not prepare a workflow draft from the reviewed recording.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to synthesize workflow with clarification answers");
    } finally {
      setLoading(false);
    }
  };

  const handleDirectSynthesize = async () => {
    if (!currentSession) return;
    setLoading(true);
    try {
      // First check if clarifications exist
      const cRes = await api.getClarifications(currentSession.id);
      if (cRes.clarifications && cRes.clarifications.length > 0) {
        setClarifications(cRes.clarifications);
        setClarificationHistory(cRes.clarifications);
        setClarificationAnswers({});
        setShowClarificationModal(true);
        setLoading(false);
        return;
      }

      const res = await api.synthesizeWorkflow(currentSession.id);
      if (res.workflow) {
        onWorkflowGenerated(res.workflow);
      } else if (res.status === "clarification_needed" && res.clarifications?.length) {
        const nextQuestions = res.clarifications as ClarificationQuestion[];
        setClarifications(nextQuestions);
        setClarificationHistory(nextQuestions);
        setClarificationAnswers({});
        setShowClarificationModal(true);
      } else {
        throw new Error("WhistleCode could not prepare a workflow draft from the reviewed recording.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to synthesize workflow");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: "#101312",
        color: "#F4F6F2",
        minHeight: "100%",
        padding: "28px 32px 56px",
        maxWidth: 980,
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 24,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#F4F6F2", letterSpacing: "-0.4px" }}>
            Teach a task
          </h2>
          <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "#929C95", lineHeight: 1.5, maxWidth: 620 }}>
            Record a real task on a website. WhistleCode captures the actions and turns them into an editable workflow.
          </p>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 12px",
            borderRadius: 20,
            backgroundColor: isRecording ? "rgba(248, 113, 113, 0.12)" : "#191F1C",
            border: `1px solid ${isRecording ? "#F87171" : "#303A34"}`,
            color: isRecording ? "#F87171" : currentSession?.status === "stopped" ? "#C5F467" : "#929C95",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: isRecording ? "#F87171" : currentSession?.status === "stopped" ? "#C5F467" : "#4ADE80",
            }}
          />
          {isRecording ? "Recording · browser open" : currentSession?.status === "stopped" ? "Ready to review" : "Ready to record"}
        </div>
      </div>

      {/* Compact 3-Step Guide */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginBottom: 20,
        }}
      >
        {[
          { num: "1", title: "Choose a website", desc: "Enter the starting URL and describe the task." },
          { num: "2", title: "Record your task", desc: "Perform the steps in the browser window, then stop." },
          { num: "3", title: "Review & approve", desc: "Inspect captured steps and approve permissions." },
        ].map((step) => (
          <div
            key={step.num}
            style={{
              backgroundColor: "#191F1C",
              border: "1px solid #303A34",
              borderRadius: 10,
              padding: "14px 16px",
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                backgroundColor: "rgba(197, 244, 103, 0.12)",
                border: "1px solid rgba(197, 244, 103, 0.3)",
                color: "#C5F467",
                fontSize: 12,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {step.num}
            </span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#F4F6F2", marginBottom: 3 }}>
                {step.title}
              </div>
              <div style={{ fontSize: 12, color: "#929C95", lineHeight: 1.4 }}>
                {step.desc}
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 16px",
            borderRadius: 10,
            backgroundColor: "rgba(248, 113, 113, 0.1)",
            border: "1px solid rgba(248, 113, 113, 0.4)",
            color: "#F87171",
            fontSize: 13,
            marginBottom: 20,
          }}
          role="alert"
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {isRecording && (
        <div
          style={{
            backgroundColor: "#111612",
            border: "1px solid #C5F467",
            borderRadius: 12,
            padding: "14px 18px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: "#F87171",
                boxShadow: "0 0 10px #F87171",
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#C5F467" }}>
                Google Chrome for Testing window is open & recording
              </div>
              <div style={{ fontSize: 12.5, color: "#CBD5E1", marginTop: 2 }}>
                Perform your task (clicks, typing, navigations) inside the popped-up Chrome for Testing window. WhistleCode captures each action live. If it opened behind this screen, click <strong>"Bring browser to front"</strong> or press <strong>Alt + Tab</strong>.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await api.focusRecording();
              } catch (e) {
                console.error(e);
              }
            }}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              backgroundColor: "rgba(197, 244, 103, 0.15)",
              border: "1px solid #C5F467",
              color: "#C5F467",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <ExternalLink size={14} />
            <span>Bring browser to front</span>
          </button>
        </div>
      )}

      {/* Main Setup Card */}
      <div
        style={{
          backgroundColor: "#191F1C",
          border: "1px solid #303A34",
          borderRadius: 14,
          padding: "22px 24px",
          marginBottom: 20,
        }}
      >
        {/* Subtle Scope Meta Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            paddingBottom: 16,
            marginBottom: 18,
            borderBottom: "1px solid #252D28",
            fontSize: 12,
            color: "#929C95",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Globe size={14} color="#C5F467" />
            <span>Scope:</span>
            <strong style={{ color: "#F4F6F2", fontWeight: 600 }}>
              {currentSession?.target_url || targetUrl || "No website selected"}
            </strong>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span>
              Steps: <strong style={{ color: "#F4F6F2" }}>{currentSession?.events?.length || 0}</strong>
              {isRecording ? " · live" : ""}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#929C95" }}>
              <RotateCcw size={12} color="#C5F467" /> Reusable in Ask AI
            </span>
          </div>
        </div>

        {/* Inputs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 18,
            marginBottom: 18,
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: 12.5,
                fontWeight: 600,
                color: "#F4F6F2",
                marginBottom: 8,
              }}
            >
              Website where the task starts
            </label>
            <input
              type="text"
              value={targetUrl}
              placeholder="https://your-website.com"
              onChange={(e) => setTargetUrl(e.target.value)}
              disabled={isRecording}
              style={{
                width: "100%",
                padding: "10px 14px",
                fontSize: 13.5,
                backgroundColor: "#141816",
                border: "1px solid #303A34",
                borderRadius: 8,
                color: "#F4F6F2",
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
                color: "#F4F6F2",
                marginBottom: 8,
              }}
            >
              Describe the work you want to demonstrate
            </label>
            <textarea
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Example: Search for Acme in the CRM, open the first matching account, and export its latest activity."
              rows={2}
              disabled={isRecording}
              style={{
                width: "100%",
                padding: "10px 14px",
                fontSize: 13.5,
                backgroundColor: "#141816",
                border: "1px solid #303A34",
                borderRadius: 8,
                color: "#F4F6F2",
                resize: "vertical",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        {/* Permissions & Primary Action Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 14,
            paddingTop: 16,
            borderTop: "1px solid #252D28",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            {[
              { label: "Screenshots", checked: captureScreenshots, setter: setCaptureScreenshots },
              { label: "Clicks", checked: captureClicks, setter: setCaptureClicks },
              { label: "Keyboard", checked: captureKeyboard, setter: setCaptureKeyboard },
            ].map((perm) => (
              <label
                key={perm.label}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12.5,
                  color: perm.checked ? "#F4F6F2" : "#929C95",
                  cursor: isRecording ? "not-allowed" : "pointer",
                  userSelect: "none",
                }}
              >
                <input
                  type="checkbox"
                  checked={perm.checked}
                  onChange={(e) => perm.setter(e.target.checked)}
                  disabled={isRecording}
                  style={{ accentColor: "#C5F467", width: 15, height: 15, cursor: "pointer" }}
                />
                <span>{perm.label}</span>
              </label>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStart}
                disabled={loading}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 20px",
                  borderRadius: 8,
                  backgroundColor: "#C5F467",
                  color: "#101312",
                  border: "none",
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.6 : 1,
                }}
              >
                <Radio size={15} />
                <span>Record this task</span>
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.focusRecording();
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 18px",
                    borderRadius: 8,
                    backgroundColor: "#C5F467",
                    color: "#101312",
                    border: "none",
                    fontSize: 13.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  title="Bring the Chrome for Testing window to the front"
                >
                  <ExternalLink size={15} />
                  <span>Bring browser to front</span>
                </button>

                <button
                  type="button"
                  onClick={handleStop}
                  disabled={loading}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 20px",
                    borderRadius: 8,
                    backgroundColor: "#F87171",
                    color: "#101312",
                    border: "none",
                    fontSize: 13.5,
                    fontWeight: 700,
                    cursor: loading ? "not-allowed" : "pointer",
                  }}
                >
                  <Square size={14} />
                  <span>Stop recording</span>
                </button>
              </div>
            )}

            {currentSession && !isRecording && currentSession.events?.length > 0 && (
              <button
                type="button"
                onClick={handleDirectSynthesize}
                disabled={loading}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 18px",
                  borderRadius: 8,
                  backgroundColor: "#212925",
                  color: "#C5F467",
                  border: "1px solid #C5F467",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                <Sparkles size={15} />
                <span>Review {currentSession.events.length} steps</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Captured Actions Section */}
      <div
        style={{
          backgroundColor: "#191F1C",
          border: "1px solid #303A34",
          borderRadius: 14,
          padding: "20px 24px",
        }}
      >
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#F4F6F2" }}>
            Captured website actions ({currentSession?.events?.length || 0})
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#929C95" }}>
            Sensitive values are masked or left out of the workflow draft.
          </p>
        </div>

        {(!currentSession || currentSession.events.length === 0) ? (
          <div
            style={{
              padding: "28px 20px",
              borderRadius: 10,
              backgroundColor: "#141816",
              border: "1px dashed #303A34",
              textAlign: "center",
              color: "#929C95",
              fontSize: 13,
            }}
          >
            No website actions yet. Enter a website and task above, then start recording.
          </div>
        ) : (
          <div className="events-table-wrapper">
            <table className="events-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Visual Snapshot</th>
                  <th>Target UI Element & Accessibility</th>
                  <th>Captured Value</th>
                  <th>Active Window</th>
                </tr>
              </thead>
              <tbody>
                {currentSession.events.map((evt, idx) => (
                  <tr key={evt.id || idx}>
                    <td>
                      <span className={`badge-event badge-${evt.type}`}>{evt.type.toUpperCase()}</span>
                    </td>
                    <td>
                      {evt.screenshot ? (
                        <img
                          src={evt.screenshot}
                          alt="Step Snapshot"
                          className="event-screenshot-thumb"
                          onClick={() => setPreviewImage(evt.screenshot || null)}
                          title="Click to view full screenshot"
                        />
                      ) : (
                        <span className="no-ss-pill">No snapshot</span>
                      )}
                    </td>
                    <td>
                      <div className="target-summary">
                        <strong>{evt.target?.name || evt.target?.test_id || evt.target?.role || "Element"}</strong>
                        {evt.target?.role && <span className="tag-role">[{evt.target.role}]</span>}
                        {evt.target?.test_id && <span className="tag-testid">id: {evt.target.test_id}</span>}
                        {evt.target?.bounding_box && (
                          <span className="tag-box">
                            {evt.target.bounding_box.width}x{evt.target.bounding_box.height}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {evt.is_masked ? (
                        <span className="badge-masked">[MASKED_SECRET]</span>
                      ) : (
                        <code>{evt.value || "—"}</code>
                      )}
                    </td>
                    <td className="url-cell">{evt.active_window || evt.url}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CLARIFICATION DIALOGUE MODAL */}
      {showClarificationModal && (
        <ClarificationModal
          key={clarifications.map((question) => question.id).join(":")}
          clarifications={clarifications}
          onConfirm={handleClarificationConfirm}
          onCancel={() => setShowClarificationModal(false)}
          loading={loading}
        />
      )}

      {/* SCREENSHOT FULL PREVIEW MODAL */}
      {previewImage && (
        <div className="modal-backdrop" onClick={() => setPreviewImage(null)}>
          <div className="modal-card image-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Captured Demonstration Snapshot</h3>
              <button className="icon-btn" onClick={() => setPreviewImage(null)}>✕</button>
            </div>
            <img src={previewImage} alt="Demonstration Snapshot Full" className="full-preview-img" />
          </div>
        </div>
      )}
    </div>
  );
};
