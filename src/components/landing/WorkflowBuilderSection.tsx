import React, { useState } from "react";

export const WorkflowBuilderSection: React.FC = () => {
  const [selectedNode, setSelectedNode] = useState<string>("gate");

  return (
    <section className="wc-builder-section" id="workflow-builder" aria-labelledby="builder-heading">
      <div className="wc-container">
        <div className="wc-builder-header">
          <h2 id="builder-heading" className="wc-builder-title">
            Find your next automation in the work you already do.
          </h2>
          <p className="wc-builder-subtitle">
            WhistleCode spots recurring workflows in your recorded activity and constructs clear, visual flowcharts. Every connection, rule, and decision branch is inspectable before execution.
          </p>
        </div>

        {/* Visual Workflow Canvas Mockup Container */}
        <div className="wc-builder-canvas-card">
          {/* Top Canvas Bar */}
          <div className="wc-canvas-top-bar">
            <div className="wc-canvas-meta">
              <span className="wc-canvas-icon">⌘</span>
              <span className="wc-canvas-name">Support Escalation & Triage</span>
              <span className="wc-canvas-badge">PRODUCTION WORKFLOW</span>
            </div>

            <div className="wc-canvas-tools">
              <span className="wc-canvas-stat">5 Steps</span>
              <span className="wc-canvas-stat">1 Approval Gate</span>
              <button type="button" className="wc-btn-canvas-export">
                Export YAML
              </button>
              <button type="button" className="wc-btn-canvas-run">
                ▶ Test Run
              </button>
            </div>
          </div>

          {/* Canvas Main Body: Node Graph + Inspector */}
          <div className="wc-canvas-body">
            {/* Visual Node Graph */}
            <div className="wc-node-graph-area">
              <div className="wc-flow-column">
                {/* Node 1: Trigger */}
                <div
                  className={`wc-flow-node ${selectedNode === "trigger" ? "is-selected" : ""}`}
                  onClick={() => setSelectedNode("trigger")}
                >
                  <div className="wc-node-header">
                    <span className="wc-node-icon is-blue">⚡</span>
                    <span className="wc-node-type">TRIGGER</span>
                  </div>
                  <div className="wc-node-title">New Zendesk Ticket Created</div>
                  <div className="wc-node-desc">Webhook listens for new customer submissions</div>
                </div>

                {/* Connector Line */}
                <div className="wc-flow-arrow" />

                {/* Node 2: Transform */}
                <div
                  className={`wc-flow-node ${selectedNode === "extract" ? "is-selected" : ""}`}
                  onClick={() => setSelectedNode("extract")}
                >
                  <div className="wc-node-header">
                    <span className="wc-node-icon is-green">▤</span>
                    <span className="wc-node-type">DATA EXTRACTION</span>
                  </div>
                  <div className="wc-node-title">Extract Ticket & Account Metadata</div>
                  <div className="wc-node-desc">Parse organization, order number, and issue summary</div>
                </div>

                {/* Connector Line */}
                <div className="wc-flow-arrow" />

                {/* Node 3: Decision Branching */}
                <div
                  className={`wc-flow-node is-branch ${selectedNode === "decision" ? "is-selected" : ""}`}
                  onClick={() => setSelectedNode("decision")}
                >
                  <div className="wc-node-header">
                    <span className="wc-node-icon is-purple">◈</span>
                    <span className="wc-node-type">CONDITIONAL LOGIC</span>
                  </div>
                  <div className="wc-node-title">Is Customer Priority &gt;= High?</div>
                  <div className="wc-node-branch-tags">
                    <span className="wc-branch-tag is-true">TRUE → Immediate Slack Alert</span>
                    <span className="wc-branch-tag is-false">FALSE → Standard Batch Draft</span>
                  </div>
                </div>

                {/* Connector Line */}
                <div className="wc-flow-arrow" />

                {/* Node 4: Approval Gate */}
                <div
                  className={`wc-flow-node is-gate-node ${selectedNode === "gate" ? "is-selected" : ""}`}
                  onClick={() => setSelectedNode("gate")}
                >
                  <div className="wc-node-header">
                    <span className="wc-node-icon is-amber">🛡️</span>
                    <span className="wc-node-type is-warning">HUMAN APPROVAL GATE</span>
                  </div>
                  <div className="wc-node-title">Pause Execution for Operator Sign-off</div>
                  <div className="wc-node-desc">Requires 1 approval from #support-leads before customer dispatch</div>
                </div>
              </div>
            </div>

            {/* Right Node Inspector */}
            <div className="wc-canvas-inspector">
              <div className="wc-inspector-title">STEP PROPERTIES</div>
              
              {selectedNode === "gate" ? (
                <>
                  <div className="wc-inspector-field">
                    <label>Step Type</label>
                    <div className="wc-field-val">Human-in-the-Loop Approval Gate</div>
                  </div>
                  <div className="wc-inspector-field">
                    <label>Allowed Target Scope</label>
                    <div className="wc-field-val">api.slack.com, zendesk.com/tickets</div>
                  </div>
                  <div className="wc-inspector-field">
                    <label>Cryptographic Signing</label>
                    <div className="wc-field-val is-code">HMAC-SHA256 (Enforced)</div>
                  </div>
                  <div className="wc-inspector-field">
                    <label>Timeout Action</label>
                    <div className="wc-field-val">Escalate to secondary reviewer after 30m</div>
                  </div>
                  <div className="wc-inspector-box">
                    <span className="wc-box-label">AUDIT TRAIL PREVIEW</span>
                    <p>Every decision logged with timestamp, reviewer ID, and exact action payload.</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="wc-inspector-field">
                    <label>Step Identifier</label>
                    <div className="wc-field-val">{selectedNode.toUpperCase()}_STEP_01</div>
                  </div>
                  <div className="wc-inspector-field">
                    <label>Execution Mode</label>
                    <div className="wc-field-val">Deterministic Sandbox</div>
                  </div>
                  <div className="wc-inspector-field">
                    <label>Retry Policy</label>
                    <div className="wc-field-val">3 attempts with exponential backoff</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
