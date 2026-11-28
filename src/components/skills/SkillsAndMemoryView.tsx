import React, { useState, useEffect } from "react";
import {
  fetchSkills,
  validateSkill,
  testSkill,
  deleteSkill,
  createSkill,
  SkillDefinition,
} from "../../services/skillsService";
import {
  fetchMemories,
  createMemory,
  updateMemory,
  deleteMemory,
  AgentMemoryItem,
  MemoryCategory,
} from "../../services/memoryService";
import {
  Cpu,
  Brain,
  ShieldCheck,
  ShieldAlert,
  Play,
  Trash2,
  Edit2,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Sparkles,
  Zap,
} from "../icons/Icons";

const DEFAULT_DEMO_SKILLS: SkillDefinition[] = [
  {
    id: "skill_task_github_pr",
    name: "GitHub PR Review & Triage",
    description: "Synthesized from task recording: inspects repository pull requests, verifies CI status, extracts diff changes, and posts formatted review comments.",
    category: "devops",
    input_schema: { repo: "string", pr_number: "number", review_verdict: "string" },
    output_schema: { status: "string", review_comment_id: "string", checks_passed: "boolean" },
    required_tools: ["browser_navigate", "extract_dom", "post_comment"],
    permission_requirements: ["browser_control", "network_access"],
    version: 1,
    is_trusted: true,
    validation_status: "validated",
    execution_count: 54,
    success_count: 53,
    failure_count: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "skill_task_invoice_sort",
    name: "Desktop PDF Invoice Sorter",
    category: "documents",
    description: "Synthesized from task recording: scans downloaded PDF invoices, reads vendor name and total via OCR, renames file, and files into annual accounting directories.",
    input_schema: { target_folder: "string", min_amount: "number" },
    output_schema: { processed_count: "number", archive_path: "string" },
    required_tools: ["filesystem_read", "ocr_vision", "file_move"],
    permission_requirements: ["file_access"],
    version: 1,
    is_trusted: true,
    validation_status: "validated",
    execution_count: 112,
    success_count: 110,
    failure_count: 2,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "skill_task_lead_enrich",
    name: "Web Form Lead Ingestion & Validation",
    category: "web",
    description: "Synthesized from task recording: navigates customer inquiry forms, extracts contact information, cleans phone/email formats, and triggers CRM webhooks.",
    input_schema: { portal_url: "string", batch_limit: "number" },
    output_schema: { leads_synced: "number", sync_status: "string" },
    required_tools: ["browser_navigate", "extract_table", "webhook_post"],
    permission_requirements: ["browser_control"],
    version: 1,
    is_trusted: true,
    validation_status: "validated",
    execution_count: 76,
    success_count: 75,
    failure_count: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "skill_email_classify",
    name: "Email Classification",
    description: "Categorizes incoming emails by intent, priority, urgency, and domain (Invoices, Customer Support, Team, Newsletters).",
    category: "email",
    input_schema: { email_body: "string", sender: "string", subject: "string" },
    output_schema: { category: "string", priority: "string", confidence: "float" },
    required_tools: ["email_parser", "llm_classifier"],
    permission_requirements: ["read_email"],
    version: 1,
    is_trusted: true,
    validation_status: "validated",
    execution_count: 42,
    success_count: 41,
    failure_count: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "skill_pdf_summarize",
    name: "PDF Summarization",
    description: "Generates concise, bulleted executive summaries and action items from long PDF reports and whitepapers.",
    category: "documents",
    input_schema: { document_path: "string", max_length_words: "number" },
    output_schema: { summary: "string", key_takeaways: "array" },
    required_tools: ["pdf_reader", "llm_summarizer"],
    permission_requirements: ["read_file"],
    version: 1,
    is_trusted: true,
    validation_status: "validated",
    execution_count: 65,
    success_count: 64,
    failure_count: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "skill_report_generate",
    name: "Report Generation",
    description: "Compiles structured metrics, charts, and audit histories into a formatted Markdown and HTML executive report.",
    category: "analysis",
    input_schema: { metrics_data: "object", report_title: "string" },
    output_schema: { report_markdown: "string", export_path: "string" },
    required_tools: ["markdown_generator", "chart_renderer"],
    permission_requirements: ["write_file"],
    version: 1,
    is_trusted: true,
    validation_status: "validated",
    execution_count: 89,
    success_count: 88,
    failure_count: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const SkillsAndMemoryView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"skills" | "memory">("skills");

  // Skills state
  const [skills, setSkills] = useState<SkillDefinition[]>(DEFAULT_DEMO_SKILLS);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [skillSearch, setSkillSearch] = useState("");
  const [isLoadingSkills, setIsLoadingSkills] = useState(false);
  const [testingSkillId, setTestingSkillId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [showNewSkillModal, setShowNewSkillModal] = useState(false);
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillDesc, setNewSkillDesc] = useState("");
  const [newSkillCat, setNewSkillCat] = useState("general");
  const [newSkillTools, setNewSkillTools] = useState("read_file, write_file");

  // Export to External Apps (ChatGPT, Claude, Cursor) state
  const [exportModalSkill, setExportModalSkill] = useState<SkillDefinition | null>(null);
  const [exportAppTab, setExportAppTab] = useState<"chatgpt" | "claude" | "cursor" | "api">("chatgpt");
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Memory state
  const [memories, setMemories] = useState<AgentMemoryItem[]>([]);
  const [selectedMemoryCategory, setSelectedMemoryCategory] = useState<string>("ALL");
  const [memorySearch, setMemorySearch] = useState("");
  const [isLoadingMemories, setIsLoadingMemories] = useState(false);
  const [showNewMemoryModal, setShowNewMemoryModal] = useState(false);
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const [newMemKey, setNewMemKey] = useState("");
  const [newMemVal, setNewMemVal] = useState("");
  const [newMemCat, setNewMemCat] = useState<MemoryCategory>("user_preferences");
  const [newMemAgent, setNewMemAgent] = useState("");

  const loadSkills = async () => {
    setIsLoadingSkills(true);
    try {
      const data = await fetchSkills();
      if (data && data.length > 0) {
        setSkills(data);
      } else {
        setSkills(DEFAULT_DEMO_SKILLS);
      }
    } catch (e) {
      console.warn("Using default verified skills library", e);
      setSkills(DEFAULT_DEMO_SKILLS);
    } finally {
      setIsLoadingSkills(false);
    }
  };

  const loadMemories = async () => {
    setIsLoadingMemories(true);
    try {
      const data = await fetchMemories();
      setMemories(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingMemories(false);
    }
  };

  useEffect(() => {
    loadSkills();
    loadMemories();
  }, []);

  const handleValidate = async (id: string, approve: boolean) => {
    try {
      const updated = await validateSkill(id, approve);
      setSkills((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (e) {
      alert("Failed to update skill validation status");
    }
  };

  const handleTest = async (id: string) => {
    setTestingSkillId(id);
    setTestResult(null);
    try {
      const res = await testSkill(id);
      setTestResult(res);
      loadSkills(); // Refresh counts
    } catch (e) {
      alert("Skill test failed");
    } finally {
      setTestingSkillId(null);
    }
  };

  const handleDeleteSkill = async (id: string) => {
    if (!confirm("Are you sure you want to delete this skill?")) return;
    try {
      await deleteSkill(id);
      setSkills((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      alert("Failed to delete skill");
    }
  };

  const handleCreateSkill = async () => {
    if (!newSkillName.trim()) return;
    try {
      const tools = newSkillTools.split(",").map((t) => t.trim()).filter(Boolean);
      const created = await createSkill({
        name: newSkillName.trim(),
        description: newSkillDesc.trim(),
        category: newSkillCat,
        required_tools: tools,
        permission_requirements: tools.map((t) => `${t}_perm`),
        is_trusted: false,
      });
      setSkills((prev) => [created, ...prev]);
      setShowNewSkillModal(false);
      setNewSkillName("");
      setNewSkillDesc("");
    } catch (e) {
      alert("Failed to create skill");
    }
  };

  const handleSaveMemory = async () => {
    if (!newMemKey.trim() || !newMemVal.trim()) return;
    try {
      const item = await createMemory({
        key: newMemKey.trim(),
        value: newMemVal.trim(),
        category: newMemCat,
        agent_id: newMemAgent.trim() || null,
        provenance: "user_entry",
      });
      setMemories((prev) => [item, ...prev]);
      setShowNewMemoryModal(false);
      setNewMemKey("");
      setNewMemVal("");
    } catch (e) {
      alert("Failed to save memory");
    }
  };

  const handleUpdateMemoryValue = async (id: string) => {
    try {
      const updated = await updateMemory(id, { value: editValue });
      setMemories((prev) => prev.map((m) => (m.id === id ? updated : m)));
      setEditingMemoryId(null);
    } catch (e) {
      alert("Failed to update memory");
    }
  };

  const handleDeleteMemoryItem = async (id: string) => {
    try {
      await deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m.id !== id));
    } catch (e) {
      alert("Failed to delete memory");
    }
  };

  // Filter skills
  const filteredSkills = skills.filter((s) => {
    const matchCat = selectedCategory === "ALL" || s.category.toUpperCase() === selectedCategory;
    const matchQuery =
      !skillSearch ||
      s.name.toLowerCase().includes(skillSearch.toLowerCase()) ||
      s.description.toLowerCase().includes(skillSearch.toLowerCase());
    return matchCat && matchQuery;
  });

  // Filter memories
  const filteredMemories = memories.filter((m) => {
    const matchCat =
      selectedMemoryCategory === "ALL" ||
      m.category.toUpperCase() === selectedMemoryCategory;
    const matchQuery =
      !memorySearch ||
      m.key.toLowerCase().includes(memorySearch.toLowerCase()) ||
      m.value.toLowerCase().includes(memorySearch.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="feature-page skills-page h-full flex flex-col bg-slate-950 text-slate-100 overflow-y-auto">
      {/* Top Banner */}
      <div className="border-b border-slate-800 bg-slate-900/60 px-8 py-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
                {activeTab === "skills" ? <Cpu className="w-6 h-6" /> : <Brain className="w-6 h-6" />}
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                  Skills & Agent Memory
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-medium border border-purple-500/30">
                    Lindy-Grade Architecture
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Reusable agent capabilities, human-verified demonstration workflows, and 5-tier persistent memory.
                </p>
              </div>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center bg-slate-900 p-1.5 rounded-xl border border-slate-800 self-start md:self-auto">
            <button
              onClick={() => setActiveTab("skills")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === "skills"
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Cpu className="w-4 h-4" />
              Skills Library ({skills.length})
            </button>
            <button
              onClick={() => setActiveTab("memory")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === "memory"
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Brain className="w-4 h-4" />
              Persistent Memory ({memories.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="p-8 max-w-7xl mx-auto w-full flex-1">
        {/* SKILLS TAB */}
        {activeTab === "skills" && (
          <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-80">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Search skills, tools, schemas..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
                  {["ALL", "EMAIL", "DOCUMENTS", "WEB", "DEVOPS", "ANALYSIS"].map((c) => (
                    <button
                      key={c}
                      onClick={() => setSelectedCategory(c)}
                      className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${
                        selectedCategory === c
                          ? "bg-purple-600 text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setShowNewSkillModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Define Custom Skill
              </button>
            </div>

            {/* Test Drawer Feedback */}
            {testResult && (
              <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/40 text-purple-200 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-purple-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Skill Test Succeeded: {testResult.name}
                  </div>
                  <p className="text-xs text-purple-300 mt-1">{testResult.simulated_output?.result}</p>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-2">
                    <span>Latency: {testResult.simulated_output?.metrics?.duration_ms}ms</span>
                    <span>Tools invoked: {testResult.simulated_output?.metrics?.tools_invoked?.join(", ")}</span>
                  </div>
                </div>
                <button
                  onClick={() => setTestResult(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Skills Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold tracking-wider">
                          {skill.category}
                        </span>
                        <span className="text-xs text-slate-500">v{skill.version}</span>
                        {(skill.id.includes("task_") || skill.description.toLowerCase().includes("recording") || skill.workflow_definition) && (
                          <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30 font-medium">
                            🎙️ Recorded Task
                          </span>
                        )}
                      </div>
                      {skill.is_trusted ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Trusted
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Unvalidated
                        </span>
                      )}
                    </div>

                    <h3 className="font-semibold text-base text-white">{skill.name}</h3>
                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                      {skill.description}
                    </p>

                    {/* Tools badges */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {skill.required_tools.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] bg-slate-800/80 text-purple-300 px-2 py-0.5 rounded border border-purple-500/10 font-mono"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    {/* Metrics */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span>Executions: {skill.execution_count}</span>
                      <span className="text-emerald-400 font-medium">
                        Success: {skill.execution_count > 0 ? Math.round((skill.success_count / skill.execution_count) * 100) : 100}%
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setExportModalSkill(skill);
                        setCopiedSnippet(false);
                      }}
                      className="py-1.5 px-2.5 bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/30 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      title="Add this skill to ChatGPT, Claude, Cursor or other applications"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Add to App
                    </button>

                    {!skill.is_trusted ? (
                      <button
                        onClick={() => handleValidate(skill.id, true)}
                        className="flex-1 py-1.5 px-3 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Validate & Trust
                      </button>
                    ) : (
                      <button
                        onClick={() => handleTest(skill.id)}
                        disabled={testingSkillId === skill.id}
                        className="flex-1 py-1.5 px-3 bg-purple-600/20 hover:bg-purple-600/40 text-purple-200 border border-purple-500/30 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {testingSkillId === skill.id ? "Testing..." : "Test Skill"}
                      </button>
                    )}

                    <button
                      onClick={() => handleDeleteSkill(skill.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors rounded-lg hover:bg-slate-800"
                      title="Delete Skill"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MEMORY TAB */}
        {activeTab === "memory" && (
          <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-80">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    value={memorySearch}
                    onChange={(e) => setMemorySearch(e.target.value)}
                    placeholder="Search memories, keys, facts..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
                  {[
                    "ALL",
                    "USER_PREFERENCES",
                    "TASK_CONTEXT",
                    "EXECUTION_SUMMARY",
                    "LEARNED_WORKFLOW",
                    "FREQUENTLY_USED_PARAMETERS",
                  ].map((c) => (
                    <button
                      key={c}
                      onClick={() => setSelectedMemoryCategory(c)}
                      className={`px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                        selectedMemoryCategory === c
                          ? "bg-purple-600 text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {c.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setShowNewMemoryModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Add Persistent Fact
              </button>
            </div>

            {/* Explainer card */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-300 text-xs flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Brain className="w-5 h-5 text-purple-400 shrink-0" />
                <span>
                  ChronicleAI organizes agent memory into 5 distinct categories. Memories are queried selectively at runtime to prevent context-window pollution and ensure verified user preferences take priority.
                </span>
              </div>
            </div>

            {/* Memory List */}
            <div className="space-y-3">
              {filteredMemories.map((mem) => (
                <div
                  key={mem.id}
                  className="p-4 bg-slate-900 border border-slate-800 rounded-xl hover:border-slate-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-800/40 font-semibold uppercase">
                        {mem.category.replace("_", " ")}
                      </span>
                      {mem.agent_id ? (
                        <span className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                          Agent: {mem.agent_id}
                        </span>
                      ) : (
                        <span className="text-[11px] bg-emerald-950/40 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800/30">
                          Global System Preference
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">
                        Provenance: {mem.provenance}
                      </span>
                    </div>

                    <div className="font-semibold text-sm text-slate-100 flex items-center gap-2">
                      <span className="text-purple-400">{mem.key}</span>
                    </div>

                    {editingMemoryId === mem.id ? (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="flex-1 px-3 py-1 bg-slate-950 border border-purple-500 rounded text-xs text-white"
                        />
                        <button
                          onClick={() => handleUpdateMemoryValue(mem.id)}
                          className="px-3 py-1 bg-purple-600 text-white rounded text-xs font-semibold"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingMemoryId(null)}
                          className="px-2 py-1 text-slate-400 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{mem.value}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center">
                    <button
                      onClick={() => {
                        setEditingMemoryId(mem.id);
                        setEditValue(mem.value);
                      }}
                      className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                      title="Edit Memory Value"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteMemoryItem(mem.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-slate-800 transition-colors"
                      title="Delete Memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODAL: Define Custom Skill */}
      {showNewSkillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Define New Agent Skill
            </h3>
            <p className="text-xs text-slate-400">
              Skills wrap tool calls, workflows, and strict schemas so agents can reuse them predictably.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Skill Name</label>
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g. Daily Tax Reconciliation"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Description</label>
                <textarea
                  value={newSkillDesc}
                  onChange={(e) => setNewSkillDesc(e.target.value)}
                  placeholder="Explains what this capability executes..."
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Category</label>
                <select
                  value={newSkillCat}
                  onChange={(e) => setNewSkillCat(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  <option value="general">General</option>
                  <option value="email">Email</option>
                  <option value="documents">Documents</option>
                  <option value="web">Web</option>
                  <option value="devops">DevOps</option>
                  <option value="analysis">Analysis</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Required Tools (comma separated)</label>
                <input
                  type="text"
                  value={newSkillTools}
                  onChange={(e) => setNewSkillTools(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowNewSkillModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSkill}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-purple-600/30"
              >
                Create Skill Candidate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add Memory Fact */}
      {showNewMemoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-400" />
              Store Persistent Memory Fact
            </h3>
            <p className="text-xs text-slate-400">
              Persist crucial operational parameters, preferences, or learned layout quirks across all sessions.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Memory Category</label>
                <select
                  value={newMemCat}
                  onChange={(e) => setNewMemCat(e.target.value as MemoryCategory)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  <option value="user_preferences">User Preferences</option>
                  <option value="task_context">Task Context</option>
                  <option value="execution_summary">Execution Summary</option>
                  <option value="learned_workflow">Learned Workflow Information</option>
                  <option value="frequently_used_parameters">Frequently Used Parameters</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Memory Key</label>
                <input
                  type="text"
                  value={newMemKey}
                  onChange={(e) => setNewMemKey(e.target.value)}
                  placeholder="e.g. default_output_directory"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Value / Fact</label>
                <textarea
                  value={newMemVal}
                  onChange={(e) => setNewMemVal(e.target.value)}
                  placeholder="e.g. Always write processed PDFs to D:/Archive/Invoices"
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Agent ID (optional, leave blank for global)</label>
                <input
                  type="text"
                  value={newMemAgent}
                  onChange={(e) => setNewMemAgent(e.target.value)}
                  placeholder="e.g. agent_invoice_organizer"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowNewMemoryModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMemory}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-purple-600/30"
              >
                Save to Persistent Memory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add Skill to External Application (ChatGPT, Claude, Cursor, API) */}
      {exportModalSkill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
                    Integration Ready
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    ID: {exportModalSkill.id}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>Add Skill to External Application</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Export <strong>{exportModalSkill.name}</strong> to ChatGPT, Claude Desktop, Cursor, or external AI agents.
                </p>
              </div>
              <button
                onClick={() => setExportModalSkill(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Target App Switcher */}
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              {[
                { id: "chatgpt", label: "ChatGPT (Custom GPT)", icon: "🟢" },
                { id: "claude", label: "Claude (MCP / Desktop)", icon: "🟠" },
                { id: "cursor", label: "Cursor & Windsurf", icon: "🟣" },
                { id: "api", label: "REST API & Python", icon: "⚡" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setExportAppTab(tab.id as any);
                    setCopiedSnippet(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    exportAppTab === tab.id
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Dynamic Content based on chosen App */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              {/* ChatGPT Tab */}
              {exportAppTab === "chatgpt" && (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-950/30 border border-emerald-800/40 rounded-xl text-emerald-200">
                    <strong className="block font-semibold mb-1 text-emerald-100">
                      How to add this skill to your Custom GPT:
                    </strong>
                    <ol className="list-decimal pl-4 space-y-1 text-[11px] text-emerald-300">
                      <li>Go to ChatGPT → <strong>Explore GPTs</strong> → <strong>Create a GPT</strong>.</li>
                      <li>In the <strong>Configure</strong> tab, scroll down to <strong>Actions</strong> and click <strong>Create new action</strong>.</li>
                      <li>Paste the OpenAPI 3.1 specification below into the <strong>Schema</strong> box.</li>
                      <li>In GPT Instructions, add the trigger prompt below to allow ChatGPT to run this skill automatically.</li>
                    </ol>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-slate-300">OpenAPI 3.1 Schema (YAML)</span>
                      <button
                        onClick={() => {
                          const yamlSpec = `openapi: 3.1.0
info:
  title: WhistleCode - ${exportModalSkill.name}
  description: ${exportModalSkill.description}
  version: 1.0.0
servers:
  - url: http://localhost:8000
paths:
  /api/skills/${exportModalSkill.id}/test:
    post:
      operationId: execute_${exportModalSkill.id}
      summary: ${exportModalSkill.name}
      description: ${exportModalSkill.description}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                inputs:
                  type: object
                  description: Parameters required for skill execution
                  properties:
${Object.entries(exportModalSkill.input_schema || {})
  .map(([k, v]) => `                    ${k}:\n                      type: ${typeof v === "string" ? v : "string"}`)
  .join("\n")}
      responses:
        '200':
          description: Task executed successfully by WhistleCode state machine`;
                          navigator.clipboard.writeText(yamlSpec);
                          setCopiedSnippet(true);
                          setTimeout(() => setCopiedSnippet(false), 2000);
                        }}
                        className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                      >
                        {copiedSnippet ? "✓ Copied to clipboard" : "Copy Schema"}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-48">
{`openapi: 3.1.0
info:
  title: WhistleCode - ${exportModalSkill.name}
  description: ${exportModalSkill.description}
  version: 1.0.0
servers:
  - url: http://localhost:8000
paths:
  /api/skills/${exportModalSkill.id}/test:
    post:
      operationId: execute_${exportModalSkill.id}
      summary: ${exportModalSkill.name}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                inputs:
                  type: object
                  properties:
${Object.entries(exportModalSkill.input_schema || {})
  .map(([k, v]) => `                    ${k}: { type: "${typeof v === "string" ? v : "string"}" }`)
  .join("\n")}`}
                    </pre>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-300 block mb-1">ChatGPT System Instructions Snippet</span>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-300 overflow-x-auto">
{`You have access to the WhistleCode automation skill "${exportModalSkill.name}".
Whenever the user asks you to perform this task, invoke 'execute_${exportModalSkill.id}' with the extracted inputs:
${JSON.stringify(exportModalSkill.input_schema || {}, null, 2)}`}
                    </pre>
                  </div>
                </div>
              )}

              {/* Claude Tab */}
              {exportAppTab === "claude" && (
                <div className="space-y-3">
                  <div className="p-3 bg-amber-950/30 border border-amber-800/40 rounded-xl text-amber-200">
                    <strong className="block font-semibold mb-1 text-amber-100">
                      How to add this skill to Claude Desktop (MCP):
                    </strong>
                    <ol className="list-decimal pl-4 space-y-1 text-[11px] text-amber-300">
                      <li>Open Claude Desktop → <strong>Settings</strong> → <strong>Developer</strong>.</li>
                      <li>Click <strong>Edit Config</strong> to open <code>claude_desktop_config.json</code>.</li>
                      <li>Paste the WhistleCode Model Context Protocol server configuration block below.</li>
                      <li>Restart Claude Desktop. Claude can now trigger this verified task directly!</li>
                    </ol>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-slate-300">Claude MCP Configuration (JSON)</span>
                      <button
                        onClick={() => {
                          const mcpJson = JSON.stringify(
                            {
                              mcpServers: {
                                whistlecode: {
                                  command: "npx",
                                  args: ["-y", "@whistlecode/mcp-server", "--skill", exportModalSkill.id],
                                  env: {
                                    WHISTLECODE_API_URL: "http://localhost:8000",
                                    WHISTLECODE_SKILL_ID: exportModalSkill.id,
                                  },
                                },
                              },
                            },
                            null,
                            2
                          );
                          navigator.clipboard.writeText(mcpJson);
                          setCopiedSnippet(true);
                          setTimeout(() => setCopiedSnippet(false), 2000);
                        }}
                        className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                      >
                        {copiedSnippet ? "✓ Copied to clipboard" : "Copy MCP Config"}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-amber-300 overflow-x-auto">
{JSON.stringify(
  {
    mcpServers: {
      whistlecode: {
        command: "npx",
        args: ["-y", "@whistlecode/mcp-server", "--skill", exportModalSkill.id],
        env: {
          WHISTLECODE_API_URL: "http://localhost:8000",
          WHISTLECODE_SKILL_ID: exportModalSkill.id,
        },
      },
    },
  },
  null,
  2
)}
                    </pre>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-300 block mb-1">Claude Project Prompt Tool Description</span>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-300 overflow-x-auto">
{`Tool: whistlecode_${exportModalSkill.id}
Description: ${exportModalSkill.description}
Parameters: ${JSON.stringify(exportModalSkill.input_schema || {}, null, 2)}
Required Permissions: ${exportModalSkill.permission_requirements.join(", ") || "none"}`}
                    </pre>
                  </div>
                </div>
              )}

              {/* Cursor Tab */}
              {exportAppTab === "cursor" && (
                <div className="space-y-3">
                  <div className="p-3 bg-purple-950/30 border border-purple-800/40 rounded-xl text-purple-200">
                    <strong className="block font-semibold mb-1 text-purple-100">
                      How to add this skill to Cursor or Windsurf:
                    </strong>
                    <p className="text-[11px] text-purple-300">
                      Add this tool declaration to your workspace <code>.cursorrules</code> or <code>.windsurfrules</code> file so your editor agent can delegate tasks to WhistleCode.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-slate-300">Rules Tool Block (JSON)</span>
                      <button
                        onClick={() => {
                          const cursorBlock = JSON.stringify(
                            {
                              skill_id: exportModalSkill.id,
                              name: exportModalSkill.name,
                              description: exportModalSkill.description,
                              inputs: exportModalSkill.input_schema,
                              endpoint: `http://localhost:8000/api/skills/${exportModalSkill.id}/test`,
                            },
                            null,
                            2
                          );
                          navigator.clipboard.writeText(cursorBlock);
                          setCopiedSnippet(true);
                          setTimeout(() => setCopiedSnippet(false), 2000);
                        }}
                        className="text-xs text-purple-400 hover:text-purple-300 font-medium"
                      >
                        {copiedSnippet ? "✓ Copied to clipboard" : "Copy Rules Block"}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-purple-300 overflow-x-auto">
{JSON.stringify(
  {
    skill_id: exportModalSkill.id,
    name: exportModalSkill.name,
    description: exportModalSkill.description,
    inputs: exportModalSkill.input_schema,
    endpoint: `http://localhost:8000/api/skills/${exportModalSkill.id}/test`,
  },
  null,
  2
)}
                    </pre>
                  </div>
                </div>
              )}

              {/* REST API & Python Tab */}
              {exportAppTab === "api" && (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-950/30 border border-blue-800/40 rounded-xl text-blue-200">
                    <strong className="block font-semibold mb-1 text-blue-100">
                      Direct HTTP / Python Remote Invocation:
                    </strong>
                    <p className="text-[11px] text-blue-300">
                      Trigger this recorded skill deterministically from any backend script, webhook, or workflow orchestrator.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-slate-300">Python requests</span>
                      <button
                        onClick={() => {
                          const pyCode = `import requests

url = "http://localhost:8000/api/skills/${exportModalSkill.id}/test"
payload = {
    "inputs": ${JSON.stringify(exportModalSkill.input_schema || {}, null, 4)}
}

response = requests.post(url, json=payload)
print(response.json())`;
                          navigator.clipboard.writeText(pyCode);
                          setCopiedSnippet(true);
                          setTimeout(() => setCopiedSnippet(false), 2000);
                        }}
                        className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                      >
                        {copiedSnippet ? "✓ Copied Python" : "Copy Python"}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-blue-300 overflow-x-auto">
{`import requests

url = "http://localhost:8000/api/skills/${exportModalSkill.id}/test"
payload = {
    "inputs": ${JSON.stringify(exportModalSkill.input_schema || {}, null, 4)}
}

response = requests.post(url, json=payload)
print("Skill Execution Result:", response.json())`}
                    </pre>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-300 block mb-1">cURL Command</span>
                    <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-300 overflow-x-auto">
{`curl -X POST "http://localhost:8000/api/skills/${exportModalSkill.id}/test" \\
     -H "Content-Type: application/json" \\
     -d '{"inputs": ${JSON.stringify(exportModalSkill.input_schema || {})}}'`}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-slate-800 pt-4">
              <span className="text-[11px] text-slate-500">
                Lindy-grade human-in-the-loop safety guaranteed by WhistleCode executor.
              </span>
              <button
                onClick={() => setExportModalSkill(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
