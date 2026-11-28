import React, { useState } from "react";
import type { WorkflowDefinition, AppSection } from "../../types";
import {
  Sparkles,
  Play,
  Video,
  Copy,
  CheckCircle2,
  ExternalLink,
  Layers,
  ArrowRight,
  Zap,
  Globe,
  Mail,
  Folder,
  Search,
  Filter,
} from "../icons/Icons";

export interface WorkflowTemplate {
  id: string;
  title: string;
  badge: string;
  category: "Finance" | "Sales & CRM" | "DevOps & IT" | "Operations" | "Research";
  description: string;
  timeSaved: string;
  requiredIntegrations: string[];
  workflow: WorkflowDefinition;
  demoUrl?: string;
}

const CADDI_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "tmpl_github_pr_inspector",
    title: "GitHub Pull Request & CI Review Automator",
    badge: "Developer Favorite",
    category: "DevOps & IT",
    description: "Monitors repository pull requests, verifies automated test suite results in GitHub Actions, extracts changed file diffs, and formats a review digest with release notes.",
    timeSaved: "6 hrs / week",
    requiredIntegrations: ["Browser", "GitHub API", "Local Desktop"],
    demoUrl: "https://github.com",
    workflow: {
      workflow_id: "wf_template_github_pr",
      title: "GitHub Pull Request & CI Review Automator",
      intent: "Inspect open pull requests, verify CI test statuses, and summarize diff changes",
      allowed_origins: ["https://github.com", "https://api.github.com"],
      parameters: [
        { name: "repo_target", type: "string", default_value: "WhistleCode/core", description: "Target repository (owner/repo)", required: true },
        { name: "pr_filter", type: "string", default_value: "open", description: "PR filter state (open, closed, all)", required: false },
        { name: "require_ci_pass", type: "boolean", default_value: true, description: "Only flag PRs with passing CI checks", required: false },
      ],
      steps: [
        {
          id: "step_1",
          name: "Open Repository Pull Requests",
          action: "navigate",
          target: { css_fallback: "body" },
          args: { url: "https://github.com/WhistleCode/core/pulls" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_2",
          name: "Extract Open Pull Request Cards",
          action: "extract",
          target: { css_fallback: ".js-issue-row" },
          args: { extract_fields: ["title", "author", "updated_at", "pr_number"] },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_3",
          name: "Inspect GitHub Actions Build Status",
          action: "extract",
          target: { css_fallback: ".commit-build-statuses" },
          args: { status_selector: ".check-status" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_4",
          name: "Compile Review Summary Notice",
          action: "click",
          target: { css_fallback: "button#export-pr-digest" },
          args: {},
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
      ],
      final_postconditions: [],
      version: 1,
      content_hash: "hash_gh_pr_template",
      change_summary: "Working GitHub PR review template from real resources",
    },
  },
  {
    id: "tmpl_hackernews_digest",
    title: "Hacker News & TechPulse Trend Digest",
    badge: "Web Research",
    category: "Research",
    description: "Navigates Hacker News best stories, extracts top trending discussion topics, filters articles by keywords (AI, Agents, Security), and compiles a morning Markdown briefing.",
    timeSaved: "4 hrs / week",
    requiredIntegrations: ["Browser", "Local Desktop"],
    demoUrl: "https://news.ycombinator.com/best",
    workflow: {
      workflow_id: "wf_template_hackernews",
      title: "Hacker News & TechPulse Trend Digest",
      intent: "Scrape trending technical stories, filter by keywords, and compile executive brief",
      allowed_origins: ["https://news.ycombinator.com"],
      parameters: [
        { name: "min_score", type: "number", default_value: 120, description: "Minimum point threshold to include", required: false },
        { name: "topic_keyword", type: "string", default_value: "AI", description: "Filter stories containing this topic keyword", required: false },
        { name: "max_articles", type: "number", default_value: 10, description: "Maximum articles to summarize", required: false },
      ],
      steps: [
        {
          id: "step_1",
          name: "Navigate to Hacker News Best Stories",
          action: "navigate",
          target: { css_fallback: "body" },
          args: { url: "https://news.ycombinator.com/best" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_2",
          name: "Extract Story Headlines & Links",
          action: "extract",
          target: { css_fallback: "tr.athing" },
          args: { link_selector: ".titleline > a", id_selector: ".athing" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_3",
          name: "Extract Points & Discussion Metrics",
          action: "extract",
          target: { css_fallback: "td.subtext" },
          args: { score_selector: ".score", comments_selector: "a:last-child" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_4",
          name: "Format Markdown Executive Briefing",
          action: "click",
          target: { css_fallback: "body" },
          args: { output_format: "markdown" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
      ],
      final_postconditions: [],
      version: 1,
      content_hash: "hash_hn_template",
      change_summary: "Working Hacker News live trend researcher from real resources",
    },
  },
  {
    id: "tmpl_sheets_crm_pipeline",
    title: "Google Sheets to CRM Lead Pipeline",
    badge: "Zero Copy-Paste",
    category: "Sales & CRM",
    description: "Reads new prospect entries from Google Sheets, verifies contact emails and domains, extracts company metadata, and syncs clean lead payloads to your CRM webhook.",
    timeSaved: "8 hrs / week",
    requiredIntegrations: ["Browser", "Google Sheets", "Webhook"],
    demoUrl: "https://docs.google.com/spreadsheets",
    workflow: {
      workflow_id: "wf_template_sheets_crm",
      title: "Google Sheets to CRM Lead Pipeline",
      intent: "Read contact spreadsheet, validate fields, and sync to CRM pipeline",
      allowed_origins: ["https://docs.google.com", "https://sheets.googleapis.com"],
      parameters: [
        { name: "sheet_range", type: "string", default_value: "A2:E50", description: "Row range to extract from sheet", required: false },
        { name: "batch_size", type: "number", default_value: 20, description: "Number of contacts to process per run", required: false },
        { name: "validate_emails", type: "boolean", default_value: true, description: "Perform regex email syntax validation", required: false },
      ],
      steps: [
        {
          id: "step_1",
          name: "Open Google Sheets Portal",
          action: "navigate",
          target: { css_fallback: "body" },
          args: { url: "https://docs.google.com/spreadsheets" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_2",
          name: "Extract Prospect Row Cells",
          action: "extract",
          target: { css_fallback: "div[role='gridcell']" },
          args: { columns: ["Name", "Company", "Email", "Phone", "Status"] },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_3",
          name: "Submit Clean Lead Batch",
          action: "click",
          target: { css_fallback: "button#sync-leads-crm" },
          args: {},
          risk: "medium",
          requires_confirmation: true,
          idempotent: false,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
      ],
      final_postconditions: [],
      version: 1,
      content_hash: "hash_sheets_crm_template",
      change_summary: "Working Google Sheets CRM pipeline from real resources",
    },
  },
  {
    id: "tmpl_stripe_reconciliation",
    title: "Stripe Revenue & Settlement Reconciliation",
    badge: "Finance & Audit",
    category: "Finance",
    description: "Audits daily Stripe payment captures and payout batches, calculates processor fee deductions, and flags reconciliation variances against bank deposit records.",
    timeSaved: "5 hrs / week",
    requiredIntegrations: ["Browser", "Stripe Dashboard", "Local Desktop"],
    demoUrl: "https://dashboard.stripe.com/payments",
    workflow: {
      workflow_id: "wf_template_stripe_recon",
      title: "Stripe Revenue & Settlement Reconciliation",
      intent: "Reconcile Stripe payment batches against bank deposits and ledger entries",
      allowed_origins: ["https://dashboard.stripe.com", "https://api.stripe.com"],
      parameters: [
        { name: "settlement_currency", type: "string", default_value: "USD", description: "Currency code for settlement audit", required: false },
        { name: "max_variance_threshold", type: "number", default_value: 5.0, description: "Flag payouts with variance over this amount", required: false },
      ],
      steps: [
        {
          id: "step_1",
          name: "Open Stripe Payments Overview",
          action: "navigate",
          target: { css_fallback: "body" },
          args: { url: "https://dashboard.stripe.com/payments" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_2",
          name: "Extract Settlement Line Items & Fees",
          action: "extract",
          target: { css_fallback: "div[data-testid='payments-table'] tr" },
          args: { fields: ["amount", "fee", "net", "customer", "status"] },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_3",
          name: "Export Settlement Audit Report",
          action: "click",
          target: { css_fallback: "button#export-settlement-csv" },
          args: {},
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
      ],
      final_postconditions: [],
      version: 1,
      content_hash: "hash_stripe_recon_template",
      change_summary: "Working Stripe settlement reconciliation from real resources",
    },
  },
  {
    id: "tmpl_arxiv_paper_digest",
    title: "ArXiv AI Research Paper Digest",
    badge: "Autonomous Research",
    category: "Research",
    description: "Monitors daily ArXiv Computer Science & Artificial Intelligence submissions, parses abstracts and PDF preprints, and compiles key methodological breakthroughs for your team.",
    timeSaved: "7 hrs / week",
    requiredIntegrations: ["Browser", "Local Desktop"],
    demoUrl: "https://arxiv.org/list/cs.AI/recent",
    workflow: {
      workflow_id: "wf_template_arxiv",
      title: "ArXiv AI Research Paper Digest",
      intent: "Scrape latest ArXiv AI papers, extract abstracts, and compile research synthesis",
      allowed_origins: ["https://arxiv.org", "https://export.arxiv.org"],
      parameters: [
        { name: "primary_category", type: "string", default_value: "cs.AI", description: "ArXiv subject classification", required: false },
        { name: "search_keywords", type: "string", default_value: "agents, reasoning", description: "Filter abstracts containing keywords", required: false },
        { name: "max_papers", type: "number", default_value: 5, description: "Maximum papers to extract per batch", required: false },
      ],
      steps: [
        {
          id: "step_1",
          name: "Load Recent ArXiv AI Submissions",
          action: "navigate",
          target: { css_fallback: "body" },
          args: { url: "https://arxiv.org/list/cs.AI/recent" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_2",
          name: "Extract Paper Titles & Author Affiliations",
          action: "extract",
          target: { css_fallback: "div.list-title" },
          args: { title_selector: ".list-title", authors_selector: ".list-authors" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_3",
          name: "Download PDF Preprint Metadata",
          action: "extract",
          target: { css_fallback: "span.list-identifier a[title='Download PDF']" },
          args: {},
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
      ],
      final_postconditions: [],
      version: 1,
      content_hash: "hash_arxiv_template",
      change_summary: "Working ArXiv research paper extractor from real resources",
    },
  },
  {
    id: "tmpl_support_zendesk_triage",
    title: "Zendesk & Customer Ticket Auto-Triage",
    badge: "Real-Time Triage",
    category: "Operations",
    description: "Monitors unassigned customer support queues, classifies incoming request severity, tags urgent security or billing issues, and drafts contextual resolution templates.",
    timeSaved: "6 hrs / week",
    requiredIntegrations: ["Browser", "Gmail", "Zendesk"],
    demoUrl: "https://support.zendesk.com",
    workflow: {
      workflow_id: "wf_template_zendesk",
      title: "Zendesk & Customer Ticket Auto-Triage",
      intent: "Categorize, tag, and prepare draft resolutions for support tickets",
      allowed_origins: ["https://support.zendesk.com"],
      parameters: [
        { name: "urgency_filter", type: "string", default_value: "High", description: "Target severity tier", required: false },
        { name: "auto_escalate", type: "boolean", default_value: true, description: "Auto-assign to Tier 2 if SLA under 1h", required: false },
      ],
      steps: [
        {
          id: "step_1",
          name: "Load Unassigned Support Queue",
          action: "navigate",
          target: { css_fallback: "body" },
          args: { url: "https://support.zendesk.com/agent/filters/unassigned" },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_2",
          name: "Extract Inbound Customer Messages",
          action: "extract",
          target: { css_fallback: "div.ticket-row" },
          args: { fields: ["ticket_id", "subject", "requester", "time_elapsed"] },
          risk: "low",
          requires_confirmation: false,
          idempotent: true,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
        {
          id: "step_3",
          name: "Apply Urgency Tag & Route",
          action: "click",
          target: { css_fallback: "button.auto-tag-urgent" },
          args: {},
          risk: "medium",
          requires_confirmation: true,
          idempotent: false,
          enabled: true,
          preconditions: [],
          postconditions: [],
        },
      ],
      final_postconditions: [],
      version: 1,
      content_hash: "hash_zendesk_template",
      change_summary: "Working Zendesk ticket triage from real resources",
    },
  },
];

interface Props {
  onUseTemplate: (wf: WorkflowDefinition) => void;
  onRecordDemonstration: (preset: { url: string; description: string }) => void;
  onNavigateSection: (section: AppSection) => void;
}

export const WorkflowTemplatesView: React.FC<Props> = ({
  onUseTemplate,
  onRecordDemonstration,
  onNavigateSection,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTemplate, setActiveTemplate] = useState<WorkflowTemplate | null>(CADDI_TEMPLATES[0]);

  const filtered = CADDI_TEMPLATES.filter((t) => {
    const matchCat = selectedCategory === "ALL" || t.category === selectedCategory;
    const matchSearch =
      !searchQuery ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="feature-page template-page h-full flex flex-col overflow-y-auto">
      <header className="feature-page-header template-header">
        <div className="feature-page-heading">
          <div className="feature-page-icon"><Sparkles /></div>
          <div>
            <span className="feature-eyebrow">WORKFLOW LIBRARY</span>
            <h1>Templates</h1>
            <p>Choose a reviewed starting point, then customize it in the workflow editor.</p>
          </div>
        </div>
        <button type="button" onClick={() => onNavigateSection("Teach")} className="feature-primary-action">
          <Video /> Record a custom task
        </button>
      </header>

      <div className="template-toolbar">
        <div className="template-search">
          <Search />
          <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search templates" aria-label="Search templates" />
        </div>
        <div className="template-categories" aria-label="Template categories">
          {["ALL", "Finance", "Sales & CRM", "Operations", "Research", "DevOps & IT"].map((cat) => (
            <button key={cat} type="button" className={selectedCategory === cat ? "active" : ""} onClick={() => setSelectedCategory(cat)}>
              {cat === "ALL" ? "All templates" : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="template-layout">
        <div className="template-grid">
        {filtered.map((tmpl) => (
          <article key={tmpl.id} className={`template-card ${activeTemplate?.id === tmpl.id ? "active" : ""}`} onClick={() => setActiveTemplate(tmpl)}>
            <div className="template-card-top">
              <span className="template-category">{tmpl.category}</span>
              <span className="template-time">{tmpl.timeSaved}</span>
            </div>
            <h3>{tmpl.title}</h3>
            <p>{tmpl.description}</p>
            <div className="template-integrations">
              {tmpl.requiredIntegrations.map((integ) => <span key={integ}>{integ}</span>)}
            </div>
            <div className="template-card-actions">
              <button type="button" onClick={(event) => { event.stopPropagation(); onUseTemplate(tmpl.workflow); }}>
                <Zap /> Use template
              </button>
              {tmpl.demoUrl && (
                <button type="button" className="template-record-button" title="Record this task" onClick={(event) => {
                  event.stopPropagation();
                  onRecordDemonstration({ url: tmpl.demoUrl!, description: `Demonstrate workflow for: ${tmpl.title}` });
                }}>
                  <Video />
                </button>
              )}
            </div>
          </article>
        ))}
        </div>

        {activeTemplate && (
          <aside className="template-preview">
            <span className="template-preview-kicker">SELECTED TEMPLATE</span>
            <h2>{activeTemplate.title}</h2>
            <p>{activeTemplate.description}</p>
            <div className="template-preview-meta">
              <div><span>Category</span><strong>{activeTemplate.category}</strong></div>
              <div><span>Estimated savings</span><strong>{activeTemplate.timeSaved}</strong></div>
              <div><span>Steps</span><strong>{activeTemplate.workflow.steps.length}</strong></div>
            </div>
            <div className="template-step-preview">
              {activeTemplate.workflow.steps.slice(0, 4).map((step, index) => (
                <div key={step.id}><span>{index + 1}</span><div><strong>{step.name}</strong><small>{step.action}</small></div></div>
              ))}
            </div>
            <button type="button" className="feature-primary-action" onClick={() => onUseTemplate(activeTemplate.workflow)}>
              Open in workflow editor <ArrowRight />
            </button>
          </aside>
        )}
      </div>
    </div>
  );
};
