import type { WorkflowDefinition, ClarificationQuestion, RiskLevel } from "../types";
import { api } from "../api/client";

export type MessageType = "answer_only" | "action_proposal" | "clarification_request" | "system_notice";

export type CapabilityResultData = {
  outcome: string;
  severity: "green" | "amber" | "red";
  reason: string;
  surface?: string;
  confidence?: number;
};

export type ClarifySurfaceData = {
  question: string;
  explanation?: string;
  options: string[];
  surfaceOptions?: Array<{ surface: string; label: string; description: string; available: boolean }>;
};

export type ProcessStepItem = {
  id: string;
  label: string;
  status: "running" | "done" | "failed";
  detail?: string;
};

export type GovernancePreviewData = {
  workflow_id: string;
  title: string;
  version: number;
  content_hash?: string;
  overall_risk: string;
  requires_approval: boolean;
  sensitive_steps: Array<{ id: string; name: string; action: string; risk: string }>;
  allowed_origins: string[];
};

export type ConversationMessage = {
  id: string;
  sender: "user" | "ai" | "system";
  text: string;
  timestamp: string;
  type: MessageType;
  artifactId?: string;
  feedback?: "up" | "down";
  clarification?: ClarificationQuestion;
  matchedWorkflow?: WorkflowDefinition;
  processSteps?: ProcessStepItem[];
  governancePreview?: GovernancePreviewData;
  needsRecording?: {
    surface: string;
    targetHints?: { urls?: string[]; app_names?: string[]; paths?: string[] };
  };
  capabilityResult?: CapabilityResultData;
  clarifySurface?: ClarifySurfaceData;
  events?: any[];
  proposedPlan?: {
    workflow: WorkflowDefinition;
    estimatedSteps: number;
    risk: RiskLevel;
    summary: string;
  };
};

export type ConversationPhase = "idle" | "understanding_request" | "streaming_response" | "asking_question" | "preparing_plan" | "ready_for_approval";

export interface AIServiceContext {
  savedWorkflows: WorkflowDefinition[];
  history: ConversationMessage[];
  activeWorkflow?: WorkflowDefinition;
  skipWorkflowSearch?: boolean;
  signal?: AbortSignal;
  provider?: string;
}

export interface AIService {
  processGoal(goal: string, context: AIServiceContext): Promise<ConversationMessage>;
  resolveClarification(questionId: string, answer: string, context: AIServiceContext): Promise<ConversationMessage>;
}

const workflowRisk = (workflow: WorkflowDefinition): RiskLevel => {
  const risks = workflow.steps.filter((step) => step.enabled).map((step) => step.risk);
  if (risks.includes("critical")) return "critical";
  if (risks.includes("high")) return "high";
  if (risks.includes("medium")) return "medium";
  return "low";
};

const matchesNamedDestination = (query: string, workflow: WorkflowDefinition): boolean => {
  const normalizedQuery = query.toLowerCase();
  const workflowText = [
    workflow.title,
    workflow.intent,
    ...workflow.steps.map((step) => `${step.name} ${step.notes || ""}`),
  ].join(" ").toLowerCase();
  const destinations: Record<string, string[]> = {
    "google maps": ["google maps", "maps"],
    wikipedia: ["wikipedia", "wikipidia"],
  };
  const requestedDestination = Object.entries(destinations).find(([name]) => normalizedQuery.includes(name));
  return !requestedDestination || requestedDestination[1].some((alias) => workflowText.includes(alias));
};

class WorkflowAssistantService implements AIService {
  async processGoal(goal: string, context: AIServiceContext): Promise<ConversationMessage> {
    const trimmed = goal.trim();
    if (!trimmed) throw new Error("Enter a task to continue.");
    const lower = trimmed.toLowerCase();
    if (["what can you do", "how do you work", "who are you", "explain permissions", "how do approvals work", "how do workflow approvals work", "help"].some((phrase) => lower.includes(phrase))) {
      return {
        id: `msg_info_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "answer_only",
        text: "WhistleCode turns task descriptions and reviewed demonstrations into editable workflows. You can inspect each step, limit where it may run, approve sensitive actions, and review the activity history. No actions were proposed or run for this question.",
      };
    }
    const previousDraft = [...context.history].reverse().find((message) => message.proposedPlan)?.proposedPlan?.workflow;
    const activeIsNewer = Boolean(context.activeWorkflow && previousDraft
      && context.activeWorkflow.workflow_id === previousDraft.workflow_id
      && context.activeWorkflow.version > previousDraft.version);
    const candidateWorkflow = activeIsNewer ? context.activeWorkflow : previousDraft?.steps.length ? previousDraft : context.activeWorkflow;
    const explicitRevisionVerb = /\b(revise|edit|modify|update|change|adjust|fix|repair|heal|correct|troubleshoot|resolve)\b/i.test(trimmed);
    const namesWorkflowPart = /\b(workflow|plan|step|action|selector|target|timeout|wait)\b/i.test(trimmed);
    const refersToCurrentWork = /\b(this|that|it|current|existing|previous|saved)\b/i.test(trimmed);
    const asksToFix = /\b(fix|repair|heal|correct|troubleshoot|resolve|broken|failing|failed|error|timeout)\b/i.test(trimmed);
    const explicitlyRevising = Boolean(candidateWorkflow && (
      (explicitRevisionVerb && namesWorkflowPart) ||
      (/\b(add|remove|delete|rename|reorder|replace|make)\b/i.test(trimmed) && refersToCurrentWork) ||
      asksToFix
    ));
    const currentWorkflow = explicitlyRevising ? candidateWorkflow : undefined;

    // Handle explicit recording / re-recording request
    const asksToRecord = /\b(re-record|re record|teach again|record again|record (?:this|the|again|browser|desktop))\b/i.test(trimmed) && !explicitlyRevising;
    if (asksToRecord) {
      const surface = candidateWorkflow?.allowed_origins?.length ? "browser" : "browser";
      const targetHints = {
        urls: candidateWorkflow?.allowed_origins || [],
      };
      return {
        id: `msg_rec_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "action_proposal",
        text: `Let's demonstrate and record this task on the browser to capture updated element targets and actions.`,
        needsRecording: {
          surface,
          targetHints,
        },
        capabilityResult: {
          outcome: "NEEDS_RECORDING",
          severity: "amber",
          reason: "Demonstration recording requested to teach or fix steps.",
          surface,
        },
      };
    }

    // Handle explicit integration fix / connect request
    const asksToFixIntegration = /\b(fix|connect|reconnect|configure|setup)\b/i.test(trimmed) &&
      /\b(integration|trello|google sheets|sheets|spreadsheet|gmail|discord|github|slack|nango)\b/i.test(trimmed) && !explicitlyRevising;
    if (asksToFixIntegration) {
      let integName = "Integration";
      if (/trello/i.test(trimmed)) integName = "Trello";
      else if (/sheet/i.test(trimmed)) integName = "Google Sheets";
      else if (/gmail|email/i.test(trimmed)) integName = "Gmail";
      else if (/discord/i.test(trimmed)) integName = "Discord";
      else if (/github/i.test(trimmed)) integName = "GitHub";
      else if (/slack/i.test(trimmed)) integName = "Slack";

      return {
        id: `msg_integ_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "action_proposal",
        text: `To connect and configure **${integName}**, open the Integration Hub to manage OAuth credentials or server tokens.`,
        capabilityResult: {
          outcome: "MISSING_INTEGRATION",
          severity: "amber",
          reason: `${integName} connection required.`,
        },
      };
    }

    const search = currentWorkflow?.steps.length || context.skipWorkflowSearch
      ? { results: [] }
      : await api.searchWorkflows(trimmed, context.signal);
    const matched = (search.results || []).find((item: any) =>
      item.relevance_score >= 5 && matchesNamedDestination(trimmed, item as WorkflowDefinition)
    );
    if (matched) {
      const workflow = matched as WorkflowDefinition;
      return {
        id: `msg_match_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "action_proposal",
        text: `I found a saved workflow that may fit: “${workflow.title}”. Review it before continuing. No actions have been run.`,
        matchedWorkflow: workflow,
        proposedPlan: {
          workflow,
          estimatedSteps: workflow.steps.length,
          risk: workflowRisk(workflow),
          summary: `${workflow.steps.length} saved steps are ready for review.`,
        },
      };
    }
    const result = currentWorkflow?.steps.length
      ? await api.reviseWorkflow(currentWorkflow, trimmed, context.signal, context.provider)
      : await api.proposeGoal(trimmed, context.signal, context.provider);

    if (result.status === "needs_recording") {
      return {
        id: `msg_rec_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "action_proposal",
        text: result.message || `No existing workflow or tool was found. Teach WhistleCode by recording the task on ${result.surface || "browser"}.`,
        needsRecording: {
          surface: result.surface || "browser",
          targetHints: result.target_hints,
        },
        capabilityResult: {
          outcome: "NEEDS_RECORDING",
          severity: "amber",
          reason: result.message || "No matching workflow in capability registry.",
          surface: result.surface || "browser",
        },
        events: result.events,
      };
    }

    if (result.status === "unsupported") {
      return {
        id: `msg_unsupp_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "answer_only",
        text: `⚠️ **Unsupported Task**: ${result.message || "This task cannot be automated under WhistleCode safety policy."}`,
        capabilityResult: {
          outcome: "UNSUPPORTED",
          severity: "red",
          reason: result.message || "Task is outside supported capability scope or violates policy.",
        },
        events: result.events,
      };
    }

    if (result.status === "missing_integration") {
      const integId = result.missing_integration || "";
      const integName = result.integration?.name || (integId === "integ_trello" ? "Trello" : integId === "integ_google_sheets" ? "Google Sheets" : integId === "integ_gmail" ? "Gmail" : integId === "integ_discord" ? "Discord" : integId);
      return {
        id: `msg_integ_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "answer_only",
        text: `🔌 **Missing Integration**: ${result.message || `${integName} is not connected.`}\n\nPlease connect **${integName}** to execute this task.`,
        capabilityResult: {
          outcome: "MISSING_INTEGRATION",
          severity: "amber",
          reason: result.message || `Required integration ${integName} is not connected.`,
        },
        events: result.events,
      };
    }

    if (result.status === "action_proposal" && result.workflow) {
      const wf = result.workflow as WorkflowDefinition;
      return {
        id: `msg_plan_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "action_proposal",
        text: result.message || `Prepared execution plan: “${wf.title}”. Review actions below before approving execution.`,
        matchedWorkflow: wf,
        capabilityResult: {
          outcome: "COMPOSABLE_PLAN",
          severity: "green",
          reason: result.summary || `Plan ready with ${wf.steps.length} step(s).`,
        },
        events: result.events,
        proposedPlan: {
          workflow: wf,
          estimatedSteps: wf.steps.length,
          risk: workflowRisk(wf),
          summary: result.summary || `${wf.steps.length} action(s) ready for review and execution.`,
        },
      };
    }

    if (result.status === "existing_workflow" && result.workflow) {
      const existingWf = result.workflow as WorkflowDefinition;
      return {
        id: `msg_match_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "action_proposal",
        text: result.message || `I found an existing workflow: “${existingWf.title}”. Review it before continuing.`,
        matchedWorkflow: existingWf,
        capabilityResult: {
          outcome: "EXISTING_WORKFLOW",
          severity: "green",
          reason: result.message || `Found existing saved workflow '${existingWf.title}'.`,
        },
        events: result.events,
        proposedPlan: {
          workflow: existingWf,
          estimatedSteps: existingWf.steps.length,
          risk: workflowRisk(existingWf),
          summary: result.summary || `${existingWf.steps.length} saved steps ready for review.`,
        },
      };
    }

    if (result.status === "clarification_needed" && result.clarifications?.length) {
      const clarification = result.clarifications[0] as ClarificationQuestion;
      const isSurfaceChoice = clarification.id === "clarify_surface";
      return {
        id: `msg_clarify_${Date.now().toString(36)}`,
        sender: "ai",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "clarification_request",
        text: result.message || "I need one detail before I can prepare the workflow draft.",
        clarification,
        capabilityResult: isSurfaceChoice ? {
          outcome: "CLARIFY_SURFACE",
          severity: "amber",
          reason: result.message || "Execution surface is ambiguous.",
        } : undefined,
        clarifySurface: isSurfaceChoice ? {
          question: clarification.question,
          explanation: clarification.explanation,
          options: clarification.options,
          surfaceOptions: [
            { surface: "browser", label: "Web Browser", description: "Automate a website or web application", available: true },
            { surface: "desktop", label: "Desktop Application", description: "Native OS / Windows software (Desktop driver currently unavailable)", available: false },
          ],
        } : undefined,
        events: result.events,
      };
    }
    const workflow = result.workflow as WorkflowDefinition | undefined;
    if (!workflow?.steps?.length) {
      throw new Error("No workflow draft was returned. Add the website and the result you want, then try again.");
    }
    return {
      id: `msg_draft_${Date.now().toString(36)}`,
      sender: "ai",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "action_proposal",
      text: currentWorkflow?.steps.length
        ? `I prepared version ${workflow.version} of “${workflow.title}” from your request. Review the revised steps and scope before approval. Nothing has been run.`
        : `WhistleCode prepared a draft with ${workflow.steps.length} steps. Review the targets, actions, arguments, risk, and permissions before approval. No actions have been run.`,
      capabilityResult: {
        outcome: "COMPOSABLE_PLAN",
        severity: "green",
        reason: result.summary || "Synthesized executable action plan matching task representation.",
      },
      events: result.events,
      proposedPlan: {
        workflow,
        estimatedSteps: workflow.steps.length,
        risk: (result.risk as RiskLevel) || workflowRisk(workflow),
        summary: result.summary || `${workflow.steps.length} draft steps are ready for review.`,
      },
    };
  }

  async resolveClarification(_questionId: string, answer: string, context: AIServiceContext): Promise<ConversationMessage> {
    const clarification = [...context.history].reverse().find((message) => message.clarification?.id === _questionId)?.clarification;
    const userMessages = context.history.filter((message) => message.sender === "user").map((message) => message.text);
    const originalGoal = userMessages.find((text) => !text.startsWith("Selected preference:")) || "Create a workflow plan";
    const previousAnswers = userMessages.filter((text) => text.startsWith("Selected preference:"));
    const resolved = [
      ...previousAnswers,
      `Question: ${clarification?.question || "Clarification"}\nAnswer: ${answer}`,
    ];
    const clarifiedGoal = `${originalGoal}\n\nResolved clarification answers (use these decisions; do not ask them again):\n${resolved.join("\n")}`;
    return this.processGoal(clarifiedGoal, { ...context, skipWorkflowSearch: true });
  }
}

export const defaultAIService: AIService = new WorkflowAssistantService();
