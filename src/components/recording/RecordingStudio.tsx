import React, { useState, useEffect } from "react";
import { api } from "../../api/client";
import { ClarificationModal } from "./ClarificationModal";
import type { RecordingSession, WorkflowDefinition, ClarificationQuestion } from "../../types";
import { Globe, Radio, Square, Sparkles, AlertCircle, RotateCcw, ExternalLink, Monitor, Download, CheckCircle2 } from "lucide-react";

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

  // Surface Selection: Web Browser vs Desktop Application
  const [recordingSurface, setRecordingSurface] = useState<"browser" | "desktop">("browser");
  const [desktopWindows, setDesktopWindows] = useState<Array<{ hwnd: number; title: string; process_name: string }>>([]);
  const [selectedDesktopApp, setSelectedDesktopApp] = useState("");
  const [isDesktopRecording, setIsDesktopRecording] = useState(false);
  const isDesktopApp = typeof window !== "undefined" && (Boolean((window as any).whistlecodeDesktop?.isElectron) || Boolean(window.location.search?.includes("desktop=true")));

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

  // Load desktop windows when desktop surface is selected on desktop app
  useEffect(() => {
    if (recordingSurface === "desktop" && isDesktopApp) {
      api.listDesktopWindows?.().then((res: any) => {
        if (res?.windows) setDesktopWindows(res.windows);
      }).catch(() => {});
    }
  }, [recordingSurface, isDesktopApp]);

  // Handle Desktop Recording Start
  const handleStartDesktop = async () => {
    if (!taskDesc.trim()) {
      setError("Describe the desktop task you are about to demonstrate.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.startDesktopRecording(selectedDesktopApp || "Desktop App", taskDesc.trim());
      setIsDesktopRecording(true);
      if (res?.session) setCurrentSession(res.session);
    } catch (err: any) {
      setError(err.message || "Failed to start desktop observation");
    } finally {
      setLoading(false);
    }
  };

  // Handle Desktop Recording Stop
  const handleStopDesktop = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.stopDesktopRecording();
      setIsDesktopRecording(false);
      if (res?.session) {
        setCurrentSession(res.session);
        // Automatically synthesize workflow from recorded desktop session
        try {
          const syn = await api.synthesizeWorkflow(res.session.id, {}, []);
          if (syn.workflow) {
            onWorkflowGenerated(syn.workflow);
          }
        } catch (se) {
          console.warn("Could not auto-synthesize desktop session:", se);
        }
      }
    } catch (err: any) {
      setError(err.message || "Failed to stop desktop observation");
    } finally {
      setLoading(false);
    }
  };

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
        backgroundColor: "#F6F6F3",
        color: "#141413",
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
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#141413", letterSpacing: "-0.4px" }}>
            Teach a task
          </h2>
          <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "#5A5A54", lineHeight: 1.5, maxWidth: 620 }}>
            Record a real task on a website. WhistleCode captures the actions and turns them into an editable workflow.
          </p>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 14px",
            borderRadius: 20,
            backgroundColor: isRecording ? "#FEF2F2" : "#FFFFFF",
            border: `1px solid ${isRecording ? "#FCA5A5" : "#E4E4DC"}`,
            color: isRecording ? "#B91C1C" : currentSession?.status === "stopped" ? "#15803D" : "#5A5A54",
            fontSize: 12,
            fontWeight: 600,
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: isRecording ? "#EF4444" : currentSession?.status === "stopped" ? "#16A34A" : "#16A34A",
            }}
          />
          {isRecording ? "Recording · browser open" : currentSession?.status === "stopped" ? "Ready to review" : "Ready to record"}
        </div>
      </div>

      {/* Surface Selector: Web Browser vs Desktop Windows Application */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 20,
          backgroundColor: "#F1F1ED",
          padding: 4,
          borderRadius: 10,
          border: "1px solid #E4E4DC",
          width: "fit-content",
        }}
      >
        <button
          type="button"
          onClick={() => { setRecordingSurface("browser"); setError(null); }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            borderRadius: 7,
            backgroundColor: recordingSurface === "browser" ? "#141413" : "transparent",
            color: recordingSurface === "browser" ? "#FFFFFF" : "#5A5A54",
            fontWeight: recordingSurface === "browser" ? 600 : 500,
            fontSize: 13,
            border: "none",
            cursor: "pointer",
            transition: "all 0.15s ease",
          }}
        >
          <Globe size={15} />
          <span>Web Browser</span>
        </button>
        <button
          type="button"
          onClick={() => { setRecordingSurface("desktop"); setError(null); }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            borderRadius: 7,
            backgroundColor: recordingSurface === "desktop" ? "#141413" : "transparent",
            color: recordingSurface === "desktop" ? "#FFFFFF" : "#5A5A54",
            fontWeight: recordingSurface === "desktop" ? 600 : 500,
            fontSize: 13,
            border: "none",
            cursor: "pointer",
            transition: "all 0.15s ease",
          }}
        >
          <Monitor size={15} />
          <span>Desktop Application (Windows)</span>
          {isDesktopApp ? (
            <span style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, backgroundColor: "#DCFCE7", color: "#15803D", fontWeight: 700 }}>
              ACTIVE
            </span>
          ) : (
            <span style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, backgroundColor: "#FEF3C7", color: "#B45309", fontWeight: 600 }}>
              APP NEEDED
            </span>
          )}
        </button>
      </div>

      {recordingSurface === "desktop" && !isDesktopApp ? (
        <div
          style={{
            backgroundColor: "#191F1C",
            border: "1px solid #303A34",
            borderRadius: 14,
            padding: "36px 32px",
            textAlign: "center",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: "rgba(197, 244, 103, 0.12)",
              border: "1px solid rgba(197, 244, 103, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              color: "#C5F467",
            }}
          >
            <Monitor size={28} />
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "#F4F6F2", marginBottom: 8, letterSpacing: "-0.3px" }}>
            Automate Windows Desktop Applications
          </h3>
          <p style={{ fontSize: 13.5, color: "#929C95", maxWidth: 540, margin: "0 auto 20px", lineHeight: 1.6 }}>
            Web browsers run in an isolated sandbox and cannot observe or automate native Windows applications (like Microsoft Excel, Terminal, Slack, or File Explorer).
            <br />
            <strong>Download the WhistleCode Desktop Application for Windows</strong> to record and automate native desktop workflows directly on your machine.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
            <a
              href="https://github.com/WhistleCode/desktop/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: "11px 22px",
                backgroundColor: "#C5F467",
                color: "#101312",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13.5,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 4px 14px rgba(197, 244, 103, 0.25)",
              }}
            >
              <Download size={16} />
              <span>Download WhistleCode for Windows</span>
            </a>
            <button
              type="button"
              onClick={() => setRecordingSurface("browser")}
              style={{
                padding: "11px 18px",
                backgroundColor: "#141816",
                border: "1px solid #303A34",
                color: "#CBD5E1",
                borderRadius: 8,
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              Record Web Browser Instead
            </button>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              maxWidth: 620,
              margin: "0 auto",
              textAlign: "left",
              paddingTop: 20,
              borderTop: "1px solid #252D28",
            }}
          >
            <div style={{ fontSize: 12, color: "#929C95" }}>
              <strong style={{ color: "#F4F6F2", display: "block", marginBottom: 2 }}>Excel & Finance</strong>
              Automate multi-sheet calculations & exports.
            </div>
            <div style={{ fontSize: 12, color: "#929C95" }}>
              <strong style={{ color: "#F4F6F2", display: "block", marginBottom: 2 }}>Terminal & Scripts</strong>
              Verify builds, PowerShell & CLI commands.
            </div>
            <div style={{ fontSize: 12, color: "#929C95" }}>
              <strong style={{ color: "#F4F6F2", display: "block", marginBottom: 2 }}>Cross-App Workflows</strong>
              Copy from web forms directly into desktop tools.
            </div>
          </div>
        </div>
      ) : recordingSurface === "desktop" && isDesktopApp ? (
        /* Native Desktop Recording UI when running inside Desktop App */
        <div
          style={{
            backgroundColor: "#191F1C",
            border: "1px solid #303A34",
            borderRadius: 14,
            padding: "22px 24px",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Monitor size={16} color="#C5F467" />
              <span style={{ fontSize: 13, fontWeight: 700, color: "#F4F6F2" }}>
                Native Windows Application Observation
              </span>
            </div>
            <span style={{ fontSize: 11, fontFamily: "monospace", color: "#C5F467", padding: "2px 8px", borderRadius: 4, backgroundColor: "rgba(197, 244, 103, 0.12)", border: "1px solid rgba(197, 244, 103, 0.3)" }}>
              {isDesktopRecording ? "OBSERVING ACTIVE" : "WIN32 READY"}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#F4F6F2", marginBottom: 8 }}>
                Select Active Windows Application
              </label>
              <select
                value={selectedDesktopApp}
                onChange={(e) => setSelectedDesktopApp(e.target.value)}
                disabled={isDesktopRecording}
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
              >
                <option value="">(All Open Windows & Desktop)</option>
                {desktopWindows.map((win) => (
                  <option key={win.hwnd} value={win.process_name}>
                    {win.process_name} — {win.title.slice(0, 45)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#F4F6F2", marginBottom: 8 }}>
                Describe Desktop Task to Demonstrate
              </label>
              <textarea
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Example: Open invoice spreadsheet in Excel, copy transaction totals, and paste into reconciliation report."
                rows={2}
                disabled={isDesktopRecording}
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

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
            {!isDesktopRecording ? (
              <button
                type="button"
                onClick={handleStartDesktop}
                disabled={loading}
                style={{
                  padding: "10px 22px",
                  backgroundColor: "#C5F467",
                  color: "#101312",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13.5,
                  border: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Radio size={16} />
                <span>Start Desktop Demonstration</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopDesktop}
                disabled={loading}
                style={{
                  padding: "10px 22px",
                  backgroundColor: "#F87171",
                  color: "#101312",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13.5,
                  border: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Square size={16} />
                <span>Stop Desktop Recording & Synthesize</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Regular Web Browser Recording */
        <>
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
          backgroundColor: "#FFFFFF",
          border: "1px solid #E4E4DC",
          borderRadius: 14,
          padding: "22px 24px",
          marginBottom: 20,
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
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
            borderBottom: "1px solid #ECECE6",
            fontSize: 12,
            color: "#5A5A54",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Globe size={14} color="#141413" />
            <span>Scope:</span>
            <strong style={{ color: "#141413", fontWeight: 600 }}>
              {currentSession?.target_url || targetUrl || "No website selected"}
            </strong>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span>
              Steps: <strong style={{ color: "#141413" }}>{currentSession?.events?.length || 0}</strong>
              {isRecording ? " · live" : ""}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#5A5A54" }}>
              <RotateCcw size={12} color="#141413" /> Reusable in Ask AI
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
                color: "#141413",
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
                backgroundColor: "#F1F1ED",
                border: "1px solid #E4E4DC",
                borderRadius: 8,
                color: "#141413",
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
                backgroundColor: "#F1F1ED",
                border: "1px solid #E4E4DC",
                borderRadius: 8,
                color: "#141413",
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
            borderTop: "1px solid #ECECE6",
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
                  color: perm.checked ? "#141413" : "#5A5A54",
                  cursor: isRecording ? "not-allowed" : "pointer",
                  userSelect: "none",
                }}
              >
                <input
                  type="checkbox"
                  checked={perm.checked}
                  onChange={(e) => perm.setter(e.target.checked)}
                  disabled={isRecording}
                  style={{ accentColor: "#141413", width: 15, height: 15, cursor: "pointer" }}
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
                  padding: "10px 22px",
                  borderRadius: 9999,
                  backgroundColor: "#141413",
                  color: "#FFFFFF",
                  border: "none",
                  fontSize: 13.5,
                  fontWeight: 600,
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
                    padding: "10px 20px",
                    borderRadius: 9999,
                    backgroundColor: "#141413",
                    color: "#FFFFFF",
                    border: "none",
                    fontSize: 13.5,
                    fontWeight: 600,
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
                    borderRadius: 9999,
                    backgroundColor: "#EF4444",
                    color: "#FFFFFF",
                    border: "none",
                    fontSize: 13.5,
                    fontWeight: 600,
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
                  padding: "10px 20px",
                  borderRadius: 9999,
                  backgroundColor: "#FFFFFF",
                  color: "#141413",
                  border: "1px solid #E4E4DC",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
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
          backgroundColor: "#FFFFFF",
          border: "1px solid #E4E4DC",
          borderRadius: 14,
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)",
        }}
      >
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#141413" }}>
            Captured website actions ({currentSession?.events?.length || 0})
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#5A5A54" }}>
            Sensitive values are masked or left out of the workflow draft.
          </p>
        </div>

        {(!currentSession || currentSession.events.length === 0) ? (
          <div
            style={{
              padding: "28px 20px",
              borderRadius: 10,
              backgroundColor: "#F1F1ED",
              border: "1px dashed #E4E4DC",
              textAlign: "center",
              color: "#5A5A54",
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
      </>
      )}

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
