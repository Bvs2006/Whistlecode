import React, { useState } from "react";
import type { AppSection } from "../types";
import { WhistleLogo } from "./brand/WhistleLogo";
import {
  Home,
  PlusCircle,
  FolderKanban,
  GitBranch,
  LayoutTemplate,
  Boxes,
  Bot,
  Activity,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronLeft,
} from "lucide-react";

type SidebarAction = { kind: "new-chat" } | { kind: "open-thread"; threadId: string };

type SidebarProps = {
  activeSection: string;
  onNavigate: (section: AppSection) => void;
  onAskAIAction: (action: SidebarAction) => void;
  onReturnHome?: () => void;
};

type NavItemDef = {
  id: string;
  section: AppSection;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  badge?: string;
};

const NAV_ITEMS: NavItemDef[] = [
  { id: "home", section: "Home", label: "Home", icon: Home },
  { id: "create", section: "Create", label: "Create", icon: PlusCircle, badge: "NEW" },
  { id: "projects", section: "Projects", label: "Projects", icon: FolderKanban },
  { id: "workflows", section: "Workflows", label: "Workflows", icon: GitBranch },
  { id: "templates", section: "Templates", label: "Templates", icon: LayoutTemplate },
  { id: "integrations", section: "Integrations", label: "Integrations", icon: Boxes },
  { id: "agents", section: "Agents", label: "Agents", icon: Bot },
  { id: "activity", section: "Activity", label: "Activity", icon: Activity },
  { id: "settings", section: "Settings", label: "Settings", icon: Settings },
];

/* Which sections map to which nav id */
const SECTION_MAP: Record<string, string> = {
  Home: "home", Overview: "home", Workspace: "home", Dashboard: "home",
  Create: "create", "Ask AI": "create",
  Projects: "projects", Artifacts: "projects",
  Workflows: "workflows", "My Workflows": "workflows", Discover: "workflows",
  Templates: "templates",
  Integrations: "integrations",
  Agents: "agents",
  Activity: "activity", "Execution History": "activity", "Activity & Audit": "activity", "Live Run": "activity",
  Settings: "settings",
};

export function Sidebar({ activeSection, onNavigate, onAskAIAction, onReturnHome }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("wc.sidebar.collapsed") === "1"; }
    catch { return false; }
  });

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const toggle = () => setCollapsed((p) => {
    const n = !p;
    try { localStorage.setItem("wc.sidebar.collapsed", n ? "1" : "0"); } catch { /* ok */ }
    return n;
  });

  const activeId = SECTION_MAP[activeSection] || "home";
  const W = collapsed ? 68 : 232;

  const handleClick = (item: NavItemDef) => {
    if (item.id === "create") {
      onAskAIAction({ kind: "new-chat" });
      onNavigate("Ask AI");
    } else {
      onNavigate(item.section);
    }
  };

  return (
    <aside
      data-wc-sidebar=""
      style={{
        width: W,
        minWidth: W,
        maxWidth: W,
        height: "100vh",
        position: "sticky",
        top: 0,
        display: "flex",
        flexDirection: "column",
        background: "#101312",
        borderRight: "1px solid #303A34",
        padding: collapsed ? "14px 10px" : "14px 12px",
        boxSizing: "border-box",
        transition: "width .2s cubic-bezier(.4,0,.2,1), min-width .2s cubic-bezier(.4,0,.2,1), max-width .2s cubic-bezier(.4,0,.2,1), padding .2s",
        zIndex: 50,
        overflow: "hidden",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── BRAND HEADER ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          gap: 10,
          padding: collapsed ? "6px 0 14px" : "6px 6px 14px",
          borderBottom: "1px solid #1C2420",
          marginBottom: 16,
          flexShrink: 0,
        }}
      >
        {/* Logo + Title */}
        <div
          onClick={onReturnHome}
          role={onReturnHome ? "button" : undefined}
          tabIndex={onReturnHome ? 0 : undefined}
          onKeyDown={onReturnHome ? (e) => { if (e.key === "Enter") onReturnHome(); } : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            cursor: onReturnHome ? "pointer" : "default",
            borderRadius: 8,
            padding: "2px 4px",
            transition: "background .15s",
            minWidth: 0,
          }}
          title={onReturnHome ? "Return to landing page" : "WHISTLECODE"}
        >
          {/* Logo box */}
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "linear-gradient(135deg, #161D19 0%, #1A2320 100%)",
              border: "1px solid #2A3430",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              boxShadow: "0 0 12px rgba(197,244,103,.08)",
            }}
          >
            <WhistleLogo size={19} variant="color" />
          </div>

          {!collapsed && (
            <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              <span style={{
                color: "#E8ECE9",
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: ".6px",
                lineHeight: "16px",
                whiteSpace: "nowrap",
              }}>
                WHISTLE<span style={{ color: "#C5F467" }}>CODE</span>
              </span>
              <span style={{
                color: "#5A6660",
                fontSize: 10,
                fontWeight: 500,
                letterSpacing: ".4px",
                lineHeight: "13px",
              }}>
                AUTOMATE · CONTROL
              </span>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        {!collapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Collapse sidebar"
            style={{
              all: "unset",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 26,
              height: 26,
              borderRadius: 6,
              color: "#5A6660",
              transition: "color .15s, background .15s",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#C5F467"; e.currentTarget.style.background = "#161D19"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#5A6660"; e.currentTarget.style.background = "transparent"; }}
          >
            <PanelLeftClose size={16} strokeWidth={1.8} />
          </button>
        )}
      </div>

      {/* Expand pill when collapsed */}
      {collapsed && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Expand sidebar"
          style={{
            all: "unset",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: 28,
            borderRadius: 6,
            border: "1px solid #232B27",
            color: "#5A6660",
            marginBottom: 12,
            transition: "all .15s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "#C5F467"; e.currentTarget.style.borderColor = "#3A4A40"; e.currentTarget.style.background = "#161D19"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "#5A6660"; e.currentTarget.style.borderColor = "#232B27"; e.currentTarget.style.background = "transparent"; }}
        >
          <PanelLeftOpen size={15} strokeWidth={1.8} />
        </button>
      )}

      {/* ── NAVIGATION ── */}
      <nav style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeId === item.id;
          const isHovered = hoveredId === item.id;
          const Icon = item.icon;

          /* Color logic */
          const iconColor = isActive ? "#C5F467" : item.id === "create" ? "#C5F467" : isHovered ? "#F4F6F2" : "#929C95";
          const labelColor = isActive ? "#F4F6F2" : isHovered ? "#F4F6F2" : "#929C95";
          const bg = isActive ? "#191F1C" : isHovered ? "#191F1C" : "transparent";
          const borderCol = isActive ? "rgba(197,244,103,.35)" : isHovered ? "#303A34" : "transparent";

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleClick(item)}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              title={collapsed ? item.label : undefined}
              style={{
                all: "unset",
                boxSizing: "border-box",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 11,
                width: "100%",
                height: 38,
                padding: collapsed ? "0" : "0 10px",
                justifyContent: collapsed ? "center" : "flex-start",
                borderRadius: 8,
                border: `1px solid ${borderCol}`,
                background: bg,
                position: "relative",
                transition: "background .12s, border-color .12s",
              }}
            >
              {/* Active left indicator */}
              {isActive && (
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 7,
                    bottom: 7,
                    width: 3,
                    borderRadius: "0 3px 3px 0",
                    background: "#C5F467",
                    boxShadow: "0 0 8px rgba(197,244,103,.5)",
                  }}
                />
              )}

              {/* Icon */}
              <span style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 20,
                height: 20,
                color: iconColor,
                transition: "color .12s",
                flexShrink: 0,
              }}>
                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
              </span>

              {/* Label */}
              {!collapsed && (
                <span style={{
                  fontSize: 13,
                  fontWeight: isActive ? 600 : 450,
                  color: labelColor,
                  transition: "color .12s",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  flex: 1,
                  lineHeight: "16px",
                }}>
                  {item.label}
                </span>
              )}

              {/* Badge (only "Create") */}
              {!collapsed && item.badge && (
                <span style={{
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: ".5px",
                  padding: "2px 5px",
                  borderRadius: 4,
                  background: "rgba(197,244,103,.12)",
                  color: "#C5F467",
                  lineHeight: "12px",
                }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* ── FOOTER ── */}
      <div style={{ marginTop: "auto", paddingTop: 14, borderTop: "1px solid #1C2420", display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 }}>

        {/* Return link */}
        {onReturnHome && !collapsed && (
          <button
            type="button"
            onClick={onReturnHome}
            style={{
              all: "unset",
              boxSizing: "border-box",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 7,
              width: "100%",
              padding: "7px 10px",
              borderRadius: 7,
              background: "#191F1C",
              border: "1px solid #303A34",
              color: "#929C95",
              fontSize: 12,
              fontWeight: 500,
              transition: "all .15s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#C5F467"; e.currentTarget.style.borderColor = "#C5F467"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#929C95"; e.currentTarget.style.borderColor = "#303A34"; }}
          >
            <ChevronLeft size={13} strokeWidth={2} />
            <span>Landing Page</span>
          </button>
        )}

        {/* User card */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          padding: collapsed ? "7px 0" : "7px 9px",
          justifyContent: collapsed ? "center" : "flex-start",
          borderRadius: 8,
          background: "#131916",
          border: "1px solid #1E2622",
        }}>
          {/* Avatar */}
          <div style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #1A2320 0%, #212D27 100%)",
            border: "1px solid #2A3430",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#C5F467",
            fontSize: 11,
            fontWeight: 700,
            flexShrink: 0,
          }}>
            W
          </div>

          {!collapsed && (
            <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
              <span style={{
                color: "#D0D6D2",
                fontSize: 12,
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                lineHeight: "15px",
              }}>
                Whistle Operator
              </span>
              <span style={{
                color: "#C5F467",
                fontSize: 10,
                fontWeight: 500,
                display: "flex",
                alignItems: "center",
                gap: 3,
                lineHeight: "13px",
              }}>
                ✦ Pro Plan
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
